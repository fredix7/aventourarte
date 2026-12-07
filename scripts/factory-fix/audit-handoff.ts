import { types } from 'node:util';
import { runFactoryQa } from '../../src/app/shared/guide-factory-runner';
import { normalizeFixerData, fixerFingerprint as fp } from './fixer-json';
import { hasExactKeys } from './validation';
import { resolveFactoryGuideSourceIdentity } from './source-identity';
import { buildGuideSnapshot, getSnapshotNode } from './snapshot';
import { createTargetLocator, getGuideRootRef, listChildTargets } from './target-locator';
import type { GuideNode, GuideSnapshot, ResolvedTargetRef, TargetLocator } from './snapshot-contracts';
import { readActiveEditorialRule } from './semantic-review';
import type { SemanticCriterion, SemanticReference, SemanticReviewPacket } from './semantic-review-contracts';
import { planIncrementalSemanticReview, readStoredSemanticReview, semanticTargetIdentityIsAmbiguous } from './semantic-incremental';
import { semanticStoreAnchor, semanticStoreRepoRoot } from './semantic-incremental-store';
import type { IncrementalSelection, SemanticReviewStore, SemanticIncrementalPlan, SemanticIncrementalItem } from './semantic-incremental-contracts';
import type { AuthorizationManifest, AuthorizedOperation } from './authorization-contracts';
import { AUTHORIZATION_LIMITS } from './authorization-contracts';
import { sameRef, operationRef } from './modification-scope';
import { prepareFixResult } from './prepared-result';
import { readCandidateRoot } from './minimal-diff';
import { qaTargetToken } from './qa-handoff';
import { freezeResult } from './result-contracts';
import type { PreparedFixResult } from './result-contracts';
import type { StaticData } from './static-data';

export type AuditRoute = 'EDITORIAL' | 'FACTUAL' | 'CONTEXT' | 'STYLE' | 'BLOCKED';
export interface AuditOrigin {
  readonly id: string; readonly source: 'deterministic' | 'semantic';
  readonly ruleId: string | null; readonly criterion: SemanticCriterion | null;
  readonly originalSeverity: string; readonly humanSeverity: string | null; readonly humanReason: string | null;
  readonly category: string; readonly uncertainty: string | null; readonly provenance: StaticData | null;
  readonly route: AuditRoute; readonly reasons: readonly string[]; readonly justification: string;
  readonly researchQuestion: string | null; readonly recommendation: string | null;
  readonly review: string | null; readonly findingId: string | null;
  readonly support: readonly { readonly referenceId: string; readonly quote: string }[];
  readonly references: readonly SemanticReference[]; readonly ruleFingerprint: string | null;
  readonly target: ResolvedTargetRef | null; readonly location: string;
}
export interface AuditCorrectionItem {
  readonly id: string; readonly target: ResolvedTargetRef | null; readonly locator: TargetLocator | null;
  readonly content: string | null;
  readonly proposedScope: { readonly operation: 'UPDATE_VALUE'; readonly targetId: string } | null;
  readonly origins: readonly AuditOrigin[]; readonly editable: boolean;
}
export interface AuditHandoff {
  readonly version: 1; readonly id: string; readonly authority: 'PROPOSAL_ONLY_NO_WRITE_NO_EXECUTION';
  readonly sourceIdentity: GuideSnapshot['sourceIdentity']; readonly snapshotId: string;
  readonly items: readonly AuditCorrectionItem[];
  readonly unresolvedHistoricalTargets: SemanticIncrementalPlan['unresolvedHistoricalTargets'];
  readonly semanticCoverage: readonly Pick<SemanticIncrementalItem,
    'targetId' | 'criterion' | 'state' | 'reasons' | 'contextInsufficient' | 'factualContrastRequired'>[];
  readonly automaticEvaluations: 0;
}
interface SelectionInput {
  readonly repoRoot: string; readonly guidePath: string; readonly deterministic: boolean;
  readonly semantic: { readonly store: SemanticReviewStore; readonly selection: IncrementalSelection; readonly asOf: string } | null;
}
const contexts = new WeakMap<object, { input: SelectionInput; snapshot: GuideSnapshot }>();
export class AuditHandoffError extends Error {
  constructor(readonly code: 'INPUT_INVALID' | 'HANDOFF_STALE' | 'SCOPE_MISMATCH' | 'FINDING_NOT_EDITABLE') {
    super(`Factory audit handoff: ${code}.`); this.name = 'AuditHandoffError';
  }
}
const fail = (code: AuditHandoffError['code']): never => { throw new AuditHandoffError(code); };
function envelope(value: unknown, keys: readonly string[]): void {
  if (types.isProxy(value) || !hasExactKeys(value, keys)) fail('INPUT_INVALID');
}
function data(node: GuideNode): StaticData {
  if ('value' in node) return node.value;
  if (node.nodeKind === 'array') return node.elements.map(data);
  const record: Record<string, StaticData> = Object.create(null);
  node.properties.forEach(p => { record[p.name] = data(p.node); }); return record;
}
function refs(snapshot: GuideSnapshot): ResolvedTargetRef[] {
  const result = [getGuideRootRef(snapshot)];
  for (let i = 0; i < result.length; i++) result.push(...listChildTargets({ snapshot, parentRef: result[i] }));
  return result;
}
// Routing to the validator's normative source, not a second detection engine.
const routes: Readonly<Record<string, readonly [string, SemanticCriterion | null]>> = {
  structure: ['EDIT-003', null], visit: ['EDIT-005', null],
  festival: ['EDIT-011', 'temporality'], restaurant: ['EDIT-008', 'establishments'],
  itinerary: ['EDIT-012', 'itinerary'], gastronomy: ['EDIT-007', 'foodProfiles'],
  'internal-language': ['EDIT-014', 'naturalness'], 'temporal-context': ['RES-007', 'temporality'],
  'language-context': ['EDIT-014', 'naturalness'], 'technical-structure': ['EDIT-018', 'practical'],
  'technical-url': ['EDIT-004', 'practical'], 'technical-image': ['EDIT-006', 'preservation']
};
const protectedFields = new Set(['foto', 'fotos', 'check', 'checks', 'visitado', 'visitada', 'inventario', 'inventarios',
  'guiaRelacionada', 'nombre', 'titulo', 'dia', 'path', 'flag', 'flag2', 'background']);
function editableTarget(ref: ResolvedTargetRef | null): boolean {
  return !!ref && ref.nodeKind === 'string' && !ref.location.some(s => 'property' in s && protectedFields.has(s.property));
}
export function classifyAuditConcern(category: string, factual: boolean, insufficient: boolean): AuditRoute {
  return category === 'factual-doubt' || factual ? 'FACTUAL'
    : category === 'insufficient-information' || insufficient ? 'CONTEXT'
    : category === 'style-preference' ? 'STYLE' : category === 'editorial-issue' ? 'EDITORIAL' : 'BLOCKED';
}
// Presentation-only grouping. It cannot mint the host handle required by prepareAuditFix.
export function groupAuditOrigins(origins: readonly AuditOrigin[]): readonly (readonly AuditOrigin[])[] {
  const copied = normalizeFixerData(origins) as unknown as readonly AuditOrigin[];
  if (copied.length > AUTHORIZATION_LIMITS.maxActions) return fail('INPUT_INVALID');
  const groups = new Map<string, AuditOrigin[]>();
  for (const origin of copied) {
    const key = origin.target?.targetId ?? origin.id;
    const group = groups.get(key) ?? []; if (!group.some(o => o.id === origin.id)) group.push(origin); groups.set(key, group);
  }
  return [...groups.values()];
}
export function prepareAuditHandoff(input: SelectionInput): AuditHandoff {
  envelope(input, ['repoRoot', 'guidePath', 'deterministic', 'semantic']);
  if (typeof input.repoRoot !== 'string' || typeof input.guidePath !== 'string' || typeof input.deterministic !== 'boolean') return fail('INPUT_INVALID');
  const snapshot = buildGuideSnapshot({ repoRoot: input.repoRoot,
    sourceIdentity: resolveFactoryGuideSourceIdentity({ repoRoot: input.repoRoot, guidePath: input.guidePath }) });
  const allRefs = refs(snapshot), origins: AuditOrigin[] = [], rules = new Map<string, string>();
  const rule = (id: string): string => {
    if (!rules.has(id)) rules.set(id, fp(readActiveEditorialRule(input.repoRoot, id)));
    return rules.get(id)!;
  };
  if (input.deterministic) for (const issue of runFactoryQa(data(snapshot.root), { scope: 'guide' }, snapshot.sourceIdentity.ruleSet).issues) {
    const mapping = routes[issue.category ?? ''], target = allRefs.find(r => qaTargetToken(r.location) === issue.location) ?? null;
    const contextual = ['temporal-context', 'language-context'].includes(issue.category ?? '');
    origins.push({ id: fp(['deterministic', snapshot.snapshotId, issue]), source: 'deterministic',
      ruleId: mapping?.[0] ?? null, criterion: mapping?.[1] ?? null, originalSeverity: issue.severity,
      humanSeverity: null, humanReason: null, route: !mapping ? 'BLOCKED' : contextual ? 'CONTEXT' : 'EDITORIAL',
      category: issue.category ?? 'unmapped', uncertainty: null, provenance: { validator: 'runFactoryQa', snapshotId: snapshot.snapshotId },
      reasons: !mapping ? ['UNMAPPED_RULE'] : contextual ? ['CONTEXTUAL_WARNING_NOT_CORRECTION'] : [],
      justification: issue.detail, researchQuestion: null, recommendation: null, review: null, findingId: null,
      support: [], references: [], ruleFingerprint: mapping ? rule(mapping[0]) : null,
      target, location: issue.location ?? '' });
  }
  let unresolvedHistoricalTargets: AuditHandoff['unresolvedHistoricalTargets'] = [], semanticCoverage: AuditHandoff['semanticCoverage'] = [], anchor: unknown = null;
  let semantic: SelectionInput['semantic'] = null;
  if (input.semantic !== null) {
    envelope(input.semantic, ['store', 'selection', 'asOf']);
    if (semanticStoreRepoRoot(input.semantic.store) !== input.repoRoot) return fail('INPUT_INVALID');
    const selection = normalizeFixerData(input.semantic.selection) as unknown as IncrementalSelection;
    if (selection.request.guidePath !== input.guidePath) return fail('INPUT_INVALID');
    semantic = { store: input.semantic.store, selection, asOf: input.semantic.asOf };
    const plan = planIncrementalSemanticReview(semantic);
    if (plan.packet.snapshotId !== snapshot.snapshotId) return fail('HANDOFF_STALE');
    unresolvedHistoricalTargets = plan.unresolvedHistoricalTargets; anchor = semanticStoreAnchor(semantic.store);
    semanticCoverage = plan.items.map(({ targetId, criterion, state, reasons, contextInsufficient, factualContrastRequired }) =>
      ({ targetId, criterion, state, reasons, contextInsufficient, factualContrastRequired }));
    for (const item of plan.items) for (const pending of item.unresolvedFindings) {
      const original = readStoredSemanticReview({ store: semantic.store, review: pending.review }) as unknown as
        { packet: SemanticReviewPacket; record: { provenance: StaticData } };
      const f = pending.finding, target = allRefs.find(r => r.targetId === item.targetId) ?? null;
      const reasons = [...item.reasons];
      // The planner retains older findings even after a later review. Its latest-pair
      // validity is not proof of each older origin's validity. Keep those blocked.
      if (pending.review !== item.historicalReview) reasons.push('ORIGIN_NOT_LATEST_REVIEW');
      let route = classifyAuditConcern(f.category, item.factualContrastRequired, item.contextInsufficient);
      if (!item.semanticReusable || reasons.length) route = 'BLOCKED';
      origins.push({ id: fp(['semantic', pending.review, f.id, item.key]), source: 'semantic', ruleId: f.ruleId,
        criterion: f.criterion, originalSeverity: f.severity, humanSeverity: pending.humanSeverity,
        humanReason: pending.humanReason, route, reasons, justification: f.justification,
        category: f.category, uncertainty: f.uncertainty, provenance: original.record.provenance,
        researchQuestion: f.researchQuestion, recommendation: f.recommendation, review: pending.review, findingId: f.id,
        support: f.support, references: original.packet.references.filter(r => f.support.some(s => s.referenceId === r.id)), ruleFingerprint: rule(f.ruleId), target,
        location: target ? qaTargetToken(target.location) ?? '' : '' });
    }
  }
  const items = groupAuditOrigins(origins).map(originalGroup => {
    const group = originalGroup.map(o => o.target && semanticTargetIdentityIsAmbiguous(snapshot, o.target.location)
      ? { ...o, route: 'BLOCKED' as const, reasons: [...o.reasons, 'IDENTITY_AMBIGUOUS'] } : o);
    const target = group[0].target, editable = editableTarget(target) && group.every(o => o.route === 'EDITORIAL');
    const node = target ? getSnapshotNode(snapshot, target.location) : null;
    return { id: fp(group.map(o => o.id)), target, content: node?.nodeKind === 'string' ? node.value as string : null,
      locator: target ? createTargetLocator({ snapshot, targetRef: target }) : null,
      proposedScope: editable ? { operation: 'UPDATE_VALUE' as const, targetId: target!.targetId } : null, origins: group, editable };
  });
  const body = { version: 1 as const, authority: 'PROPOSAL_ONLY_NO_WRITE_NO_EXECUTION' as const,
    sourceIdentity: snapshot.sourceIdentity, snapshotId: snapshot.snapshotId, items, unresolvedHistoricalTargets, semanticCoverage, automaticEvaluations: 0 as const };
  const handoff = freezeResult({ ...body, id: fp([body, anchor]) });
  contexts.set(handoff, { input: { repoRoot: input.repoRoot, guidePath: input.guidePath, deterministic: input.deterministic, semantic }, snapshot });
  return handoff;
}
export function prepareAuditFix(input: { readonly handoff: AuditHandoff; readonly manifest: AuthorizationManifest;
  readonly requestDigest: string; readonly operations: readonly AuthorizedOperation[];
  readonly bindings: readonly { readonly itemId: string; readonly actionId: string }[] }) {
  envelope(input, ['handoff', 'manifest', 'requestDigest', 'operations', 'bindings']);
  const context = contexts.get(input.handoff); if (!context) return fail('INPUT_INVALID');
  const fresh = prepareAuditHandoff(context.input); if (fresh.id !== input.handoff.id) return fail('HANDOFF_STALE');
  const operations = normalizeFixerData(input.operations) as unknown as readonly AuthorizedOperation[];
  const bindings = normalizeFixerData(input.bindings) as unknown as readonly { itemId: string; actionId: string }[];
  if (!operations.length || operations.length > AUTHORIZATION_LIMITS.maxActions || bindings.length !== operations.length
    || new Set(bindings.map(b => b.itemId)).size !== bindings.length || new Set(bindings.map(b => b.actionId)).size !== bindings.length) return fail('SCOPE_MISMATCH');
  for (const proposed of operations) {
    const binding = bindings.find(b => b.actionId === proposed.actionId), item = fresh.items.find(i => i.id === binding?.itemId);
    if (!item?.editable || !item.target) return fail('FINDING_NOT_EDITABLE');
    if (proposed.operation.type !== 'UPDATE_VALUE' || !sameRef(item.target, operationRef(proposed.operation))) return fail('SCOPE_MISMATCH');
  }
  // Independent existing manifest, evidence, minimal diff and ACTIVE checks. No
  // authorization is synthesized from severity, grouping or review acceptance.
  const prepared = prepareFixResult({ snapshot: context.snapshot, manifest: input.manifest,
    requestDigest: input.requestDigest, operations });
  // Export inert result data, never the WeakSet-branded host capability.
  const inertPrepared = normalizeFixerData(prepared) as unknown as PreparedFixResult;
  if (prepared.status !== 'READY_TO_WRITE') return freezeResult({ handoffId: fresh.id, prepared: inertPrepared,
    prewriteQa: null, resolution: 'NOT_DEMONSTRATED' as const, semanticFollowup: [], factualFollowup: [],
    historyUpdated: false as const, semanticRoundsConsumed: 0 as const, sourceWrite: false as const });
  const candidate = data(readCandidateRoot(context.snapshot, prepared.candidateText));
  // This is a prewrite check on memory, not execution of ONLY_AFTER_CONFIRMED_WRITE.
  const prewriteQa = runFactoryQa(candidate, prepared.qaHandoff.reviewContext, context.snapshot.sourceIdentity.ruleSet);
  const candidateIssues = prewriteQa.issues;
  const selected = bindings.map(b => fresh.items.find(i => i.id === b.itemId)!);
  const deterministic = selected.flatMap(i => i.origins.filter(o => o.source === 'deterministic').map(o => ({
    originId: o.id, stillDetected: candidateIssues.some(q => q.location === o.location && q.detail === o.justification)
  })));
  const semanticFollowup = selected.flatMap(i => i.origins.filter(o => o.source === 'semantic').map(o => ({
    originId: o.id, review: o.review, findingId: o.findingId, criterion: o.criterion,
    location: i.target!.location, status: 'FOCUSED_REVIEW_REQUIRED_NOT_EXECUTED' as const
  })));
  return freezeResult({ handoffId: fresh.id, prepared: inertPrepared, prewriteQa, deterministic,
    resolution: prewriteQa.counts.errors || prewriteQa.counts.blockers || deterministic.some(d => d.stillDetected) ? 'QA_REJECTED' as const
      : semanticFollowup.length ? 'SEMANTIC_REVIEW_PENDING' as const : 'DETERMINISTIC_PREWRITE_CHECK_PASSED' as const,
    semanticFollowup, factualFollowup: [], historyUpdated: false as const, semanticRoundsConsumed: 0 as const,
    sourceWrite: false as const, postWriteHandoffExecuted: false as const });
}
