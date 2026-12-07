import type { SemanticCriterion, SemanticReviewRequest, SemanticReviewPacket, SemanticFinding } from './semantic-review-contracts';
import type { StaticData } from './static-data';

// Storage/planning metadata, not a second review protocol. v1 packets and replies remain unchanged.
export const SEMANTIC_JOURNAL_VERSION = 1;
export const INCREMENTAL_LIMITS = Object.freeze({ maxEvents: 512, maxBlobBytes: 512 * 1024,
  maxBatchPackets: 32, maxBatchPairs: 384, maxSharedFiles: 16, initialRounds: 2 });
export const SEMANTIC_HISTORY_AUTHORITY = 'NO_WRITE_NO_PUBLICATION_NO_GLOBAL_APPROVAL' as const;
export interface SemanticStoreAnchor {
  readonly version: 1; readonly storeId: string; readonly sequence: number; readonly hash: string;
}
declare const storeBrand: unique symbol;
export interface SemanticReviewStore { readonly [storeBrand]: true }
export interface SemanticJournalEvent {
  readonly version: 1; readonly sequence: number; readonly previousHash: string;
  readonly type: 'batch' | 'round' | 'review' | 'assessment' | 'checkpoint';
  readonly data: StaticData; readonly hash: string;
}
export interface SemanticProvenance {
  readonly actor: string; readonly at: string; readonly origin: string;
}
export interface SemanticPairPolicy {
  readonly targetId: string; readonly criterion: SemanticCriterion;
  readonly sharedFiles: readonly string[];
  readonly conditions: string;
  readonly factual: 'not-assessed' | 'supported' | 'needs-contrast' | 'not-applicable';
  readonly validUntil: string | null;
}
export interface IncrementalSelection {
  readonly request: SemanticReviewRequest;
  readonly extraInstructions: string;
  readonly policies: readonly SemanticPairPolicy[];
}
export interface HistoricalSemanticInput {
  readonly requestJson: string; readonly resultJson: string;
  // Exact instructions actually delivered. Historical instructions are never silently upgraded.
  readonly instructions: string; readonly policies: readonly SemanticPairPolicy[];
  readonly provenance: SemanticProvenance;
}
export interface SemanticPairBinding {
  readonly key: string; readonly guideKey: string; readonly address: StaticData;
  readonly ambiguous: boolean; readonly targetId: string; readonly criterion: SemanticCriterion;
  readonly fingerprint: string; readonly context: string; readonly rules: string;
  readonly examples: string; readonly evidence: string; readonly instructions: string;
  readonly objective: string; readonly sharedFiles: readonly { readonly path: string; readonly sha256: string }[];
  readonly conditions: string;
  readonly factual: SemanticPairPolicy['factual']; readonly validUntil: string | null;
}
export interface StoredSemanticReview {
  readonly acceptance: 'STRUCTURALLY_ACCEPTED_NOT_SEMANTICALLY_VERIFIED';
  readonly round: string; readonly packetId: string; readonly guideKey: string;
  readonly requestBlob: string; readonly resultBlob: string; readonly packetBlob: string;
  readonly instructionsBlob: string; readonly provenance: SemanticProvenance;
  readonly pairs: readonly SemanticPairBinding[];
}
export interface SemanticIncrementalItem {
  readonly key: string; readonly targetId: string; readonly criterion: SemanticCriterion;
  readonly state: 'PENDING_REVIEW' | 'REUSABLE' | 'INVALIDATED' | 'UNRESOLVED_FINDING'
    | 'FACTUAL_CONTRAST_REQUIRED' | 'CONTEXT_INSUFFICIENT';
  readonly semanticReusable: boolean; readonly reasons: readonly string[];
  readonly historicalReview: string | null; readonly historicalPacket: string | null;
  readonly unresolvedFindings: readonly { readonly review: string; readonly finding: SemanticFinding;
    readonly humanSeverity: SemanticFinding['severity'] | null; readonly humanReason: string | null }[];
  readonly factualContrastRequired: boolean; readonly contextInsufficient: boolean;
  readonly factualStatus: SemanticPairPolicy['factual'];
}
export interface SemanticIncrementalPlan {
  readonly authority: typeof SEMANTIC_HISTORY_AUTHORITY;
  readonly packet: SemanticReviewPacket;
  readonly instructions: string;
  readonly items: readonly SemanticIncrementalItem[];
  readonly unresolvedHistoricalTargets: readonly { readonly key: string; readonly review: string; readonly reason: string;
    readonly findingIds: readonly string[] }[];
  readonly automaticEvaluations: 0;
}
export class SemanticIncrementalError extends Error {
  constructor(readonly code: 'STORE_INVALID' | 'STORE_CORRUPT' | 'STORE_CONFLICT' | 'STORE_MUST_BE_EXTERNAL'
    | 'INPUT_INVALID' | 'LIMIT_EXCEEDED' | 'REVIEW_NOT_RESERVED' | 'ROUND_PHASE_INVALID'
    | 'CHECKPOINT_REQUIRED' | 'SCOPE_REQUIRES_CHECKPOINT' | 'HISTORY_AMBIGUOUS') {
    super(`Factory semantic incremental: ${code}.`); this.name = 'SemanticIncrementalError';
  }
}
