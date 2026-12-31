import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { parse } from 'parse5';

// Las claves conservan las mayúsculas incluso en Windows. Pages distingue logo.png de Logo.png.
export async function readBuild(directory) {
  const files = new Map();
  for (const entry of await readdir(directory, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    const key = relative(directory, file).replaceAll('\\', '/');
    files.set(key, /\.(html|js|css)$/.test(key) ? await readFile(file, 'utf8') : (await stat(file)).size);
  }
  return files;
}

function elements(node) {
  return [node, ...(node.childNodes ?? []).flatMap(elements)];
}

const attr = (node, name) => node.attrs.find(a => a.name === name)?.value;
const content = node => node.childNodes.map(n => n.value ?? '').join('').trim();

export function checkPages(files, { routes, publicBase, pageSeo }) {
  const base = new URL(publicBase);
  const errors = new Set();
  const guides = new Set(routes.map(route => `guia/${route}/index.html`));
  const assets = new Set();
  const labels = new Map();

  function requireFile(key, from) {
    if (!files.get(key)) errors.add(`${from}: falta ${key} o está vacío`);
  }

  function checkLink(ref, from, relativeTo = base) {
    if (!ref || ref.startsWith('#')) return;
    let url, key;
    try {
      url = new URL(ref, relativeTo);
      if (url.origin !== base.origin) return;
      key = decodeURIComponent(url.pathname.slice(base.pathname.length));
    } catch {
      errors.add(`${from}: URL inválida: ${ref}`);
      return;
    }
    if (!url.pathname.startsWith(base.pathname)) {
      errors.add(`${from}: enlace fuera de ${base.pathname}: ${ref}`);
      return;
    }
    const file = url.pathname.endsWith('/') ? key + 'index.html' : key;
    requireFile(file, from);
    if (file.startsWith('assets/')) assets.add(file);
    return file;
  }

  if (!guides.size) errors.add('El catálogo de guías está vacío');
  if (!files.has('.nojekyll')) errors.add('Falta .nojekyll');
  requireFile('privacidad.html', 'Pages');
  for (const [file, value] of files) {
    if (file.startsWith('guia/') && file.endsWith('/index.html') && !guides.has(file)) {
      errors.add(`Guía sin registrar en el catálogo SEO: ${file}`);
    }
    // Solo literales publicados. No se ejecutan bundles ni se consultan recursos remotos.
    if (file.endsWith('.js')) {
      for (const [, ref] of value.matchAll(/["'`]((?:\.?\/)?assets\/[^"'`\s]+)["'`]/g)) checkLink(ref, file);
    }
    if (file.endsWith('.css')) {
      for (const [, ref] of value.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) {
        checkLink(ref, file, new URL(file, base));
      }
    }
  }

  for (const route of [null, ...routes]) {
    const file = route ? `guia/${route}/index.html` : 'index.html';
    requireFile(file, 'Pages');
    if (!files.get(file)) continue;
    const nodes = elements(parse(files.get(file)));
    const tags = name => nodes.filter(n => n.tagName === name);
    const fail = reason => errors.add(`${file}: ${reason}`);
    const seo = pageSeo(route);
    const expectedUrl = new URL(route ? `guia/${route}/` : './', base).href;
    if (tags('base').length !== 1 || attr(tags('base')[0], 'href') !== base.pathname) fail('base incorrecta');
    if (tags('title').length !== 1 || content(tags('title')[0]) !== seo.title) fail('título incorrecto');
    if (tags('h1').length !== 1 || !content(tags('h1')[0])) fail('falta un encabezado principal único');
    const meta = tags('meta');
    for (const [key, value] of Object.entries({ ...seo.tags, 'og:url': expectedUrl })) {
      const field = key.startsWith('og:') ? 'property' : 'name';
      const matches = meta.filter(n => attr(n, field) === key);
      if (!value || matches.length !== 1 || attr(matches[0], 'content') !== value) fail(`metadato incorrecto: ${key}`);
    }
    if (meta.some(n => attr(n, 'name')?.toLowerCase() === 'robots' &&
        /\b(noindex|none)\b/i.test(attr(n, 'content')))) fail('noindex en página pública');

    const links = tags('a').map(n => {
      const key = checkLink(attr(n, 'href'), file);
      if (!route && guides.has(key)) labels.set(key, content(n));
      return key;
    });
    if (route) {
      if (tags('h1').length && labels.get(file) !== content(tags('h1')[0])) fail('el destino no coincide con la portada');
      if (!links.includes('index.html')) fail('falta el enlace a la portada');
    } else {
      for (const guide of guides) {
        if (links.filter(key => key === guide).length !== 1) fail(`enlace ausente o duplicado: ${guide}`);
      }
    }
    const scripts = tags('script').map(n => checkLink(attr(n, 'src'), file));
    if (!scripts.some(key => /^main(?:-[\w-]+)?\.js$/.test(key))) fail('falta el script principal');
    let localStyles = false;
    for (const node of tags('link')) {
      const key = checkLink(attr(node, 'href'), file);
      if (attr(node, 'rel') === 'stylesheet' && key?.endsWith('.css')) localStyles = true;
    }
    if (!localStyles) fail('falta la hoja de estilos local');
    for (const node of tags('img')) checkLink(attr(node, 'src'), file);
  }
  if (errors.size) throw new Error([...errors].join('\n'));
  return { guides: guides.size, assets: assets.size };
}
