import { readFileSync, lstatSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

// Operator-owned control file, never a reviewer-supplied command. No evaluation,
// network, writer, automatic recovery, anchor selection or anchor-file overwrite.
const require = createRequire(import.meta.url);
try {
  const [command, controlFile, ...extra] = process.argv.slice(2);
  const fields = {
    init: ['directory'], open: [], prepare: ['selection'], batch: ['selections'],
    reserve: ['batch', 'phase', 'selections'], receive: ['round', 'review'],
    assessment: ['review', 'findingId', 'severity', 'reason', 'provenance'],
    checkpoint: ['batch', 'selections', 'provenance', 'reason'], inspect: ['batch'],
    review: ['review'], plan: ['selection', 'asOf']
  };
  if (!Object.hasOwn(fields, command) || !controlFile || extra.length || !process.env.FACTORY_FIX_OUT_DIR) {
    throw Error('USAGE');
  }
  const compiled = name => require(path.resolve(process.env.FACTORY_FIX_OUT_DIR, 'scripts/factory-fix', name + '.js'));
  const { decodeFixerJson } = compiled('fixer-json'), { hasExactKeys } = compiled('validation');
  const api = compiled('semantic-incremental'), storage = compiled('semantic-incremental-store');
  const stat = lstatSync(controlFile);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 512 * 1024) throw Error('CONTROL_INVALID');
  const bytes = readFileSync(controlFile), text = bytes.toString('utf8');
  if (bytes.length > 512 * 1024 || !Buffer.from(text).equals(bytes)) throw Error('CONTROL_INVALID');
  const control = decodeFixerJson(text);
  const required = ['init', 'prepare'].includes(command) ? fields[command] : ['directory', 'anchor', ...fields[command]];
  if (!hasExactKeys(control, required)) throw Error('CONTROL_INVALID');
  const repoRoot = process.cwd();
  if (command === 'prepare') {
    process.stdout.write(JSON.stringify(api.prepareIncrementalSemanticReview({ repoRoot, selection: control.selection }), null, 2) + '\n');
  } else {
    const { directory, anchor, ...input } = control;
    const store = command === 'init' ? storage.initializeSemanticReviewStore({ repoRoot, directory })
      : storage.openSemanticReviewStore({ repoRoot, directory, anchor });
    const actions = {
      open: () => ({ events: storage.readSemanticJournal(store).length }),
      batch: () => api.registerSemanticBatch({ store, ...input }),
      reserve: () => api.reserveSemanticRound({ store, ...input }),
      receive: () => api.recordSemanticReview({ store, ...input }),
      assessment: () => api.recordSemanticHumanAssessment({ store, ...input }),
      checkpoint: () => api.recordSemanticCheckpoint({ store, ...input }),
      inspect: () => api.inspectSemanticBatch({ store, ...input }),
      review: () => api.readStoredSemanticReview({ store, ...input }),
      plan: () => api.planIncrementalSemanticReview({ store, ...input })
    };
    const result = command === 'init' ? { initialized: true } : actions[command]();
    process.stdout.write(JSON.stringify({ anchor: storage.semanticStoreAnchor(store), result }, null, 2) + '\n');
  }
} catch (error) {
  // Never echo untrusted input, private paths or evidence on failure.
  process.stderr.write(`Factory semantic incremental: ${error.code ?? 'INVALID_INPUT_OR_CONFIGURATION'}\n`);
  process.exitCode = 1;
}
