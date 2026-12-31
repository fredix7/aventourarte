import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Pages conserva el 404 propio durante la publicación', async () => {
  // La copia de index.html ocurre después del build y no se ve al probar Angular.
  const { publisherArgs } = await import('./pages-pipeline.mjs');
  assert.ok(publisherArgs('dist/aventourarte/browser', false).includes('--no-notfound'),
    'deploy:pages necesita --no-notfound para no sobrescribir 404.html con la portada');
});

test('El 404 estático identifica el error y ofrece volver a la portada sin JavaScript', async () => {
  const output = process.env.AVA_PAGES_BROWSER ?? 'dist/aventourarte/browser';
  const home = await readFile(`${output}/index.html`, 'utf8');
  const missing = await readFile(`${output}/404.html`, 'utf8');
  assert.ok(missing !== home, '404.html es una copia de index.html');
  assert.ok(missing.includes('<title>Página no encontrada | AvenTourArte</title>'), 'Título 404 incorrecto');
  assert.ok(missing.includes('name="robots" content="noindex"'), 'Falta noindex en el 404');
  assert.ok(missing.includes('<h1>Página no encontrada</h1>'), 'Falta el mensaje de error');
  assert.ok(missing.includes('<base href="/aventourarte/">') && missing.includes('<a href="./">'),
    'El enlace de vuelta debe llevar a la portada desde una URL profunda');
});
