import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import * as path from 'node:path';
import { decodeFixerJson, fixerFingerprint as fp, isFixerText, normalizeFixerData } from './fixer-json';
import { digest } from './fingerprint';
import { hasExactKeys, isSha256 } from './validation';
import { resolveFactoryGuideSourceIdentity } from './source-identity';
import { assertGuideSnapshot, buildGuideSnapshot } from './snapshot';
import { prepareSemanticReview, receiveSemanticReview } from './semantic-review';
import { SEMANTIC_CRITERIA, type SemanticCriterion, type SemanticReviewPacket, type SemanticReviewRequest,
  type SemanticReviewReply, type SemanticFinding } from './semantic-review-contracts';
import type { GuideSnapshot, StructuralLocation } from './snapshot-contracts';
import type { StaticData } from './static-data';
import { appendSemanticEvent, putSemanticBlob, readSemanticBlob, readSemanticJournal, semanticStoreRepoRoot } from './semantic-incremental-store';
import { INCREMENTAL_LIMITS as L, SEMANTIC_HISTORY_AUTHORITY, SemanticIncrementalError,
  type SemanticReviewStore, type SemanticProvenance, type SemanticPairPolicy,
  type IncrementalSelection, type HistoricalSemanticInput, type SemanticPairBinding, type StoredSemanticReview,
  type SemanticIncrementalItem, type SemanticIncrementalPlan } from './semantic-incremental-contracts';

const fail = (code: ConstructorParameters<typeof SemanticIncrementalError>[0]): never => { throw new SemanticIncrementalError(code); };
const sha = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');
function rec(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!hasExactKeys(value, keys)) return fail('INPUT_INVALID'); return value;
}
function text(value: unknown, max = 12000, empty = false): string {
  if (!isFixerText(value, max) || !empty && !value.trim()) return fail('INPUT_INVALID'); return value;
}
function list<T>(value: readonly T[], max: number): readonly T[] {
  if (!Array.isArray(value) || value.length > max) return fail('LIMIT_EXCEEDED'); return value;
}
function unique(values: readonly string[]): readonly string[] { return [...new Set(values)].sort(); }
function date(value: unknown): string {
  const d = text(value, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(Date.parse(d)) || new Date(d).toISOString().slice(0, 10) !== d) return fail('INPUT_INVALID');
  return d;
}
function provenance(value: SemanticProvenance): SemanticProvenance {
  const r = rec(value, ['actor', 'at', 'origin']); return { actor: text(r['actor'], 256), at: date(r['at']), origin: text(r['origin'], 2048) };
}
function containedText(repoRoot: string, file: string): string {
  const absolute = path.join(realpathSync.native(repoRoot), file), stat = lstatSync(absolute);
  if (realpathSync.native(absolute) !== absolute || !stat.isFile() || stat.isSymbolicLink() || stat.size > L.maxBlobBytes) return fail('INPUT_INVALID');
  const bytes = readFileSync(absolute), decoded = bytes.toString('utf8');
  if (!Buffer.from(decoded).equals(bytes)) return fail('INPUT_INVALID'); return decoded;
}
function section(content: string, heading: string): string {
  const lines = content.replace(/\r\n/g, '\n').split('\n'), starts = lines.flatMap((line, i) => line === heading ? [i] : []);
  if (starts.length !== 1) return fail('INPUT_INVALID');
  const start = starts[0], end = lines.findIndex((line, i) => i > start && /^#{1,3} /.test(line));
  return lines.slice(start, end < 0 ? undefined : end).join('\n');
}
// Exact, material instruction sections, not whole documents or an operator-chosen version label.
// The operator delivers this text alongside the unchanged v1 packet; no model is called here.
export function semanticReviewInstructions(repoRoot: string, extraInstructions = ''): string {
  text(extraInstructions, 12000, true);
  const sources = [
    ['docs/aventourarte/qa/checklist.md', '### Contrato semántico y transporte manual — Paso 176A'],
    ['docs/aventourarte/qa/checklist.md', '### Calibración semántica y contraste factual — Paso 176C'],
    ['docs/aventourarte/workflows.md', '### Flujo manual offline — Paso 176A']
  ];
  return sources.map(([file, heading]) => `${file}\n${section(containedText(repoRoot, file), heading)}`).join('\n\n')
    + '\n\nOperator scope (inert recorded text):\n' + extraInstructions;
}
function guideKey(packet: SemanticReviewPacket): string {
  const s = packet.sourceIdentity, b = s.catalogBinding;
  return fp([s.guidePath, s.sourcePath, s.exportName, s.ruleSet, b.catalogPath,
    b.moduleSpecifier, b.importedSymbol, b.localSymbol, b.ruleSet, b.declaredGuidePath]);
}
function budgetKeys(packet: SemanticReviewPacket): readonly string[] {
  // Neither a new export/binding nor moving a source while keeping its guide path
  // creates a fresh allowance. Overlapping path OR source domains join the same family.
  return [fp(['budget-guide-path', packet.sourceIdentity.guidePath]), fp(['budget-source-path', packet.sourceIdentity.sourcePath])];
}
// Historical addresses are matching evidence only. They never enter resolveTarget as current locators.
function address(snapshot: GuideSnapshot, location: StructuralLocation): { value: StaticData; ambiguous: boolean } {
  let node = snapshot.root, ambiguous = false; const steps: unknown[] = [];
  for (const step of location) {
    if ('property' in step) {
      if (node.nodeKind !== 'object') return fail('INPUT_INVALID');
      const child = node.properties.find(p => p.name === step.property)?.node; if (!child) return fail('INPUT_INVALID');
      steps.push(['property', step.property]); node = child;
    } else {
      if (node.nodeKind !== 'array') return fail('INPUT_INVALID');
      const child = node.elements[step.element]; if (!child) return fail('INPUT_INVALID');
      const discriminators = [...child.discriminators].sort((a, b) => a.property.localeCompare(b.property));
      const matches = node.elements.filter(n => n.nodeKind === 'object' && discriminators.every(d =>
        n.properties.some(p => p.name === d.property && 'value' in p.node && Object.is(p.node.value, d.value))));
      if (!discriminators.length || matches.length !== 1) { ambiguous = true; steps.push(['ambiguous-index', step.element]); }
      else steps.push(['entity', discriminators]);
      node = child;
    }
  }
  return { value: normalizeFixerData(steps), ambiguous };
}
// Reuse the planner's identity policy in offline downstream handoffs.
export function semanticTargetIdentityIsAmbiguous(snapshot: GuideSnapshot, location: StructuralLocation): boolean {
  assertGuideSnapshot(snapshot);
  return address(snapshot, location).ambiguous;
}
function fileBinding(repoRoot: string, file: string): { path: string; sha256: string } {
  text(file, 512);
  if (!/^src\/(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.(?:ts|html|scss|css|json)$/.test(file)
    || file.split('/').some(s => s === '.' || s === '..')) return fail('INPUT_INVALID');
  return { path: file, sha256: sha(Buffer.from(containedText(repoRoot, file))) };
}
function pairPolicy(value: SemanticPairPolicy): SemanticPairPolicy {
  const p = rec(value, ['targetId', 'criterion', 'sharedFiles', 'conditions', 'factual', 'validUntil']);
  if (!isSha256(p['targetId']) || !Object.hasOwn(SEMANTIC_CRITERIA, p['criterion'] as string)
    || !['not-assessed', 'supported', 'needs-contrast', 'not-applicable'].includes(p['factual'] as string)) return fail('INPUT_INVALID');
  const files = list(p['sharedFiles'] as readonly string[], L.maxSharedFiles).map(f => text(f, 512));
  if (unique(files).length !== files.length) return fail('INPUT_INVALID');
  return { targetId: p['targetId'], criterion: p['criterion'] as SemanticCriterion, sharedFiles: unique(files),
    conditions: text(p['conditions'], 4000, true), factual: p['factual'] as SemanticPairPolicy['factual'],
    validUntil: p['validUntil'] === null ? null : date(p['validUntil']) };
}
function prepared(repoRoot: string, selection: IncrementalSelection, deliveredInstructions?: string) {
  const s = rec(normalizeFixerData(selection), ['request', 'extraInstructions', 'policies']);
  const request = s['request'] as unknown as SemanticReviewRequest;
  const packet = prepareSemanticReview({ repoRoot, request });
  const identity = resolveFactoryGuideSourceIdentity({ repoRoot, guidePath: request.guidePath });
  const snapshot = buildGuideSnapshot({ repoRoot, sourceIdentity: identity });
  if (snapshot.snapshotId !== packet.snapshotId) return fail('STORE_CONFLICT');
  const instructions = deliveredInstructions ?? semanticReviewInstructions(repoRoot, text(s['extraInstructions'], 12000, true));
  const instructionHash = sha(Buffer.from(instructions));
  const policies = list(s['policies'] as unknown as readonly SemanticPairPolicy[], L.maxBatchPairs).map(pairPolicy);
  const expected = packet.targets.flatMap(t => t.criteria.map(c => `${t.target.targetId}:${c}`));
  if (policies.some(p => !expected.includes(`${p.targetId}:${p.criterion}`))
    || unique(policies.map(p => `${p.targetId}:${p.criterion}`)).length !== policies.length) return fail('INPUT_INVALID');
  const g = guideKey(packet), stable = (location: StructuralLocation) => address(snapshot, location);
  const referenceDigest = (kind: string) => fp(packet.references.filter(r => r.kind === kind)
    .map(r => [r.id, r.sha256, r.provenance, r.version]).sort((a, b) => a[0].localeCompare(b[0])));
  const pairs: SemanticPairBinding[] = [];
  for (const target of packet.targets) for (const criterion of target.criteria) {
    const policy = policies.find(p => p.targetId === target.target.targetId && p.criterion === criterion);
    const a = stable(target.target.location), applicable = packet.rules.filter(r => (SEMANTIC_CRITERIA[criterion] as readonly string[]).includes(r.id));
    const rules = fp(applicable.map(r => [r.id, ...[r.referenceId, ...r.documentReferenceIds].map(id => {
      const ref = packet.references.find(r => r.id === id); if (!ref) return fail('INPUT_INVALID'); return [id, ref.sha256];
    })]));
    // Every supplied context/co-target can affect a semantic judgement. Unrelated guide nodes are excluded.
    const context = fp([packet.context.map(c => [stable(c.target.location), c.target.fingerprint, c.purpose]),
      packet.targets.filter(t => t !== target).map(t => [stable(t.target.location), t.target.fingerprint, t.criteria])]);
    const materialAmbiguity = packet.context.some(c => stable(c.target.location).ambiguous)
      || packet.targets.some(t => stable(t.target.location).ambiguous);
    pairs.push({ key: fp([g, a.value, criterion]), guideKey: g, address: a.value, ambiguous: a.ambiguous || materialAmbiguity,
      targetId: target.target.targetId, criterion, fingerprint: target.target.fingerprint, context, rules,
      examples: referenceDigest('example'), evidence: referenceDigest('evidence'), instructions: instructionHash,
      objective: fp(packet.objective), sharedFiles: (policy?.sharedFiles ?? []).map(f => fileBinding(repoRoot, f)),
      conditions: policy?.conditions ?? '', factual: policy?.factual ?? 'not-assessed', validUntil: policy?.validUntil ?? null });
  }
  return { packet, snapshot, instructions, pairs, guideKey: g };
}
export function prepareIncrementalSemanticReview(input: { readonly repoRoot: string; readonly selection: IncrementalSelection }) {
  const p = prepared(input.repoRoot, input.selection);
  return normalizeFixerData({ packet: p.packet, instructions: p.instructions, pairs: p.pairs }) as unknown as
    Pick<typeof p, 'packet' | 'instructions' | 'pairs'>;
}
interface Batch { id: string; guides: readonly string[]; pairs: readonly string[] }
interface Round { id: string; batch: string; phase: string;
  packets: readonly { packetId: string; guideKey: string; pairs: readonly string[]; binding: string }[] }
interface Review { id: string; record: StoredSemanticReview; packet: SemanticReviewPacket; reply: SemanticReviewReply }
interface Assessment { review: string; findingId: string; severity: SemanticFinding['severity']; reason: string; provenance: SemanticProvenance }
interface Checkpoint { guides: readonly string[]; afterRounds: number; pairs: readonly string[]; provenance: SemanticProvenance; reason: string }
function ledger(store: SemanticReviewStore) {
  const batches: Batch[] = [], rounds: Round[] = [], reviews: Review[] = [], assessments: Assessment[] = [], checkpoints: Checkpoint[] = [];
  try {
    for (const event of readSemanticJournal(store)) {
      const d = event.data as unknown as Record<string, unknown>;
      if (event.type === 'batch') { rec(d, ['guides', 'pairs']); batches.push({ id: event.hash, guides: d['guides'] as string[], pairs: d['pairs'] as string[] }); }
      else if (event.type === 'round') { rec(d, ['batch', 'phase', 'packets']);
        if (!batches.some(b => b.id === d['batch'])) return fail('STORE_CORRUPT'); rounds.push({ id: event.hash, ...d } as unknown as Round); }
      else if (event.type === 'checkpoint') { rec(d, ['guides', 'afterRounds', 'pairs', 'provenance', 'reason']); checkpoints.push(d as unknown as Checkpoint); }
      else if (event.type === 'review') {
        rec(d, ['acceptance', 'round', 'packetId', 'guideKey', 'requestBlob', 'resultBlob', 'packetBlob', 'instructionsBlob', 'provenance', 'pairs']);
        const record = d as unknown as StoredSemanticReview;
        const packet = decodeFixerJson(readSemanticBlob(store, record.packetBlob)) as unknown as SemanticReviewPacket;
        const reply = decodeFixerJson(readSemanticBlob(store, record.resultBlob)) as unknown as SemanticReviewReply;
        decodeFixerJson(readSemanticBlob(store, record.requestBlob));
        const instructions = readSemanticBlob(store, record.instructionsBlob);
        const { packetId, ...body } = packet;
        if (record.acceptance !== 'STRUCTURALLY_ACCEPTED_NOT_SEMANTICALLY_VERIFIED' || packet.schemaVersion !== 1
          || digest(['factory-semantic-review', 1, fp(body)]) !== packetId || packetId !== record.packetId
          || reply.packetId !== packetId || reply.snapshotId !== packet.snapshotId || reply.schemaVersion !== 1
          || record.guideKey !== guideKey(packet) || record.pairs.some(p => p.instructions !== sha(Buffer.from(instructions)))
          || !rounds.some(r => r.id === record.round && r.packets.some(p => p.packetId === packetId))
          || reviews.some(r => r.record.round === record.round && r.packet.packetId === packetId)) return fail('STORE_CORRUPT');
        reviews.push({ id: event.hash, record, packet, reply });
      } else {
        rec(d, ['review', 'findingId', 'severity', 'reason', 'provenance']);
        if (!reviews.some(r => r.id === d['review'] && r.reply.findings.some(f => f.id === d['findingId']))) return fail('STORE_CORRUPT');
        assessments.push(d as unknown as Assessment);
      }
    }
    return { batches, rounds, reviews, assessments, checkpoints };
  } catch (e) { if (e instanceof SemanticIncrementalError) throw e; return fail('STORE_CORRUPT'); }
}
function family(l: ReturnType<typeof ledger>, batchId: string) {
  const batch = l.batches.find(b => b.id === batchId); if (!batch) return fail('INPUT_INVALID');
  const guides = new Set(batch.guides); let added = true;
  while (added) { added = false; for (const b of l.batches) if (b.guides.some(g => guides.has(g)))
    for (const g of b.guides) if (!guides.has(g)) { guides.add(g); added = true; } }
  const ids = l.batches.filter(b => b.guides.some(g => guides.has(g))).map(b => b.id);
  const rounds = l.rounds.filter(r => ids.includes(r.batch));
  return { batch, guides: [...guides].sort(), rounds };
}
function selections(store: SemanticReviewStore, input: readonly IncrementalSelection[]) {
  if (!list(input, L.maxBatchPackets).length) return fail('INPUT_INVALID');
  const ps = input.map(s => prepared(semanticStoreRepoRoot(store), s));
  const pairs = unique(ps.flatMap(p => p.pairs.map(t => t.key)));
  if (pairs.length > L.maxBatchPairs || unique(ps.map(p => p.packet.packetId)).length !== ps.length) return fail('LIMIT_EXCEEDED');
  return { ps, pairs, guides: unique(ps.flatMap(p => budgetKeys(p.packet))) };
}
export function registerSemanticBatch(input: { readonly store: SemanticReviewStore; readonly selections: readonly IncrementalSelection[] }): string {
  ledger(input.store); const scope = selections(input.store, input.selections);
  return appendSemanticEvent(input.store, 'batch', { guides: scope.guides, pairs: scope.pairs }).hash;
}
export function inspectSemanticBatch(input: { readonly store: SemanticReviewStore; readonly batch: string }) {
  const l = ledger(input.store), f = family(l, input.batch);
  return Object.freeze({ roundsUsed: f.rounds.length, initialRoundLimit: L.initialRounds,
    checkpointRequired: f.rounds.length >= L.initialRounds, guideFamily: Object.freeze(f.guides),
    automaticEvaluations: 0 as const, economicOrExecutionAuthority: false as const });
}
export function reserveSemanticRound(input: { readonly store: SemanticReviewStore; readonly batch: string;
  readonly phase: 'initial' | 'correction-check' | 'human-continuation'; readonly selections: readonly IncrementalSelection[] }): string {
  const l = ledger(input.store), f = family(l, input.batch), scope = selections(input.store, input.selections);
  if (scope.guides.some(g => !f.batch.guides.includes(g))) return fail('INPUT_INVALID');
  const grant = [...l.checkpoints].reverse().find(c => fp(c.guides) === fp(f.guides) && c.afterRounds === f.rounds.length
    && scope.pairs.every(p => c.pairs.includes(p)));
  if (f.rounds.length >= L.initialRounds && !grant) return fail('CHECKPOINT_REQUIRED');
  if (scope.pairs.some(p => !f.batch.pairs.includes(p)) && !grant) return fail('SCOPE_REQUIRES_CHECKPOINT');
  const earlier = f.rounds.flatMap(r => r.packets.flatMap(p => p.pairs));
  if (f.rounds.length && scope.pairs.some(p => !earlier.includes(p)) && !grant) return fail('SCOPE_REQUIRES_CHECKPOINT');
  if (input.phase === 'initial' ? f.rounds.length !== 0 : input.phase === 'correction-check' ? f.rounds.length !== 1
    : input.phase !== 'human-continuation' || !grant) return fail('ROUND_PHASE_INVALID');
  return appendSemanticEvent(input.store, 'round', { batch: input.batch, phase: input.phase,
    packets: scope.ps.map(p => ({ packetId: p.packet.packetId, guideKey: p.guideKey, pairs: p.pairs.map(t => t.key),
      binding: fp(p.pairs.map(({ instructions, ...binding }) => binding)) })) }).hash;
}
export function recordSemanticCheckpoint(input: { readonly store: SemanticReviewStore; readonly batch: string;
  readonly selections: readonly IncrementalSelection[]; readonly provenance: SemanticProvenance; readonly reason: string }): string {
  const l = ledger(input.store), f = family(l, input.batch), scope = selections(input.store, input.selections);
  if (scope.guides.some(g => !f.guides.includes(g))) return fail('INPUT_INVALID');
  return appendSemanticEvent(input.store, 'checkpoint', { guides: f.guides, afterRounds: f.rounds.length,
    pairs: scope.pairs, provenance: provenance(input.provenance), reason: text(input.reason) }).hash;
}
export function recordSemanticReview(input: { readonly store: SemanticReviewStore; readonly round: string;
  readonly review: HistoricalSemanticInput }): string {
  const l = ledger(input.store), value = rec(normalizeFixerData(input.review), ['requestJson', 'resultJson', 'instructions', 'policies', 'provenance']);
  const requestJson = text(value['requestJson'], L.maxBlobBytes), resultJson = text(value['resultJson'], L.maxBlobBytes);
  const request = decodeFixerJson(requestJson) as unknown as SemanticReviewRequest;
  const instructions = text(value['instructions'], L.maxBlobBytes), repoRoot = semanticStoreRepoRoot(input.store);
  const current = prepared(repoRoot, { request, extraInstructions: '', policies: value['policies'] as unknown as readonly SemanticPairPolicy[] }, instructions);
  const round = l.rounds.find(r => r.id === input.round), reserved = round?.packets.find(p => p.packetId === current.packet.packetId);
  if (!reserved || reserved.guideKey !== current.guideKey || fp(reserved.pairs) !== fp(current.pairs.map(p => p.key))
    || reserved.binding !== fp(current.pairs.map(({ instructions: actualInstructions, ...binding }) => binding))
    || l.reviews.some(r => r.record.round === input.round && r.packet.packetId === current.packet.packetId)) return fail('REVIEW_NOT_RESERVED');
  const accepted = receiveSemanticReview({ repoRoot, request, resultJson });
  if (accepted.packetId !== current.packet.packetId) return fail('STORE_CONFLICT');
  const record: StoredSemanticReview = { acceptance: accepted.status, round: input.round, packetId: accepted.packetId,
    guideKey: current.guideKey, requestBlob: putSemanticBlob(input.store, requestJson), resultBlob: putSemanticBlob(input.store, resultJson),
    packetBlob: putSemanticBlob(input.store, JSON.stringify(current.packet)), instructionsBlob: putSemanticBlob(input.store, instructions),
    provenance: provenance(value['provenance'] as unknown as SemanticProvenance), pairs: current.pairs };
  return appendSemanticEvent(input.store, 'review', record).hash;
}
export function recordSemanticHumanAssessment(input: { readonly store: SemanticReviewStore; readonly review: string;
  readonly findingId: string; readonly severity: SemanticFinding['severity']; readonly reason: string; readonly provenance: SemanticProvenance }): string {
  const l = ledger(input.store), review = l.reviews.find(r => r.id === input.review), finding = review?.reply.findings.find(f => f.id === input.findingId);
  if (!finding || !['ERROR', 'WARNING', 'INFO'].includes(input.severity)
    || finding.category === 'factual-doubt' && input.severity !== 'WARNING'
    || finding.category === 'style-preference' && input.severity !== 'INFO'
    || input.severity === 'ERROR' && (finding.category !== 'editorial-issue' || finding.uncertainty !== 'low' || finding.researchQuestion !== null)) return fail('INPUT_INVALID');
  return appendSemanticEvent(input.store, 'assessment', { review: input.review, findingId: finding.id, severity: input.severity,
    reason: text(input.reason), provenance: provenance(input.provenance) }).hash;
}
export function readStoredSemanticReview(input: { readonly store: SemanticReviewStore; readonly review: string }) {
  const l = ledger(input.store), historical = l.reviews.find(r => r.id === input.review);
  if (!historical) return fail('INPUT_INVALID');
  return normalizeFixerData({ authority: SEMANTIC_HISTORY_AUTHORITY, record: historical.record,
    packet: historical.packet, requestJson: readSemanticBlob(input.store, historical.record.requestBlob),
    resultJson: readSemanticBlob(input.store, historical.record.resultBlob),
    instructions: readSemanticBlob(input.store, historical.record.instructionsBlob),
    humanAssessments: l.assessments.filter(a => a.review === historical.id) });
}
function changes(old: SemanticPairBinding, current: SemanticPairBinding, repoRoot: string): string[] {
  const reasons: string[] = [];
  for (const [field, reason] of [['fingerprint', 'CONTENT_CHANGED'], ['context', 'CONTEXT_CHANGED'], ['rules', 'ACTIVE_RULES_CHANGED'],
    ['instructions', 'INSTRUCTIONS_CHANGED'], ['examples', 'EXAMPLES_CHANGED'], ['evidence', 'EVIDENCE_CHANGED'],
    ['objective', 'OBJECTIVE_CHANGED'], ['conditions', 'CONDITIONS_CHANGED']] as const) if (old[field] !== current[field]) reasons.push(reason);
  if (current.validUntil !== null && current.validUntil !== old.validUntil) reasons.push('VALIDITY_CONDITIONS_CHANGED');
  try {
    // Omitting an old dependency cannot erase it from the historical review.
    const observed = unique([...old.sharedFiles.map(f => f.path), ...current.sharedFiles.map(f => f.path)]).map(f => fileBinding(repoRoot, f));
    if (fp(observed) !== fp(old.sharedFiles) || current.sharedFiles.some(f => !old.sharedFiles.some(o => o.path === f.path))) reasons.push('SHARED_DEPENDENCY_CHANGED');
  } catch { reasons.push('SHARED_DEPENDENCY_UNAVAILABLE'); }
  return reasons;
}
export function planIncrementalSemanticReview(input: { readonly store: SemanticReviewStore; readonly selection: IncrementalSelection;
  readonly asOf: string }): SemanticIncrementalPlan {
  const l = ledger(input.store), repoRoot = semanticStoreRepoRoot(input.store), current = prepared(repoRoot, input.selection), asOf = date(input.asOf);
  const items: SemanticIncrementalItem[] = [];
  for (const pair of current.pairs) {
    const history = l.reviews.filter(r => r.record.pairs.some(p => p.key === pair.key)), latest = history.at(-1);
    const old = latest?.record.pairs.find(p => p.key === pair.key), coverage = latest?.reply.coverage.find(c => c.targetId === old?.targetId && c.criterion === pair.criterion);
    const unresolvedFindings = history.flatMap(r => {
      const binding = r.record.pairs.find(p => p.key === pair.key)!;
      return r.reply.findings.filter(f => f.targetId === binding.targetId && f.criterion === pair.criterion).map(finding => {
        const human = l.assessments.filter(a => a.review === r.id && a.findingId === finding.id).at(-1);
        return { review: r.id, finding, humanSeverity: human?.severity ?? null, humanReason: human?.reason ?? null };
      });
    });
    const reasons = old ? changes(old, pair, repoRoot) : ['NO_PREVIOUS_REVIEW'];
    if (pair.ambiguous || old?.ambiguous) reasons.push('IDENTITY_AMBIGUOUS');
    const expired = [old?.validUntil, pair.validUntil].some(until => until !== null && until !== undefined && until < asOf);
    if (expired) reasons.push('EVIDENCE_EXPIRED');
    if (latest && latest.record.provenance.at > asOf) reasons.push('REVIEW_AFTER_AS_OF');
    const contextInsufficient = pair.ambiguous || !!old?.ambiguous || !!coverage && coverage.status !== 'reviewed'
      || unresolvedFindings.some(f => f.finding.category === 'insufficient-information');
    const factualContrastRequired = expired || old?.factual === 'needs-contrast' || pair.factual === 'needs-contrast'
      || unresolvedFindings.some(f => f.finding.category === 'factual-doubt' || f.finding.researchQuestion !== null)
      || coverage?.researchQuestion !== null && coverage?.researchQuestion !== undefined;
    const semanticReusable = !!old && !reasons.length && !contextInsufficient;
    const state: SemanticIncrementalItem['state'] = pair.ambiguous ? 'CONTEXT_INSUFFICIENT' : !old ? 'PENDING_REVIEW'
      : reasons.length ? 'INVALIDATED' : contextInsufficient ? 'CONTEXT_INSUFFICIENT'
      : factualContrastRequired ? 'FACTUAL_CONTRAST_REQUIRED' : unresolvedFindings.length ? 'UNRESOLVED_FINDING' : 'REUSABLE';
    items.push({ key: pair.key, targetId: pair.targetId, criterion: pair.criterion, state, semanticReusable, reasons,
      historicalReview: latest?.id ?? null, historicalPacket: latest?.packet.packetId ?? null,
      unresolvedFindings, factualContrastRequired, contextInsufficient,
      factualStatus: pair.factual === 'needs-contrast' ? pair.factual : old?.factual ?? pair.factual });
  }
  const addresses = new Set(current.snapshot.nodes.map(n => fp(address(current.snapshot, n.location).value)));
  const unresolvedHistoricalTargets = l.reviews.filter(r => r.packet.sourceIdentity.guidePath === current.packet.sourceIdentity.guidePath
    || r.packet.sourceIdentity.sourcePath === current.packet.sourceIdentity.sourcePath).flatMap(r =>
    r.record.pairs.filter(p => r.record.guideKey !== current.guideKey || !addresses.has(fp(p.address))).map(p => ({ key: p.key, review: r.id,
      reason: r.record.guideKey !== current.guideKey ? 'GUIDE_BINDING_CHANGED' : 'TARGET_REMOVED_RENAMED_OR_MOVED_OUTSIDE_KNOWN_PARENT',
      findingIds: r.reply.findings.filter(f => f.targetId === p.targetId && f.criterion === p.criterion).map(f => f.id) })));
  return normalizeFixerData({ authority: SEMANTIC_HISTORY_AUTHORITY, packet: current.packet, instructions: current.instructions,
    items, unresolvedHistoricalTargets, automaticEvaluations: 0 }) as unknown as SemanticIncrementalPlan;
}
