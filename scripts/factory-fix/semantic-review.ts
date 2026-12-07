import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import * as path from 'node:path';
import { digest } from './fingerprint';
import { decodeFixerJson, fixerFingerprint, isFixerText, normalizeFixerData } from './fixer-json';
import { hasExactKeys } from './validation';
import { resolveFactoryGuideSourceIdentity } from './source-identity';
import { buildGuideSnapshot, getSnapshotNode } from './snapshot';
import { resolveTarget } from './target-locator';
import type { GuideNode } from './snapshot-contracts';
import type { StaticData } from './static-data';
import { SEMANTIC_CRITERIA, SEMANTIC_LIMITS as L, SEMANTIC_REVIEW_VERSION, SemanticReviewError,
  type AcceptedSemanticReview, type SemanticCriterion, type SemanticReference, type SemanticReviewPacket,
  type SemanticReviewReply, type SemanticReviewRequest } from './semantic-review-contracts';

const DECISIONS = 'docs/aventourarte/decisions/decision-log.md';
const EXAMPLES = 'docs/aventourarte/examples/README.md';
const sha = (text: string | Buffer): string => createHash('sha256').update(text).digest('hex');
function fail(code: ConstructorParameters<typeof SemanticReviewError>[0]): never { throw new SemanticReviewError(code); }
const rec = (value: unknown, keys: readonly string[]): Record<string, unknown> =>
  hasExactKeys(value, keys) ? value : fail('INVALID_REPLY');
function text(value: unknown, max: number = L.maxText): string {
  if (!isFixerText(value, max) || !value.trim()) return fail('INVALID_REPLY');
  return value;
}
function list(value: unknown, max: number): readonly unknown[] {
  if (!Array.isArray(value)) return fail('INVALID_REPLY');
  if (value.length > max) return fail('LIMIT_EXCEEDED');
  return value;
}
function unique<T>(values: readonly T[]): readonly T[] {
  if (new Set(values).size !== values.length) fail('INVALID_REPLY');
  return values;
}
function oneOf(value: unknown, choices: readonly string[]): value is string {
  return typeof value === 'string' && choices.includes(value);
}
function criteria(value: unknown): readonly SemanticCriterion[] {
  const result = unique(list(value, Object.keys(SEMANTIC_CRITERIA).length).map(v => text(v, 64)));
  if (!result.length || result.some(v => !Object.hasOwn(SEMANTIC_CRITERIA, v))) fail('INVALID_REQUEST');
  return result as readonly SemanticCriterion[];
}
function nodeData(node: GuideNode): StaticData {
  if ('value' in node) return node.value;
  if (node.nodeKind === 'array') return node.elements.map(nodeData);
  const data: Record<string, StaticData> = Object.create(null);
  node.properties.forEach(p => { data[p.name] = nodeData(p.node); });
  return data;
}
function contentText(data: StaticData): string { return typeof data === 'string' && data.length ? data : JSON.stringify(data); }

// Portable output shape for a human or any compatible reviewer. This schema does
// not replace the identity, reference and cross-field checks in receive below.
// v1 already permits distinct quotes from one reference. Pair uniqueness is a
// receiver cross-check; keep the serialized schema unchanged for existing packets.
function replySchema(targetIds: readonly string[], ruleIds: readonly string[]): StaticData {
  const string = { type: 'string', minLength: 1, maxLength: L.maxText };
  const question = { anyOf: [string, { type: 'null' }] };
  const enumeration = (values: readonly string[]) => ({ type: 'string', enum: values });
  const object = (properties: Record<string, unknown>) =>
    ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
  const array = (items: unknown, maxItems: number) => ({ type: 'array', items, maxItems });
  const coverage = object({ targetId: enumeration(targetIds), criterion: enumeration(Object.keys(SEMANTIC_CRITERIA)),
    status: enumeration(['reviewed', 'omitted', 'pending']), assessment: enumeration(['concerns', 'no-concern', 'undetermined']),
    explanation: string, researchQuestion: question });
  const finding = object({ id: { ...string, maxLength: 64 }, targetId: enumeration(targetIds),
    criterion: enumeration(Object.keys(SEMANTIC_CRITERIA)), ruleId: enumeration(ruleIds),
    category: enumeration(['editorial-issue', 'factual-doubt', 'insufficient-information', 'style-preference']),
    severity: enumeration(['ERROR', 'WARNING', 'INFO']), uncertainty: enumeration(['low', 'medium', 'high']),
    justification: string, researchQuestion: question, recommendation: string,
    support: { ...array(object({ referenceId: { ...string, maxLength: 256 }, quote: string }), 16), minItems: 1 } });
  return normalizeFixerData({ $schema: 'https://json-schema.org/draft/2020-12/schema',
    ...object({ schemaVersion: { const: SEMANTIC_REVIEW_VERSION }, packetId: { type: 'string', pattern: '^[a-f0-9]{64}$' },
      snapshotId: { type: 'string', pattern: '^[a-f0-9]{64}$' }, scope: { const: 'SELECTED_TARGETS_AND_CRITERIA_ONLY' },
      coverage: array(coverage, L.maxTargets * Object.keys(SEMANTIC_CRITERIA).length), findings: array(finding, L.maxFindings) }) });
}

// Reads ONLY canonical local Markdown selected through the decision log. No links
// supplied by a guide/answer/evidence are opened, fetched or executed.
function canonicalReader(repoRoot: string) {
  const root = realpathSync.native(repoRoot), documents = new Map<string, { path: string; sha256: string; content: string }>();
  const read = (file: string): string => {
    if (!/^docs\/aventourarte\/(?:rules\/[a-z-]+\.md|decisions\/decision-log\.md|examples\/README\.md)$/.test(file)) {
      return fail('CANONICAL_REFERENCE_INVALID');
    }
    if (documents.has(file)) return documents.get(file)!.content;
    const absolute = realpathSync.native(path.join(root, file)), relative = path.relative(root, absolute);
    if (relative.startsWith('..') || path.isAbsolute(relative)) fail('CANONICAL_REFERENCE_INVALID');
    const bytes = readFileSync(absolute);
    if (bytes.length > L.maxPacketBytes) fail('LIMIT_EXCEEDED');
    const content = bytes.toString('utf8');
    if (!Buffer.from(content, 'utf8').equals(bytes)) fail('CANONICAL_REFERENCE_INVALID');
    documents.set(file, { path: file, sha256: sha(bytes), content });
    return content;
  };
  const decisions = read(DECISIONS).replace(/\r\n/g, '\n');
  const active = (id: string): string => {
    const rows = decisions.split('\n').filter(line => line.startsWith(`| ${id} |`));
    if (rows.length !== 1 || rows[0].split('|')[3].trim() !== 'ACTIVE') return fail('RULE_NOT_ACTIVE');
    return rows[0];
  };
  const rule = (id: string) => {
    const row = active(id), sections: { id: string; file: string; content: string }[] = [];
    for (const match of row.matchAll(/\]\((\.\.\/rules\/[a-z-]+\.md)(?:#([^)]+))?\)/g)) {
      const file = path.posix.normalize(path.posix.join(path.posix.dirname(DECISIONS), match[1]));
      const blocks = read(file).replace(/\r\n/g, '\n').split(/(?=^## )/m)
        .filter(block => /^## ACTIVE — /u.test(block));
      if (!blocks.length) fail('CANONICAL_REFERENCE_INVALID');
      const slug = (heading: string): string => heading.toLowerCase().replace(/^## /, '')
        .replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/ /g, '-');
      const selected = match[2] ? blocks.filter(block => slug(block.split('\n')[0]) === match[2]) : blocks;
      if (!selected.length) fail('CANONICAL_REFERENCE_INVALID');
      selected.forEach(block => sections.push({ id: `canonical:${file}#${slug(block.split('\n')[0])}`, file, content: block }));
    }
    if (!sections.length) fail('CANONICAL_REFERENCE_INVALID');
    return { row, sections };
  };
  const example = (id: string): string => {
    active('EX-002'); active('EX-003');
    if (!/^EX-002-0[1-6]$/.test(id)) return fail('REFERENCE_INVALID');
    const examples = read(EXAMPLES).replace(/\r\n/g, '\n');
    const rows = examples.split('\n').filter(line => line.startsWith(`| ${id} ·`));
    const extracts = [...examples.matchAll(/#### Fuente \d{2} — [^\n]+\n([\s\S]*?)```text\n([\s\S]*?)\n```/g)];
    const selected = extracts[Number(id.slice(-2)) - 1];
    if (rows.length !== 1 || !selected) return fail('CANONICAL_REFERENCE_INVALID');
    const expected = /SHA-256 extracto: `([a-f0-9]{64})`/.exec(selected[1])?.[1];
    if (sha(selected[2]) !== expected) return fail('CANONICAL_REFERENCE_INVALID');
    return rows[0] + '\n' + selected[0];
  };
  return { rule, example, documents };
}

// Shared canonical lookup for offline consumers; not another rule registry.
export function readActiveEditorialRule(repoRoot: string, id: string) {
  if (typeof id !== 'string' || !/^(?:EDIT|RES)-\d{3}$/.test(id)) return fail('RULE_NOT_ACTIVE');
  return canonicalReader(repoRoot).rule(id);
}

export function prepareSemanticReview(input: { readonly repoRoot: string; readonly request: SemanticReviewRequest }): SemanticReviewPacket {
  // Safe inert-data utilities are shared with the existing Fixer transport, not its
  // permissions, executor, inference channel or response-to-plan adapter.
  let raw: unknown;
  try { raw = normalizeFixerData(input.request); } catch { return fail('INVALID_REQUEST'); }
  const request = rec(raw, ['guidePath', 'objective', 'targets', 'context', 'evidence', 'exampleIds']);
  const identity = resolveFactoryGuideSourceIdentity({ repoRoot: input.repoRoot, guidePath: text(request['guidePath'], 512) });
  const snapshot = buildGuideSnapshot({ repoRoot: input.repoRoot, sourceIdentity: identity });
  const canonical = canonicalReader(input.repoRoot), references: SemanticReference[] = [];
  const add = (id: string, kind: SemanticReference['kind'], content: string, provenance: string, version: string): void => {
    if (references.some(ref => ref.id === id)) fail('REFERENCE_INVALID');
    references.push({ id, kind, content, provenance, version, sha256: sha(content) });
  };
  const targets = list(request['targets'], L.maxTargets).map(item => {
    const selected = rec(item, ['locator', 'criteria']);
    const target = resolveTarget({ snapshot, locator: selected['locator'] as SemanticReviewRequest['targets'][number]['locator'] });
    const content = nodeData(getSnapshotNode(snapshot, target.location)!);
    add(`target:${target.targetId}`, 'target', contentText(content), identity.sourcePath, snapshot.snapshotId);
    return { target, content, criteria: criteria(selected['criteria']) };
  });
  if (!targets.length) fail('INVALID_REQUEST');
  const context = list(request['context'], L.maxContext).map(item => {
    const selected = rec(item, ['locator', 'purpose']);
    const target = resolveTarget({ snapshot, locator: selected['locator'] as SemanticReviewRequest['context'][number]['locator'] });
    const content = nodeData(getSnapshotNode(snapshot, target.location)!);
    add(`context:${target.targetId}`, 'context', contentText(content), identity.sourcePath, snapshot.snapshotId);
    return { target, content, purpose: text(selected['purpose']) };
  });
  const ruleIds = [...new Set(targets.flatMap(target => target.criteria.flatMap(c => [...SEMANTIC_CRITERIA[c]])))].sort();
  const rules = ruleIds.map(id => {
    const referenceId = `rule:${id}`, rule = canonical.rule(id);
    add(referenceId, 'rule', rule.row, DECISIONS, 'ACTIVE');
    for (const section of rule.sections) if (!references.some(ref => ref.id === section.id)) {
      add(section.id, 'rule', section.content, section.file, 'ACTIVE');
    }
    return { id, referenceId, documentReferenceIds: rule.sections.map(section => section.id) };
  });
  for (const item of list(request['evidence'], L.maxEvidence)) {
    const evidence = rec(item, ['id', 'content', 'provenance', 'version']), id = text(evidence['id'], 64);
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) fail('INVALID_REQUEST');
    add(`evidence:${id}`, 'evidence', text(evidence['content']), text(evidence['provenance']), text(evidence['version'], 256));
  }
  for (const id of unique(list(request['exampleIds'], 6).map(value => text(value, 16)))) {
    add(`example:${id}`, 'example', canonical.example(id), EXAMPLES, 'EX-002/EX-003 historical limited scope');
  }
  const body = { schemaVersion: SEMANTIC_REVIEW_VERSION, mode: 'MANUAL_OFFLINE_READ_ONLY' as const,
    trust: 'CONTENT_AND_REPLIES_ARE_UNTRUSTED_DATA' as const,
    authority: 'NO_WRITE_NO_PUBLICATION_NO_GLOBAL_APPROVAL' as const, objective: text(request['objective']),
    sourceIdentity: identity, snapshotId: snapshot.snapshotId, targets, context, rules, references,
    documents: [...canonical.documents.values()].map(({ path: file, sha256 }) => ({ path: file, sha256 })),
    replySchema: replySchema(targets.map(item => item.target.targetId), ruleIds) };
  if (Buffer.byteLength(JSON.stringify(body), 'utf8') > L.maxPacketBytes) fail('LIMIT_EXCEEDED');
  const packetId = digest(['factory-semantic-review', SEMANTIC_REVIEW_VERSION, fixerFingerprint(body)]);
  return normalizeFixerData({ ...body, packetId }) as unknown as SemanticReviewPacket;
}

export function receiveSemanticReview(input: { readonly repoRoot: string; readonly request: SemanticReviewRequest;
  readonly resultJson: string }): AcceptedSemanticReview {
  // Re-read source, catalog and normative/example documents. A supplied old packet,
  // snapshot object or external "current" hash is never authority for acceptance.
  const packet = prepareSemanticReview(input);
  let raw: unknown;
  try { raw = decodeFixerJson(input.resultJson); } catch { return fail('INVALID_REPLY'); }
  const reply = rec(raw, ['schemaVersion', 'packetId', 'snapshotId', 'scope', 'coverage', 'findings']);
  if (reply['schemaVersion'] !== SEMANTIC_REVIEW_VERSION || reply['scope'] !== 'SELECTED_TARGETS_AND_CRITERIA_ONLY') fail('INVALID_REPLY');
  if (reply['packetId'] !== packet.packetId || reply['snapshotId'] !== packet.snapshotId) fail('STALE_RESULT');
  const expected = new Map<string, SemanticReviewPacket['targets'][number]>(packet.targets.flatMap(item => item.criteria.map(criterion =>
    [`${item.target.targetId}:${criterion}`, item] as const)));
  const coverage = list(reply['coverage'], L.maxTargets * Object.keys(SEMANTIC_CRITERIA).length);
  const covered = new Map<string, Record<string, unknown>>();
  for (const item of coverage) {
    const c = rec(item, ['targetId', 'criterion', 'status', 'assessment', 'explanation', 'researchQuestion']);
    const key = `${text(c['targetId'], 64)}:${text(c['criterion'], 64)}`;
    if (!expected.has(key) || covered.has(key)) fail('COVERAGE_INVALID');
    if (!oneOf(c['status'], ['reviewed', 'omitted', 'pending'])
      || !oneOf(c['assessment'], ['concerns', 'no-concern', 'undetermined'])
      || (c['status'] === 'reviewed') !== (c['assessment'] !== 'undetermined')) fail('COVERAGE_INVALID');
    text(c['explanation']);
    if (c['researchQuestion'] !== null) {
      text(c['researchQuestion']);
      if (c['assessment'] === 'no-concern') fail('COVERAGE_INVALID');
    }
    covered.set(key, c);
  }
  if (covered.size !== expected.size) fail('COVERAGE_INVALID');
  const findings = list(reply['findings'], L.maxFindings), ids = new Set<string>(), found = new Set<string>();
  for (const item of findings) {
    const f = rec(item, ['id', 'targetId', 'criterion', 'ruleId', 'category', 'severity', 'uncertainty',
      'justification', 'researchQuestion', 'recommendation', 'support']);
    const id = text(f['id'], 64), key = `${text(f['targetId'], 64)}:${text(f['criterion'], 64)}`;
    const target = expected.get(key), criterion = f['criterion'] as SemanticCriterion;
    if (ids.has(id) || !target || covered.get(key)?.['assessment'] !== 'concerns') fail('FINDING_INVALID');
    ids.add(id); found.add(key);
    if (!(SEMANTIC_CRITERIA[criterion] as readonly unknown[]).includes(f['ruleId'])
      || !packet.rules.some(rule => rule.id === f['ruleId'])) fail('RULE_NOT_ACTIVE');
    if (!oneOf(f['category'], ['editorial-issue', 'factual-doubt', 'insufficient-information', 'style-preference'])
      || !oneOf(f['severity'], ['ERROR', 'WARNING', 'INFO'])
      || !oneOf(f['uncertainty'], ['low', 'medium', 'high'])) fail('FINDING_INVALID');
    text(f['justification']); text(f['recommendation']);
    if (f['researchQuestion'] !== null) text(f['researchQuestion']);
    if (f['category'] === 'factual-doubt' && (f['researchQuestion'] === null || f['severity'] !== 'WARNING'
        || f['uncertainty'] === 'low')
      || f['category'] === 'style-preference' && (f['severity'] !== 'INFO' || f['researchQuestion'] !== null)
      || f['severity'] === 'ERROR' && (f['category'] !== 'editorial-issue' || f['uncertainty'] !== 'low'
        || f['researchQuestion'] !== null)) fail('FINDING_INVALID');
    const support = list(f['support'], 16), refs = new Map<string, Set<string>>();
    for (const item of support) {
      const s = rec(item, ['referenceId', 'quote']), refId = text(s['referenceId'], 256), quote = text(s['quote']);
      const ref = packet.references.find(r => r.id === refId);
      if (!ref || refs.get(refId)?.has(quote) || !ref.content.includes(quote)) fail('REFERENCE_INVALID');
      // Separate keys preserve the exact pair without delimiter collisions.
      if (!refs.has(refId)) refs.set(refId, new Set<string>());
      refs.get(refId)!.add(quote);
    }
    if (!refs.has(`target:${target.target.targetId}`)) fail('REFERENCE_INVALID');
  }
  for (const [key, c] of covered) if ((c['assessment'] === 'concerns') !== found.has(key)) fail('COVERAGE_INVALID');
  return normalizeFixerData({ status: 'STRUCTURALLY_ACCEPTED_NOT_SEMANTICALLY_VERIFIED', authority: packet.authority,
    packetId: packet.packetId, incomplete: coverage.some(c => (c as Record<string, unknown>)['status'] !== 'reviewed'),
    needsResearch: [...coverage, ...findings].some(f => (f as Record<string, unknown>)['researchQuestion'] !== null),
    reply: raw as SemanticReviewReply }) as unknown as AcceptedSemanticReview;
}
