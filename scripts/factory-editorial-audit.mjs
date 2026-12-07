// Read-only local report. Compile the existing Factory modules first (FACTORY_FIX_OUT_DIR).
// No guide imports, models, executor, network, writes or automatic corrections.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const angular = await import(pathToFileURL(require.resolve('@angular/compiler')).href);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const publicAttributes = new Set(['title', 'alt', 'placeholder', 'aria-label', 'aria-description', 'matTooltip',
  'innerHTML', 'innerText', 'textContent']);

export function extractTemplateText(text, file) {
  const parsed = angular.parseTemplate(text, file);
  if (parsed.errors?.length) throw new Error(`Template parse failed: ${file}`);
  const surfaces = [];
  const add = (value, offset) => {
    if (typeof value !== 'string' || !value.trim()) return;
    const line = text.slice(0, offset).split('\n').length;
    surfaces.push({ text: value, location: `${file}:${line}@${offset}` });
  };
  const expressions = (node, offset) => {
    if (!node || typeof node !== 'object') return;
    if (node instanceof angular.LiteralPrimitive) { add(node.value, offset); return; }
    for (const [key, value] of Object.entries(node)) {
      if (['sourceSpan', 'nameSpan', 'span', 'source', 'location'].includes(key)) continue;
      if (Array.isArray(value)) value.forEach(child => expressions(child, offset));
      else if (value && typeof value === 'object') expressions(value, offset);
    }
  };
  const visit = node => {
    if (!node || typeof node !== 'object') return;
    const offset = node.sourceSpan?.start?.offset ?? 0;
    if (node instanceof angular.TmplAstText) { add(node.value, offset); return; }
    if (node instanceof angular.TmplAstTextAttribute) {
      if (publicAttributes.has(node.name)) add(node.value, offset);
      return;
    }
    if (node instanceof angular.TmplAstBoundText) { expressions(node.value, offset); return; }
    if (node instanceof angular.TmplAstBoundAttribute) {
      if (publicAttributes.has(node.name)) expressions(node.value, offset);
      return;
    }
    if (node instanceof angular.TmplAstBoundEvent) return;
    for (const [key, value] of Object.entries(node)) {
      if (/span|source|value|expression|handler/i.test(key)) continue;
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === 'object') visit(value);
    }
  };
  parsed.nodes.forEach(visit);
  return surfaces;
}

function typeScriptSource(text, file) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.ES2022, true);
  if (source.parseDiagnostics.length) throw new Error(`TypeScript parse failed: ${file}`);
  return source;
}

function inlineTemplateNodes(source) {
  const nodes = [];
  const visit = node => {
    if (ts.isDecorator(node) && ts.isCallExpression(node.expression)
      && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === 'Component') {
      const metadata = node.expression.arguments[0];
      if (metadata && ts.isObjectLiteralExpression(metadata)) {
        for (const property of metadata.properties) {
          if (ts.isPropertyAssignment(property) && property.name.getText(source) === 'template'
            && (ts.isStringLiteral(property.initializer) || ts.isNoSubstitutionTemplateLiteral(property.initializer))) {
            nodes.push(property.initializer);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return nodes;
}

export function extractInlineTemplateText(text, file) {
  const source = typeScriptSource(text, file);
  // Offsets after #inline identify decoded template text, not original TS source columns.
  return inlineTemplateNodes(source).flatMap(node =>
    extractTemplateText(node.text, `${file}#inline@${node.getStart(source)}`));
}

export function extractTypeScriptText(text, file) {
  const source = typeScriptSource(text, file);
  const inline = new Set(inlineTemplateNodes(source));
  const surfaces = [];
  const visit = node => {
    // A literal in TS may be internal; this inventory never certifies it as rendered.
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && !inline.has(node)
      && !ts.isImportDeclaration(node.parent) && !ts.isExportDeclaration(node.parent)
      && !(ts.isPropertyAssignment(node.parent) && node.parent.name === node)) {
      const start = node.getStart(source);
      surfaces.push({ text: node.text, location: `${file}:${source.getLineAndCharacterOfPosition(start).line + 1}@${start}` });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return surfaces;
}

export function publishedPaths(text) {
  const source = ts.createSourceFile('guide-viewer.component.ts', text, ts.ScriptTarget.ES2022, true);
  const declaration = source.statements.filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations])
    .find(node => ts.isIdentifier(node.name) && node.name.text === 'GUIDE_REGISTRY');
  if (!declaration?.initializer || !ts.isObjectLiteralExpression(declaration.initializer)) {
    throw new Error('Unsupported public registry');
  }
  return declaration.initializer.properties.map(property => {
    if (!ts.isPropertyAssignment(property) || !ts.isStringLiteral(property.name)) throw new Error('Unsupported registry entry');
    return property.name.text;
  });
}

export function buildEditorialReport(repoRoot, compiledRoot) {
  const { listFactoryGuideSourceIdentities } = require(path.join(compiledRoot, 'scripts/factory-fix/source-identity.js'));
  const { buildGuideSnapshot } = require(path.join(compiledRoot, 'scripts/factory-fix/snapshot.js'));
  const { runFactoryQa } = require(path.join(compiledRoot, 'src/app/shared/guide-factory-runner.js'));
  const { collectPublishedGuideText, validatePublishedTextSurfaces, validatePublishedTemporalReferences,
    validatePublishedLanguageCandidates } =
    require(path.join(compiledRoot, 'src/app/shared/guide-factory-rules.js'));
  const context = { scope: 'guide' };
  const inputHashes = [];
  const read = relative => {
    const bytes = readFileSync(path.join(repoRoot, relative));
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    inputHashes.push({ path: relative, sha256: sha256(bytes), normalizedLfSha256: sha256(text.replace(/\r\n?/g, '\n')) });
    return text;
  };
  const registry = new Set(publishedPaths(read('src/app/components/guide-viewer/guide-viewer.component.ts')));
  read('scripts/factory-editorial-audit.mjs');
  for (const file of execFileSync('git', ['ls-files', '-z', 'docs/aventourarte/rules',
    'docs/aventourarte/decisions/decision-log.md', 'docs/aventourarte/examples/README.md',
    'docs/aventourarte/qa/checklist.md', 'src/app/shared/guide-factory-catalog.ts',
    'src/app/shared/guide-factory-rules.ts', 'src/app/shared/guide-factory-runner.ts'],
  { cwd: repoRoot }).toString().split('\0').filter(Boolean)) read(file);
  const plain = node => node.nodeKind === 'object'
    ? Object.fromEntries(node.properties.map(property => [property.name, plain(property.node)]))
    : node.nodeKind === 'array' ? node.elements.map(plain) : node.value;
  const guides = listFactoryGuideSourceIdentities({ repoRoot }).map(sourceIdentity => {
    const snapshot = buildGuideSnapshot({ repoRoot, sourceIdentity });
    const guide = plain(snapshot.root), surfaces = collectPublishedGuideText(guide, context);
    const mapped = new Set(surfaces.map(surface => surface.location));
    const technical = new Set(['path', 'id', 'foto', 'fotos', 'flag', 'flag2', 'background',
      'tiposPlan', 'maps', 'mapaUrl', 'web', 'reserva', 'tipoReserva', 'perfilAlimentario',
      'perfilAlergenos', 'alergenos', 'posiblesAlergenos', 'bgPos', 'bgPosMobile', 'bgSize',
      'bgSizeMobile', 'flagSize', 'flagSizeMobile']);
    const unmapped = snapshot.nodes.filter(node => node.nodeKind === 'string'
      && !node.location.some(step => 'property' in step && technical.has(step.property)))
      .map(node => node.location.map((step, index) => 'element' in step ? `[${step.element}]`
        : `${index ? '.' : ''}${step.property}`).join(''))
      .filter(location => !mapped.has(location));
    read(sourceIdentity.sourcePath);
    return { path: sourceIdentity.guidePath, published: registry.has(sourceIdentity.guidePath),
      sourceHash: snapshot.sourceHash, snapshotId: snapshot.snapshotId,
      publicTextOccurrences: surfaces.length,
      unmappedStringLocations: unmapped,
      result: runFactoryQa(guide, context, sourceIdentity.ruleSet) };
  });
  if (registry.size !== guides.filter(guide => guide.published).length) throw new Error('Uncatalogued public guide');
  const files = execFileSync('git', ['ls-files', '-z', 'src/app'], { cwd: repoRoot }).toString().split('\0')
    .filter(file => file && !/\.spec\.ts$|\/guides\/|\/guide-factory-|\/guide-editorial-audit/.test(file));
  const templates = [], candidates = [];
  for (const file of files) {
    if (file.endsWith('.html')) templates.push(...extractTemplateText(read(file), file));
    else if (file.endsWith('.ts')) {
      const text = read(file);
      templates.push(...extractInlineTemplateText(text, file));
      candidates.push(...extractTypeScriptText(text, file));
    }
  }
  // Normative rules stay in guide-factory-rules.ts. No second editorial engine here.
  const inspect = surfaces => [...validatePublishedTextSurfaces(surfaces),
    ...validatePublishedTemporalReferences(surfaces), ...validatePublishedLanguageCandidates(surfaces)];
  const templateIssues = inspect(templates);
  const candidateIssues = inspect(candidates)
    .map(issue => ({ ...issue, severity: 'WARNING', detail: `Literal TS candidato; confirmar salida pública. ${issue.detail}` }));
  return { coverage: 'deterministic-subset-only', guides, components: {
    templateOccurrences: templates.length, typeScriptLiteralCandidates: candidates.length,
    issues: templateIssues, candidates: candidateIssues,
    limitations: ['TS literals are candidates, not proven rendered outputs.',
      'Dynamic composition, runtime branches, CSS content and semantic/factual correctness require separate review.']
  }, inputHashes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.FACTORY_FIX_OUT_DIR) throw new Error('FACTORY_FIX_OUT_DIR is required');
  process.stdout.write(JSON.stringify(buildEditorialReport(process.cwd(), path.resolve(process.env.FACTORY_FIX_OUT_DIR))) + '\n');
}
