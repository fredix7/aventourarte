import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative } from 'node:path';
import { after, before } from 'node:test';
import { chromium } from 'playwright-core';

const base = '/aventourarte/';
export const guide = 'guia/europa/espana/andalucia/cadiz/san-fernando/';
export const missing = 'guia/europa/espana/andalucia/cadiz/destino-que-no-existe/';
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.ico': 'image/x-icon'
};

// Reproduce la base, los directorios y el 404 de Pages. Una URL nunca se usa como ruta de disco.
async function serve(directory) {
  const files = new Map();
  for (const entry of await readdir(directory, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    files.set(base + relative(directory, file).replaceAll('\\', '/'), await readFile(file));
  }
  assert.ok(files.has(base + '404.html'), 'No se encontró el 404 del build');
  const server = createServer((req, res) => {
    let path = req.url.split('?')[0];
    if (files.has(path + '/index.html')) {
      res.writeHead(301, { location: path + '/' }).end();
      return;
    }
    if (path.endsWith('/')) path += 'index.html';
    if (!files.has(path)) {
      res.statusCode = 404;
      path = base + '404.html';
    }
    res.setHeader('content-type', mime[extname(path)] ?? 'application/octet-stream');
    res.end(files.get(path));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

let server, browser;
export let home;
before(async () => {
  server = await serve(process.env.AVA_PAGES_BROWSER ?? 'dist/aventourarte/browser');
  home = `http://127.0.0.1:${server.address().port}${base}`;
  browser = await chromium.launch(process.env.CHROME_BIN
    ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' });
});

after(async () => {
  server?.close();
  server?.closeAllConnections();
  await browser?.close();
});

export async function visit(t, { mobile = false, js = true, viewport, fixture } = {}) {
  const context = await browser.newContext({
    viewport: viewport ?? (mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 }),
    isMobile: mobile, hasTouch: mobile, javaScriptEnabled: js, locale: 'es-ES',
    reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  const errors = [];
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, [], 'Errores de JavaScript o de recursos locales');
  });
  await context.route('**/*', route => {
    const req = route.request();
    if (fixture && req.method() === 'GET' && req.resourceType() === 'image') {
      const body = fixture(new URL(req.url()));
      if (body) return route.fulfill({ contentType: 'image/svg+xml', body });
    }
    return req.url().startsWith(home) && req.method() === 'GET' ? route.continue() : route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', r => {
    if (r.status() >= 400 && r.request().resourceType() !== 'document') errors.push(r.url());
  });
  return page;
}
