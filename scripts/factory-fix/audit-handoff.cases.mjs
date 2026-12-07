import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.env.FACTORY_FIX_OUT_DIR, archive = process.env.AUDIT_HANDOFF_ARCHIVE;
if (!out || !archive) throw Error('FACTORY_FIX_OUT_DIR and AUDIT_HANDOFF_ARCHIVE required (read-only existing 176/177 fixtures).');
const require = createRequire(import.meta.url), ts = require('typescript');
const mod = n => require(path.join(out, 'scripts/factory-fix', n + '.js'));
const api = mod('audit-handoff'), { createAuthorizationManifest } = mod('authorization');
const { resolveFactoryGuideSourceIdentity } = mod('source-identity'), { buildGuideSnapshot } = mod('snapshot');
const { getGuideRootRef, listChildTargets } = mod('target-locator');
const { createCandidateOperation } = mod('operations'), { isHostPreparedFixResult } = mod('prepared-result');
const { openSemanticReviewStore, semanticStoreAnchor, readSemanticJournal } = mod('semantic-incremental-store');
const { inspectSemanticBatch } = mod('semantic-incremental');
const hash = b => createHash('sha256').update(b).digest('hex'), clone = v => JSON.parse(JSON.stringify(v));
const temp = realpathSync.native(tmpdir()), catalog = 'src/app/shared/guide-factory-catalog.ts', source = 'src/app/guides/fixture.guide.ts';
const docs = ['decisions/decision-log.md', 'examples/README.md', 'qa/checklist.md', 'workflows.md', ...[
  'guide-structure', 'estilo-editorial', 'que-visitar', 'gastronomia', 'donde-comer', 'cultura-vida-local',
  'investigacion', 'fiestas', 'maps-web-reservas', 'imagenes-cloudinary'].map(n => `rules/${n}.md`)];
const results = [];
function fixture(run) {
  const folder = mkdtempSync(path.join(temp, 'factory-audit-handoff-')), repoRoot = path.join(folder, 'repo');
  try {
    mkdirSync(path.join(repoRoot, 'src/app/guides'), { recursive: true }); mkdirSync(path.join(repoRoot, 'src/app/shared'), { recursive: true });
    const text = readFileSync(path.join(root, catalog), 'utf8'), ast = ts.createSourceFile('catalog.ts', text, ts.ScriptTarget.ES2022, true);
    const imports = ast.statements.filter(ts.isImportDeclaration), assignment = ast.statements.filter(ts.isVariableStatement)
      .flatMap(s => s.declarationList.declarations).find(d => d.name.getText(ast) === 'guideAssignments').initializer;
    writeFileSync(path.join(repoRoot, catalog), text.slice(0, imports[1].getStart(ast)) + "import { FIXTURE_GUIDE } from '../guides/fixture.guide';"
      + text.slice(imports.at(-1).end, assignment.getStart(ast)) + "[[FIXTURE_GUIDE, 'generic']]" + text.slice(assignment.end));
    for (const f of docs) { const to = path.join(repoRoot, 'docs/aventourarte', f); mkdirSync(path.dirname(to), { recursive: true }); cpSync(path.join(root, 'docs/aventourarte', f), to); }
    const data = { path: 'fixture/path', nombre: 'Fixture', descripcion: 'Descripción suficiente.', inventory: ['A', 'B'],
      secciones: [{ titulo: 'Visitas', lugares: [
        { nombre: 'A', descripcion: 'Según nuestra investigación, la fachada da a la plaza.', foto: 'cld:fixture/a', checks: { visitado: true },
          lugares: [{ nombre: 'Interior', descripcion: 'Según nuestra investigación, conserva una escalera.', foto: 'cld:fixture/interior' }] },
        { nombre: 'B', descripcion: 'Puente junto al río.', web: '/inherited-invalid', foto: 'cld:fixture/b' }
      ] }] };
    const ctx = { folder, repoRoot, data, save() { writeFileSync(path.join(repoRoot, source), 'export const FIXTURE_GUIDE = {'
      + Object.entries(data).map(([k, v]) => k + ':' + JSON.stringify(v)).join(',') + '};\n'); } };
    ctx.save(); return run(ctx);
  } finally { assert.equal(path.dirname(realpathSync.native(folder)), temp); assert.ok(path.basename(folder).startsWith('factory-audit-handoff-')); rmSync(folder, { recursive: true, force: true }); }
}
const handoff = ctx => api.prepareAuditHandoff({ repoRoot: ctx.repoRoot, guidePath: 'fixture/path', deterministic: true, semantic: null });
const snapshot = ctx => buildGuideSnapshot({ repoRoot: ctx.repoRoot, sourceIdentity: resolveFactoryGuideSourceIdentity({ repoRoot: ctx.repoRoot, guidePath: 'fixture/path' }) });
function at(s, steps) { let r = getGuideRootRef(s); for (const step of steps) r = listChildTargets({ snapshot: s, parentRef: r })
  .find(x => typeof step === 'string' ? x.location.at(-1).property === step : x.location.at(-1).element === step); assert.ok(r); return r; }
const route = ['secciones', 0, 'lugares', 0, 'descripcion'];
function authorize(s, target, value) {
  const request = { requestId: 'independent-synthetic-operator-grant', nonce: null, allowPartial: false,
    preconditions: { guidePath: s.sourceIdentity.guidePath, sourceIdentity: s.sourceIdentity, sourceHash: s.sourceHash,
      catalogHash: s.sourceIdentity.catalogBinding.catalogHash, snapshotId: s.snapshotId, ruleSet: s.sourceIdentity.ruleSet },
    scopeTargets: [{ scopeId: 'selected-field', ref: target, extent: 'PROPERTY', allowedDescendants: [], allowedOperations: ['UPDATE_VALUE'] }],
    actions: [{ actionKey: 'replace-field', requirement: 'REQUIRED', scopeId: 'selected-field', operation: { type: 'UPDATE_VALUE', targetRef: target, value },
      preconditions: { mode: 'VALUE', expectedValue: readNode(s.root, target.location).value }, payloadConstraint: { mode: 'EXACT_VALUE' },
      evidencePolicy: { allowedIds: [], minimum: 0 }, dependencies: [], explicitRemoval: false }], evidenceBindings: [] };
  const manifest = createAuthorizationManifest({ snapshot: s, request });
  return { manifest, requestDigest: manifest.requestDigest,
    operations: [{ actionId: manifest.authorizedActions[0].actionId, operation: manifest.authorizedActions[0].operation, evidenceIds: [] }] };
}
function readNode(n, location) { for (const s of location) n = 'property' in s ? n.properties.find(p => p.name === s.property).node : n.elements[s.element]; return n; }
function fix(h, grant, item = h.items.find(i => i.editable)) { return api.prepareAuditFix({ handoff: h, ...grant,
  bindings: [{ itemId: item.id, actionId: grant.operations[0].actionId }] }); }
function record(name, value) { results.push({ name, ...value }); }
after(() => { if (process.env.AUDIT_HANDOFF_RESULTS) writeFileSync(process.env.AUDIT_HANDOFF_RESULTS, JSON.stringify(results, null, 2) + '\n'); });

test('authorized deterministic correction: exact field, minimum diff, preserved resources and pending postwrite handoff', () => fixture(ctx => {
  const h = handoff(ctx), s = snapshot(ctx), item = h.items.find(i => i.target?.targetId === at(s, route).targetId);
  assert.equal(item.origins[0].ruleId, 'EDIT-014'); assert.ok(item.origins[0].ruleFingerprint);
  assert.equal(item.content, ctx.data.secciones[0].lugares[0].descripcion);
  const before = readFileSync(path.join(ctx.repoRoot, source));
  const result = fix(h, authorize(s, item.target, 'La fachada da a la plaza.'), item);
  assert.equal(result.resolution, 'DETERMINISTIC_PREWRITE_CHECK_PASSED');
  assert.ok(result.deterministic.every(d => !d.stillDetected)); assert.equal(result.prepared.changedTargets.length, 1);
  assert.equal(result.prepared.qaHandoff.execute, 'ONLY_AFTER_CONFIRMED_WRITE'); assert.equal(result.postWriteHandoffExecuted, false);
  assert.equal(result.prepared.diagnostics.qaExecuted, false); assert.equal(isHostPreparedFixResult(result.prepared), false);
  const original = before.toString(), expected = original.replace(JSON.stringify(ctx.data.secciones[0].lugares[0].descripcion), JSON.stringify('La fachada da a la plaza.'));
  assert.equal(result.prepared.candidateText, expected); assert.deepEqual(readFileSync(path.join(ctx.repoRoot, source)), before);
  assert.equal(result.sourceWrite, false); assert.equal(result.semanticRoundsConsumed, 0); assert.equal(result.historyUpdated, false);
  record('deterministic-authorized', { resolution: result.resolution, changedFields: 1, sourceUnchanged: true, resourcesPreserved: true, unbrandedResult: true });
}));

test('secondary entity authorization cannot grant its parent, sibling, photo or inventory', () => fixture(ctx => {
  const h = handoff(ctx), s = snapshot(ctx), secondary = at(s, ['secciones', 0, 'lugares', 0, 'lugares', 0, 'descripcion']);
  const item = h.items.find(i => i.target?.targetId === secondary.targetId), grant = authorize(s, secondary, 'Conserva una escalera.');
  assert.equal(fix(h, grant, item).resolution, 'DETERMINISTIC_PREWRITE_CHECK_PASSED');
  for (const steps of [route, ['secciones', 0, 'lugares', 1, 'descripcion'], ['secciones', 0, 'lugares', 0, 'foto']]) {
    const op = createCandidateOperation({ snapshot: s, operation: { type: 'UPDATE_VALUE', targetRef: at(s, steps), value: 'Unrelated' } });
    assert.throws(() => fix(h, { ...grant, operations: [{ ...grant.operations[0], operation: op }] }, item), e => e.code === 'SCOPE_MISMATCH');
  }
  assert.throws(() => createCandidateOperation({ snapshot: s, operation: { type: 'UPDATE_VALUE', targetRef: at(s, ['inventory']), value: 'Unrelated' } }),
    e => e.code === 'OPERATION_UNSUPPORTED');
}));

test('missing, serialized or stale independent authorization cannot be replaced by a finding', () => fixture(ctx => {
  const h = handoff(ctx), s = snapshot(ctx), item = h.items.find(i => i.target?.targetId === at(s, route).targetId), grant = authorize(s, item.target, 'La fachada da a la plaza.');
  for (const manifest of [null, clone(grant.manifest)]) assert.equal(fix(h, { ...grant, manifest }, item).prepared.status, 'BLOCKED');
  ctx.data.descripcion += ' Unrelated edit.'; ctx.save(); const current = handoff(ctx), si = current.items.find(i => i.origins.some(o => o.location.endsWith('lugares[0].descripcion')));
  const operation = createCandidateOperation({ snapshot: snapshot(ctx), operation: { type: 'UPDATE_VALUE', targetRef: si.target, value: 'La fachada da a la plaza.' } });
  const stale = fix(current, { ...grant, operations: [{ ...grant.operations[0], operation }] }, si);
  assert.equal(stale.prepared.status, 'BLOCKED'); assert.equal(stale.resolution, 'NOT_DEMONSTRATED');
}));

test('source/rule drift blocks stale handoffs; plain JSON cannot mint a host handoff', () => fixture(ctx => {
  const h = handoff(ctx), s = snapshot(ctx), item = h.items.find(i => i.target?.targetId === at(s, route).targetId), grant = authorize(s, item.target, 'La fachada da a la plaza.');
  assert.throws(() => fix(clone(h), grant, item), e => e.code === 'INPUT_INVALID');
  ctx.data.descripcion += ' Changed.'; ctx.save(); assert.throws(() => fix(h, grant, item), e => e.code === 'HANDOFF_STALE');
  const current = handoff(ctx), ci = current.items.find(i => i.origins.some(o => o.location.endsWith('lugares[0].descripcion'))), cg = authorize(snapshot(ctx), ci.target, 'La fachada da a la plaza.');
  const section = mod('semantic-review').readActiveEditorialRule(ctx.repoRoot, 'EDIT-014').sections[0];
  const file = path.join(ctx.repoRoot, section.file), content = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  writeFileSync(file, content.replace(section.content, section.content + '\nMaterial ACTIVE synthetic change.\n'));
  assert.throws(() => fix(current, cg, ci), e => e.code === 'HANDOFF_STALE');
}));

test('ambiguous entity identity blocks deterministic handoffs without selecting a historical twin by index', () => fixture(ctx => {
  ctx.data.secciones[0].lugares.push(clone(ctx.data.secciones[0].lugares[0])); ctx.save();
  const h = handoff(ctx), ambiguous = h.items.filter(i => i.origins.some(o => o.location.includes('lugares[0]') || o.location.includes('lugares[2]')));
  assert.ok(ambiguous.length); assert.ok(ambiguous.every(i => !i.editable && i.origins.every(o => o.reasons.includes('IDENTITY_AMBIGUOUS'))));
}));

test('candidate rejected by existing normative QA preserves original and does not request a semantic round', () => fixture(ctx => {
  const h = handoff(ctx), s = snapshot(ctx), item = h.items.find(i => i.target?.targetId === at(s, route).targetId);
  const result = fix(h, authorize(s, item.target, 'Según nuestra investigación, cambia el texto.'), item);
  assert.equal(result.prepared.status, 'BLOCKED'); assert.ok(result.prepared.diagnostics.some(d => d.code === 'ACTIVE_CONFLICT'));
  assert.equal(result.prewriteQa, null); assert.equal(result.semanticRoundsConsumed, 0); assert.equal(result.historyUpdated, false);
  record('qa-rejected', { code: 'ACTIVE_CONFLICT', candidateNotApplied: true });
}));

test('contextual temporal warnings and protected image repairs are not automatic text corrections', () => fixture(ctx => {
  ctx.data.secciones[0].lugares[0].descripcion = 'Horarios de 2024: visita por la mañana.';
  ctx.data.secciones[0].lugares[0].foto = 'cld:'; ctx.save();
  const h = handoff(ctx), temporal = h.items.find(i => i.origins.some(o => o.category === 'temporal-context'));
  assert.ok(temporal); assert.equal(temporal.editable, false); assert.equal(temporal.origins[0].route, 'CONTEXT');
  assert.equal(h.items.find(i => i.origins.some(o => o.category === 'technical-image')).editable, false);
}));

test('coincident deterministic/semantic origins group into one field proposal without granting authority', () => fixture(ctx => {
  const h = handoff(ctx), det = h.items.find(i => i.editable).origins[0];
  const sem = { ...clone(det), id: 'synthetic-semantic-origin', source: 'semantic', criterion: 'repetition', ruleId: 'EDIT-009',
    humanSeverity: 'WARNING', humanReason: 'Synthetic unit calibration' };
  const groups = api.groupAuditOrigins([det, sem, det]); assert.equal(groups.length, 1); assert.equal(groups[0].length, 2);
  assert.deepEqual(groups[0].map(o => o.source), ['deterministic', 'semantic']); assert.equal(groups[0][1].humanSeverity, 'WARNING');
  // This grouping fixture tests deduplication only, not a received semantic review.
  assert.throws(() => api.prepareAuditFix({ handoff: groups, manifest: null, requestDigest: '', operations: [], bindings: [] }), e => e.code === 'INPUT_INVALID');
}));

test('classification separates editorial issues, factual doubts, insufficient context and preferences', () => {
  for (const [category, route] of [['editorial-issue', 'EDITORIAL'], ['factual-doubt', 'FACTUAL'], ['insufficient-information', 'CONTEXT'], ['style-preference', 'STYLE']])
    assert.equal(api.classifyAuditConcern(category, false, false), route);
  assert.equal(api.classifyAuditConcern('editorial-issue', true, false), 'FACTUAL');
  assert.equal(api.classifyAuditConcern('editorial-issue', false, true), 'CONTEXT');
});

test('validated semantic fixture: candidate requires focused followup; original, calibration and counters unchanged', () => {
  const base = path.join(archive, '2026-12-07-177B/fixture-operativa'), receipt = JSON.parse(readFileSync(path.join(base, 'receipt.json')));
  const store = openSemanticReviewStore({ repoRoot: receipt.repoRoot, directory: receipt.directory, anchor: receipt.anchor });
  const anchor = semanticStoreAnchor(store), used = inspectSemanticBatch({ store, batch: receipt.batch }).roundsUsed;
  const input = { repoRoot: receipt.repoRoot, guidePath: 'fixture/path', deterministic: false,
    semantic: { store, selection: receipt.selections[0], asOf: '2026-12-07' } };
  const h = api.prepareAuditHandoff(input), item = h.items.find(i => i.editable); assert.ok(item);
  assert.equal(item.origins[0].originalSeverity, 'ERROR'); assert.equal(item.origins[0].humanSeverity, 'WARNING');
  const s = snapshot({ repoRoot: receipt.repoRoot }), before = readFileSync(path.join(receipt.repoRoot, source));
  const grant = authorize(s, item.target, 'La fachada se abre a la plaza.'), result = fix(h, grant, item);
  assert.equal(result.resolution, 'SEMANTIC_REVIEW_PENDING'); assert.equal(result.semanticFollowup.length, 1);
  assert.equal(result.semanticFollowup[0].status, 'FOCUSED_REVIEW_REQUIRED_NOT_EXECUTED'); assert.equal(result.semanticRoundsConsumed, 0);
  assert.equal(isHostPreparedFixResult(result.prepared), false); assert.deepEqual(readFileSync(path.join(receipt.repoRoot, source)), before);
  assert.deepEqual(semanticStoreAnchor(store), anchor); assert.equal(inspectSemanticBatch({ store, batch: receipt.batch }).roundsUsed, used);
  if (process.env.AUDIT_HANDOFF_EXCHANGE_OUT) {
    const target = path.resolve(process.env.AUDIT_HANDOFF_EXCHANGE_OUT), relative = path.relative(root, target);
    assert.ok(relative.startsWith('..' + path.sep) || path.isAbsolute(relative)); assert.equal(existsSync(target), false); mkdirSync(target);
    for (const [file, value] of Object.entries({ handoff: h, independentGrant: grant, offlineResult: result,
      integrity: { syntheticOnly: true, sourceBeforeSha256: hash(before), sourceAfterSha256: hash(readFileSync(path.join(receipt.repoRoot, source))),
        anchorBefore: anchor, anchorAfter: semanticStoreAnchor(store), roundsBefore: used, roundsAfter: inspectSemanticBatch({ store, batch: receipt.batch }).roundsUsed } }))
      writeFileSync(path.join(target, file + '.json'), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
  }
  const unresolved = api.prepareAuditHandoff(input); assert.equal(unresolved.items[0].origins[0].findingId, item.origins[0].findingId);
  for (const mode of ['instructions', 'dependency', 'factual']) {
    const selection = clone(receipt.selections[0]);
    if (mode === 'instructions') selection.extraInstructions = 'Material changed instructions, no new evaluation.';
    else selection.policies = [{ targetId: item.target.targetId, criterion: item.origins[0].criterion,
      sharedFiles: mode === 'dependency' ? [catalog] : [], conditions: '', factual: mode === 'factual' ? 'needs-contrast' : 'not-assessed', validUntil: null }];
    const blocked = api.prepareAuditHandoff({ ...input, semantic: { store, selection, asOf: '2026-12-07' } });
    assert.ok(blocked.items.every(i => !i.editable));
    assert.equal(blocked.items[0].origins[0].route, mode === 'factual' ? 'FACTUAL' : 'BLOCKED');
  }
  record('semantic-current-fixture', { resolution: result.resolution, pendingFindings: 1, roundsBefore: used,
    roundsAfter: inspectSemanticBatch({ store, batch: receipt.batch }).roundsUsed, anchorUnchanged: true, syntheticFixtureFrom177B: true });
});

test('real pilot stays invalidated: no corrective handoff from six historical reviews', () => {
  const base = path.join(archive, '2026-12-07-177A'), directory = path.join(base, 'registro-piloto');
  const anchor = JSON.parse(readFileSync(path.join(base, 'ANCLA-REGISTRO-PILOTO.json'))), store = openSemanticReviewStore({ repoRoot: root, directory, anchor });
  const events = readSemanticJournal(store), reviews = events.filter(e => e.type === 'review'); let findings = 0, pairs = 0;
  for (const event of reviews) {
    const request = JSON.parse(readFileSync(path.join(directory, 'blobs', event.data.requestBlob + '.bin')));
    const h = api.prepareAuditHandoff({ repoRoot: root, guidePath: request.guidePath, deterministic: false,
      semantic: { store, selection: { request, extraInstructions: '', policies: [] }, asOf: '2026-12-08' } });
    assert.ok(h.items.every(i => !i.editable)); assert.ok(h.items.flatMap(i => i.origins).every(o => o.reasons.includes('INSTRUCTIONS_CHANGED')));
    findings += h.items.flatMap(i => i.origins).length; pairs += h.semanticCoverage.length;
  }
  assert.equal(findings, 18); assert.equal(pairs, 24); assert.deepEqual(semanticStoreAnchor(store), anchor);
  record('real-pilot-invalidated', { reviews: reviews.length, pairs, findings, editable: 0, anchorUnchanged: true });
});

test('untrusted proxies/accessors cannot supply executable instructions to the adapter', () => {
  let touched = false; const proxy = new Proxy({}, { ownKeys() { touched = true; return []; } });
  assert.throws(() => api.prepareAuditHandoff(proxy)); assert.equal(touched, false);
  assert.throws(() => api.prepareAuditHandoff({ get repoRoot() { touched = true; return root; }, guidePath: 'x', deterministic: true, semantic: null }));
  assert.equal(touched, false);
});
