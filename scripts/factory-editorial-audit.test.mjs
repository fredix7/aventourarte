import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { extractTemplateText, extractInlineTemplateText, extractTypeScriptText, publishedPaths,
  buildEditorialReport } from './factory-editorial-audit.mjs';

const require = createRequire(import.meta.url);
const out = process.env.FACTORY_FIX_OUT_DIR;
if (!out) throw new Error('FACTORY_FIX_OUT_DIR is required');
const { validatePublishedTextSurfaces, validatePublishedTemporalReferences } =
  require(path.resolve(out, 'src/app/shared/guide-factory-rules.js'));
const hash = text => createHash('sha256').update(text).digest('hex');

test('extracts public template text, accessible attributes and bound literal branches without comments or technical attributes', () => {
  const surfaces = extractTemplateText(`<!-- pendiente de verificar -->
    <button id="pendiente de verificar" aria-label="Fuentes revisadas para esta guía"
      [title]="ready ? 'Fecha de verificación de esta guía' : 'Entrada'">
      {{ ready ? 'No se ha revisado todavía el perfil alimentario de esta ficha' : 'Plato' }}
    </button>`, 'test.html');
  const issues = validatePublishedTextSurfaces(surfaces);
  assert.equal(issues.length, 3);
  assert.ok(issues.every(issue => issue.location.startsWith('test.html:')));
  assert.equal(surfaces.some(surface => surface.text === 'pendiente de verificar'), false);
});

test('retains multiline location and ignores event-handler strings', () => {
  const surfaces = extractTemplateText(`<div>
    <span (click)="select('fuentes revisadas para esta guía')">Fuentes revisadas para esta guía</span>
  </div>`, 'test.html');
  assert.equal(validatePublishedTextSurfaces(surfaces).length, 1);
  assert.match(validatePublishedTextSurfaces(surfaces)[0].location, /^test.html:2@/);
});

test('TS literals are an inventory, not evaluated code; comments and imports are excluded', () => {
  const surfaces = extractTypeScriptText(`import x from 'pendiente de verificar';
    // pendiente de verificar
    export const labels = { 'pendiente de verificar': 'Entrada' };
    export function label() { throw new Error('Fuentes revisadas para esta guía'); }`, 'test.ts');
  assert.equal(validatePublishedTextSurfaces(surfaces).length, 1);
});

test('registry parsing uses active AST entries, never commented Rio', () => {
  assert.deepEqual(publishedPaths(`export const GUIDE_REGISTRY = {
    'malta': MALTA,
    // 'rio': RIO
  };`), ['malta']);
  assert.throws(() => publishedPaths('export const GUIDE_REGISTRY = load();'));
});

test('inline Angular templates use the same public detector once, with decoded-template provenance', () => {
  const text = "@Component({template: `<p title='Fuentes revisadas para esta guía'>Entrada</p>`}) class View {}";
  const surfaces = extractInlineTemplateText(text, 'test.ts');
  const issues = validatePublishedTextSurfaces(surfaces);
  assert.equal(issues.length, 1);
  assert.match(issues[0].location, /^test.ts#inline@/);
  assert.equal(validatePublishedTextSurfaces(extractTypeScriptText(text, 'test.ts')).length, 0);
});

const examples = readFileSync('docs/aventourarte/examples/README.md', 'utf8');
const extracts = [...examples.matchAll(/SHA-256 extracto: `([a-f0-9]{64})`\.[\s\S]*?```text\r?\n([\s\S]*?)\r?\n```/g)];
test('the six approved portable examples plus temporal context retain their exact extract hashes', () => {
  assert.equal(extracts.length, 7);
  for (const [, expected, text] of extracts) assert.equal(hash(text.replace(/\r\n/g, '\n')), expected);
});

test('EX-002 Malta historical years survive; Malmö dated cancellation remains only a candidate', () => {
  const malta = extracts[0][2].split(/\r?\n/).slice(2).join('\n');
  const malmo = extracts[1][2].split(/\r?\n/);
  assert.deepEqual(validatePublishedTemporalReferences([{ text: malta, location: 'Malta' }]), []);
  assert.equal(validatePublishedTemporalReferences([{ text: malmo[0], location: 'Malmö' }])[0].severity, 'WARNING');
  assert.deepEqual(validatePublishedTemporalReferences([{ text: malmo.slice(1).join('\n'), location: 'Malmö' }]), []);
});

test('EX-002 Copenhagen and Rome contrasts require semantic/factual judgment, not regex rejection', () => {
  for (const index of [2, 3]) {
    const surfaces = [{ text: extracts[index][2], location: `EX-002-${index + 1}` }];
    assert.deepEqual(validatePublishedTextSurfaces(surfaces), []);
    assert.deepEqual(validatePublishedTemporalReferences(surfaces), []);
  }
});

test('EX-002 Bucharest price difference does not prove a commission; Cádiz requires cross-guide integrity', () => {
  for (const index of [4, 5]) {
    assert.deepEqual(validatePublishedTextSurfaces([{ text: extracts[index][2], location: `EX-002-${index + 1}` }]), []);
  }
});

test('static report covers 18 catalogued guides, 17 public, leaves Rio unpublished and never writes inputs', () => {
  const report = buildEditorialReport(process.cwd(), path.resolve(out));
  assert.equal(report.guides.length, 18);
  assert.equal(report.guides.filter(guide => guide.published).length, 17);
  assert.equal(report.guides.find(guide => guide.path.endsWith('rio-de-janeiro')).published, false);
  assert.ok(report.guides.every(guide => guide.sourceHash && guide.snapshotId && guide.publicTextOccurrences > 0));
  assert.deepEqual(report.guides.find(guide => guide.path.endsWith('/malta')).unmappedStringLocations,
    ['infoGeneral.conduccion']);
  assert.equal(report.guides.find(guide => guide.path.endsWith('rio-de-janeiro')).unmappedStringLocations.length, 2);
  for (const input of report.inputHashes) assert.equal(hash(readFileSync(input.path)), input.sha256);
  assert.ok(report.components.issues.some(issue => issue.location.includes('guide-viewer.component.html')
    && issue.category === 'internal-language'));
  assert.ok(report.components.candidates.every(issue => issue.severity === 'WARNING'));
});
