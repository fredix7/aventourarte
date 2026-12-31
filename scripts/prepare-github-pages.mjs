import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import { pageSeo, previews, publicBase } from '../out-tsc/pages/app/shared/guide-seo.js';

const outputDirectory = path.resolve(process.env.AVA_PAGES_BROWSER ?? 'dist/aventourarte/browser');
const registryPath = path.resolve('src/app/components/guide-viewer/guide-viewer.component.ts');
const readSource = async file => ts.createSourceFile(file, await readFile(file, 'utf8'), ts.ScriptTarget.Latest);

// Leer solo las entradas activas y sus literales. No ejecutar el visor ni importar guías en preparación.
function objectDeclaration(source, name) {
  const declaration = source.statements.filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations])
    .find(d => ts.isIdentifier(d.name) && d.name.text === name);
  if (!declaration?.initializer || !ts.isObjectLiteralExpression(declaration.initializer)) {
    throw new Error(`No se pudo leer ${name} en ${source.fileName}`);
  }
  return declaration.initializer;
}

function literal(object, name) {
  const value = object.properties.find(p => ts.isPropertyAssignment(p) && p.name.text === name)?.initializer;
  if (!value || !ts.isStringLiteralLike(value) || !value.text.trim()) {
    throw new Error(`Se esperaba un texto para ${name}`);
  }
  return value.text;
}

async function publishedGuides() {
  const source = await readSource(registryPath);
  const imports = new Map();
  for (const statement of source.statements.filter(ts.isImportDeclaration)) {
    const bindings = statement.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const entry of bindings.elements) {
      imports.set(entry.name.text, {
        file: path.resolve(path.dirname(registryPath), statement.moduleSpecifier.text + '.ts'),
        symbol: (entry.propertyName ?? entry.name).text
      });
    }
  }

  const guides = new Map();
  for (const entry of objectDeclaration(source, 'GUIDE_REGISTRY').properties) {
    if (!ts.isPropertyAssignment(entry) || !ts.isStringLiteral(entry.name) || !ts.isIdentifier(entry.initializer)) {
      throw new Error('Entrada no válida en GUIDE_REGISTRY');
    }
    const route = entry.name.text;
    if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(route) || guides.has(route)) {
      throw new Error(`Ruta no segura o duplicada: ${route}`);
    }
    const { file, symbol } = imports.get(entry.initializer.text);
    const guideSource = await readSource(file);
    const guide = objectDeclaration(guideSource, symbol);
    if (literal(guide, 'path') !== route) throw new Error(`Ruta incoherente: ${route}`);
    const seo = pageSeo(route);
    const photo = previews[route].photo;
    if (!guideSource.text.includes(`'${photo}'`) && !guideSource.text.includes(`"${photo}"`)) {
      throw new Error(`La foto social no figura en la guía: ${route}`);
    }
    guides.set(route, { name: literal(guide, 'nombre'), intro: literal(guide, 'descripcion'), seo });
  }
  if (!guides.size) throw new Error('GUIDE_REGISTRY vacío');
  return guides;
}

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

const indexPath = path.join(outputDirectory, 'index.html');
const template = await readFile(indexPath, 'utf8');
if (!template.includes('<app-root></app-root>') || !template.includes('<title>AvenTourArte</title>') ||
    !template.includes(`<base href="${new URL(publicBase).pathname}">`) || !template.includes('lang="es-ES"')) {
  throw new Error('Plantilla inesperada. Genera primero el build de GitHub Pages.');
}

function render({ title, tags }, content) {
  const head = [`<title>${escapeHtml(title)}</title>`];
  for (const [key, value] of Object.entries(tags)) {
    const attr = key.startsWith('og:') ? 'property' : 'name';
    head.push(`<meta data-ava-seo ${attr}="${key}" content="${escapeHtml(value)}">`);
  }
  // Angular reemplaza el contenido inicial al arrancar. Sin JS queda una página navegable.
  return template
    .replace('<title>AvenTourArte</title>', () => head.join('\n  '))
    .replace('<app-root></app-root>', () => `<app-root><main class="guide-summary">${content}</main></app-root>`);
}

const guides = await publishedGuides();
const home = pageSeo(null);
const homeLink = '<a href="./">Todas las guías de AvenTourArte</a>';
const links = [];
for (const [route, { name, intro, seo }] of guides) {
  const directory = path.join(outputDirectory, 'guia', route);
  const paragraphs = intro.split(/\n\s*\n/).map(p => `<p>${escapeHtml(p)}</p>`).join('\n');
  const content = `<h1>${escapeHtml(name)}</h1>${paragraphs}${homeLink}`;
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, 'index.html'), render(seo, content));
  links.push(`<li><a href="guia/${route}/">${escapeHtml(name)}</a></li>`);
}
const directory = `<h1>${escapeHtml(home.title)}</h1><p>${escapeHtml(home.tags.description)}</p><ul>${links.join('\n')}</ul>`;
await writeFile(indexPath, render(home, directory));
await writeFile(path.join(outputDirectory, '404.html'),
  render(pageSeo(null, 'missing'), `<h1>Página no encontrada</h1>${homeLink}`));
await writeFile(path.join(outputDirectory, '.nojekyll'), '');
console.log(`Preparadas ${guides.size} guías, portada y página 404 para GitHub Pages.`);
