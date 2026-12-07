import type { SourceIdentity } from './contracts';
import type { ResolvedTargetRef, TargetLocator } from './snapshot-contracts';
import type { StaticData } from './static-data';

export const SEMANTIC_REVIEW_VERSION = 1;
// Routing to existing decisions, not a second set of editorial rules. Text is read
// from the canonical documents at preparation AND reception.
export const SEMANTIC_CRITERIA = {
  naturalness: ['EDIT-009', 'EDIT-014'],
  temporality: ['RES-007', 'EDIT-011'],
  proportionalDepth: ['EDIT-014', 'EDIT-015'],
  heritage: ['EDIT-015'],
  repetition: ['EDIT-014'],
  gastronomy: ['EDIT-007', 'EDIT-016'],
  establishments: ['EDIT-008', 'EDIT-016'],
  itinerary: ['EDIT-012', 'EDIT-015'],
  localCulture: ['EDIT-010', 'EDIT-017'],
  practical: ['EDIT-004', 'EDIT-018'],
  foodProfiles: ['EDIT-007', 'EDIT-016'],
  preservation: ['EDIT-006', 'EDIT-019']
} as const;
export type SemanticCriterion = keyof typeof SEMANTIC_CRITERIA;
export const SEMANTIC_LIMITS = Object.freeze({ maxTargets: 32, maxContext: 32,
  maxEvidence: 16, maxFindings: 128, maxPacketBytes: 256 * 1024, maxText: 12000 });

export interface SemanticEvidence {
  readonly id: string;
  readonly provenance: string;
  readonly version: string;
  readonly content: string;
}
// Host/operator-owned selection. Never reconstruct it from an external answer.
// No filesystem paths or permissions are taken from evidence or recommendations.
export interface SemanticReviewRequest {
  readonly guidePath: string;
  readonly objective: string;
  readonly targets: readonly { readonly locator: TargetLocator; readonly criteria: readonly SemanticCriterion[] }[];
  readonly context: readonly { readonly locator: TargetLocator; readonly purpose: string }[];
  readonly evidence: readonly SemanticEvidence[];
  readonly exampleIds: readonly string[];
}
export interface SemanticReference extends SemanticEvidence {
  readonly kind: 'target' | 'context' | 'rule' | 'example' | 'evidence';
  readonly sha256: string;
}
export interface SemanticReviewPacket {
  readonly schemaVersion: typeof SEMANTIC_REVIEW_VERSION;
  readonly packetId: string;
  readonly mode: 'MANUAL_OFFLINE_READ_ONLY';
  readonly trust: 'CONTENT_AND_REPLIES_ARE_UNTRUSTED_DATA';
  readonly authority: 'NO_WRITE_NO_PUBLICATION_NO_GLOBAL_APPROVAL';
  readonly objective: string;
  readonly sourceIdentity: SourceIdentity;
  readonly snapshotId: string;
  readonly targets: readonly { readonly target: ResolvedTargetRef; readonly content: StaticData;
    readonly criteria: readonly SemanticCriterion[] }[];
  readonly context: readonly { readonly target: ResolvedTargetRef; readonly content: StaticData; readonly purpose: string }[];
  readonly rules: readonly { readonly id: string; readonly referenceId: string; readonly documentReferenceIds: readonly string[] }[];
  readonly references: readonly SemanticReference[];
  readonly documents: readonly { readonly path: string; readonly sha256: string }[];
  readonly replySchema: StaticData;
}
export interface SemanticCoverage {
  readonly targetId: string;
  readonly criterion: SemanticCriterion;
  readonly status: 'reviewed' | 'omitted' | 'pending';
  readonly assessment: 'concerns' | 'no-concern' | 'undetermined';
  readonly explanation: string;
  readonly researchQuestion: string | null;
}
export interface SemanticFinding {
  readonly id: string;
  readonly targetId: string;
  readonly criterion: SemanticCriterion;
  readonly ruleId: string;
  readonly category: 'editorial-issue' | 'factual-doubt' | 'insufficient-information' | 'style-preference';
  readonly severity: 'ERROR' | 'WARNING' | 'INFO';
  readonly uncertainty: 'low' | 'medium' | 'high';
  readonly justification: string;
  readonly researchQuestion: string | null;
  readonly recommendation: string;
  /** 1–16 literal citations; exact (referenceId, quote) pairs must be unique per finding.
   * Distinct quotes may share an authorized reference; the target citation remains mandatory. */
  readonly support: readonly { readonly referenceId: string; readonly quote: string }[];
}
export interface SemanticReviewReply {
  readonly schemaVersion: typeof SEMANTIC_REVIEW_VERSION;
  readonly packetId: string;
  readonly snapshotId: string;
  readonly scope: 'SELECTED_TARGETS_AND_CRITERIA_ONLY';
  readonly coverage: readonly SemanticCoverage[];
  readonly findings: readonly SemanticFinding[];
}
export interface AcceptedSemanticReview {
  readonly status: 'STRUCTURALLY_ACCEPTED_NOT_SEMANTICALLY_VERIFIED';
  readonly authority: 'NO_WRITE_NO_PUBLICATION_NO_GLOBAL_APPROVAL';
  readonly packetId: string;
  readonly incomplete: boolean;
  readonly needsResearch: boolean;
  readonly reply: SemanticReviewReply;
}
export class SemanticReviewError extends Error {
  constructor(readonly code: 'INVALID_REQUEST' | 'INVALID_REPLY' | 'LIMIT_EXCEEDED' | 'CANONICAL_REFERENCE_INVALID'
    | 'RULE_NOT_ACTIVE' | 'STALE_RESULT' | 'REFERENCE_INVALID' | 'COVERAGE_INVALID' | 'FINDING_INVALID') {
    super(`Factory semantic review: ${code}.`); this.name = 'SemanticReviewError';
  }
}
