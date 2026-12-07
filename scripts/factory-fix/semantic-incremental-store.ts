import { createHash, randomBytes } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, linkSync, lstatSync, mkdirSync, openSync, readFileSync,
  readdirSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs';
import * as path from 'node:path';
import { decodeFixerJson, fixerFingerprint, normalizeFixerData, serializeFixerData } from './fixer-json';
import { hasExactKeys, isSha256 } from './validation';
import { INCREMENTAL_LIMITS as L, SEMANTIC_JOURNAL_VERSION, SEMANTIC_HISTORY_AUTHORITY,
  SemanticIncrementalError, type SemanticReviewStore, type SemanticStoreAnchor, type SemanticJournalEvent } from './semantic-incremental-contracts';

interface StoreState { directory: string; repoRoot: string; anchor: SemanticStoreAnchor }
const stores = new WeakMap<SemanticReviewStore, StoreState>();
const hash = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');
const fail = (code: ConstructorParameters<typeof SemanticIncrementalError>[0]): never => { throw new SemanticIncrementalError(code); };
const samePath = (a: string, b: string): boolean => process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
function canonicalDirectory(value: string): string {
  if (typeof value !== 'string' || !path.isAbsolute(value)) return fail('STORE_INVALID');
  const resolved = realpathSync.native(value);
  if (!samePath(path.resolve(value), resolved) || !lstatSync(value).isDirectory() || lstatSync(value).isSymbolicLink()) return fail('STORE_INVALID');
  return resolved;
}
function state(store: SemanticReviewStore): StoreState {
  const s = stores.get(store); if (!s) return fail('STORE_INVALID');
  if (canonicalDirectory(s.directory) !== s.directory || canonicalDirectory(s.repoRoot) !== s.repoRoot) return fail('STORE_INVALID');
  return s;
}
function readRegular(file: string, max = L.maxBlobBytes): Buffer {
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > max) return fail('STORE_CORRUPT');
  const bytes = readFileSync(file);
  if (bytes.length > max || !Buffer.from(bytes.toString('utf8'), 'utf8').equals(bytes)) return fail('STORE_CORRUPT');
  return bytes;
}
function directoryChild(root: string, child: string): string {
  const target = path.join(root, child);
  if (canonicalDirectory(target) !== target) return fail('STORE_INVALID');
  return target;
}
// Publish immutable files without overwriting existing names. A crash can leave staging
// or an unacknowledged tip: both block recovery until the operator reconciles the anchor.
function publish(s: StoreState, file: string, bytes: Buffer): void {
  const staging = directoryChild(s.directory, 'staging'), temp = path.join(staging, randomBytes(16).toString('hex'));
  let fd: number | undefined;
  try {
    fd = openSync(temp, 'wx', 0o600); writeFileSync(fd, bytes); fsyncSync(fd); closeSync(fd); fd = undefined;
    linkSync(temp, file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return fail('STORE_CONFLICT');
    throw error;
  } finally { if (fd !== undefined) closeSync(fd); if (existsSync(temp)) unlinkSync(temp); }
}
function token(s: StoreState): SemanticReviewStore {
  const t = Object.freeze({}) as SemanticReviewStore; stores.set(t, s); return t;
}
function checkAnchor(anchor: SemanticStoreAnchor): SemanticStoreAnchor {
  const a = normalizeFixerData(anchor);
  if (!hasExactKeys(a, ['version', 'storeId', 'sequence', 'hash']) || a['version'] !== 1
    || !isSha256(a['storeId']) || !isSha256(a['hash']) || !Number.isSafeInteger(a['sequence'])
    || (a['sequence'] as number) < 0 || (a['sequence'] as number) > L.maxEvents) return fail('STORE_INVALID');
  return a as unknown as SemanticStoreAnchor;
}
export function initializeSemanticReviewStore(input: { readonly repoRoot: string; readonly directory: string }): SemanticReviewStore {
  const repoRoot = canonicalDirectory(input.repoRoot);
  if (!path.isAbsolute(input.directory)) return fail('STORE_INVALID');
  const parent = canonicalDirectory(path.dirname(input.directory)), directory = path.join(parent, path.basename(input.directory));
  const relative = path.relative(repoRoot, directory);
  if (!relative || !relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative)) return fail('STORE_MUST_BE_EXTERNAL');
  if (!existsSync(directory)) mkdirSync(directory, { mode: 0o700 });
  if (canonicalDirectory(directory) !== directory || readdirSync(directory).length) return fail('STORE_INVALID');
  for (const child of ['events', 'blobs', 'staging']) mkdirSync(path.join(directory, child), { mode: 0o700 });
  const header = { version: SEMANTIC_JOURNAL_VERSION, storeId: randomBytes(32).toString('hex'), repoRoot,
    authority: SEMANTIC_HISTORY_AUTHORITY };
  const bytes = Buffer.from(serializeFixerData(header) + '\n');
  const s: StoreState = { repoRoot, directory, anchor: { version: 1, storeId: header.storeId, sequence: 0, hash: hash(bytes) } };
  publish(s, path.join(directory, 'store.json'), bytes);
  return token(s);
}
export function openSemanticReviewStore(input: { readonly repoRoot: string; readonly directory: string;
  readonly anchor: SemanticStoreAnchor }): SemanticReviewStore {
  const repoRoot = canonicalDirectory(input.repoRoot), directory = canonicalDirectory(input.directory);
  const relative = path.relative(repoRoot, directory);
  if (!relative || !relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative)) return fail('STORE_MUST_BE_EXTERNAL');
  const store = token({ repoRoot, directory, anchor: checkAnchor(input.anchor) });
  readSemanticJournal(store); return store;
}
export function semanticStoreAnchor(store: SemanticReviewStore): SemanticStoreAnchor {
  readSemanticJournal(store); return Object.freeze({ ...state(store).anchor });
}
export function semanticStoreRepoRoot(store: SemanticReviewStore): string { return state(store).repoRoot; }
export function readSemanticJournal(store: SemanticReviewStore): readonly SemanticJournalEvent[] {
  const s = state(store);
  try {
    if (readdirSync(s.directory).sort().join('|') !== 'blobs|events|staging|store.json'
      || readdirSync(directoryChild(s.directory, 'staging')).length) return fail('STORE_CORRUPT');
    const headerBytes = readRegular(path.join(s.directory, 'store.json')), header = decodeFixerJson(headerBytes.toString('utf8'));
    if (!hasExactKeys(header, ['version', 'storeId', 'repoRoot', 'authority']) || header['version'] !== 1
      || header['storeId'] !== s.anchor.storeId || header['repoRoot'] !== s.repoRoot
      || header['authority'] !== SEMANTIC_HISTORY_AUTHORITY) return fail('STORE_CORRUPT');
    const eventsDir = directoryChild(s.directory, 'events'), names = readdirSync(eventsDir).sort();
    if (names.length !== s.anchor.sequence || names.length > L.maxEvents) return fail('STORE_CONFLICT');
    const events: SemanticJournalEvent[] = []; let previous = hash(headerBytes);
    for (let i = 0; i < names.length; i++) {
      if (names[i] !== `${String(i + 1).padStart(6, '0')}.json`) return fail('STORE_CORRUPT');
      const event = decodeFixerJson(readRegular(path.join(eventsDir, names[i])).toString('utf8'));
      if (!hasExactKeys(event, ['version', 'sequence', 'previousHash', 'type', 'data', 'hash'])
        || event['version'] !== 1 || event['sequence'] !== i + 1 || event['previousHash'] !== previous
        || !['batch', 'round', 'review', 'assessment', 'checkpoint'].includes(event['type'] as string)) return fail('STORE_CORRUPT');
      const { hash: digest, ...body } = event;
      if (fixerFingerprint(body) !== digest) return fail('STORE_CORRUPT');
      events.push(event as unknown as SemanticJournalEvent); previous = digest as string;
    }
    if (previous !== s.anchor.hash) return fail('STORE_CORRUPT');
    return Object.freeze(events);
  } catch (error) { if (error instanceof SemanticIncrementalError) throw error; return fail('STORE_CORRUPT'); }
}
export function appendSemanticEvent(store: SemanticReviewStore, type: SemanticJournalEvent['type'], data: unknown): SemanticJournalEvent {
  readSemanticJournal(store); const s = state(store);
  if (s.anchor.sequence >= L.maxEvents) return fail('LIMIT_EXCEEDED');
  const body = normalizeFixerData({ version: 1, sequence: s.anchor.sequence + 1, previousHash: s.anchor.hash, type, data });
  const event = normalizeFixerData({ ...body as object, hash: fixerFingerprint(body) }) as unknown as SemanticJournalEvent;
  const bytes = Buffer.from(serializeFixerData(event) + '\n');
  publish(s, path.join(directoryChild(s.directory, 'events'), `${String(event.sequence).padStart(6, '0')}.json`), bytes);
  s.anchor = { version: 1, storeId: s.anchor.storeId, sequence: event.sequence, hash: event.hash };
  return event;
}
export function putSemanticBlob(store: SemanticReviewStore, text: string): string {
  normalizeFixerData(text); const bytes = Buffer.from(text, 'utf8');
  if (bytes.length > L.maxBlobBytes) return fail('LIMIT_EXCEEDED');
  const s = state(store), digest = hash(bytes), file = path.join(directoryChild(s.directory, 'blobs'), digest + '.bin');
  if (existsSync(file)) { if (!readRegular(file).equals(bytes)) return fail('STORE_CORRUPT'); }
  else { try { publish(s, file, bytes); } catch (e) { if (!(e instanceof SemanticIncrementalError) || e.code !== 'STORE_CONFLICT') throw e;
    if (!readRegular(file).equals(bytes)) return fail('STORE_CORRUPT'); } }
  return digest;
}
export function readSemanticBlob(store: SemanticReviewStore, digest: string): string {
  if (!isSha256(digest)) return fail('STORE_CORRUPT');
  try { const bytes = readRegular(path.join(directoryChild(state(store).directory, 'blobs'), digest + '.bin'));
    if (hash(bytes) !== digest) return fail('STORE_CORRUPT'); return bytes.toString('utf8');
  } catch (e) { if (e instanceof SemanticIncrementalError) throw e; return fail('STORE_CORRUPT'); }
}
