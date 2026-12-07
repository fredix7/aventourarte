import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

// Explicit local transport only. Compile using the existing Factory Fix tsconfig
// into an external TEMP folder and set FACTORY_FIX_OUT_DIR. No model selection,
// SDK, subprocess, network access, writer or evidence-path dereferencing.
const require = createRequire(import.meta.url);
try {
  const [command, requestFile, resultFile, ...extra] = process.argv.slice(2);
  if (!['prepare', 'receive'].includes(command) || !requestFile || extra.length
    || (command === 'receive') !== Boolean(resultFile) || !process.env.FACTORY_FIX_OUT_DIR) {
    throw new Error('USAGE: prepare request.json | receive request.json result.json; FACTORY_FIX_OUT_DIR required');
  }
  const compiled = name => require(path.resolve(process.env.FACTORY_FIX_OUT_DIR, 'scripts/factory-fix', `${name}.js`));
  const { decodeFixerJson } = compiled('fixer-json');
  const { prepareSemanticReview, receiveSemanticReview } = compiled('semantic-review');
  const read = file => {
    if (statSync(file).size > 512 * 1024) throw new Error('INPUT_LIMIT_EXCEEDED');
    const bytes = readFileSync(file), text = bytes.toString('utf8');
    if (!Buffer.from(text, 'utf8').equals(bytes)) throw new Error('INPUT_UTF8_INVALID');
    return text;
  };
  // The operator keeps request.json locally as the authoritative selection;
  // the reviewer supplies only result.json, never a replacement request.
  const request = decodeFixerJson(read(requestFile)), repoRoot = process.cwd();
  const result = command === 'prepare' ? prepareSemanticReview({ repoRoot, request })
    : receiveSemanticReview({ repoRoot, request, resultJson: read(resultFile) });
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
} catch (error) {
  // Do not echo untrusted guide/reply text or private evidence on failures.
  process.stderr.write(`Factory semantic transport: ${error.code ?? 'INVALID_INPUT_OR_CONFIGURATION'}\n`);
  process.exitCode = 1;
}
