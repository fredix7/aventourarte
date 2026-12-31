import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pageSeo, previews, publicBase } from '../out-tsc/pages/app/shared/guide-seo.js';
import { checkPages, readBuild } from './pages-output.mjs';

// El generador usa GUIDE_REGISTRY. Contrastamos su salida con el inventario SEO independiente.
const routes = Object.keys(previews);
const expected = { routes, publicBase, pageSeo };
const build = await readBuild(process.env.AVA_PAGES_BROWSER ?? 'dist/aventourarte/browser');

test('Pages publica el directorio, las guías, sus metadatos y los recursos locales', t => {
  const result = checkPages(build, expected);
  t.diagnostic(`${result.guides} guías y ${result.assets} recursos de assets/ referenciados`);
});

// Romper solo copias en memoria. Nunca alterar dist ni ejecutar los scripts publicados.
const guide = `guia/${routes[0]}/index.html`;
const cases = [
  ['guía ausente', files => files.delete(guide), /falta guia\//],
  ['portada en lugar de la guía', files => files.set(guide, files.get('index.html')), /título incorrecto/],
  ['ruta de entrada errónea', files => files.set('index.html',
    files.get('index.html').replace(`guia/${routes[0]}/`, 'guia/ausente/')), /enlace ausente/],
  ['metadato social perdido', files => files.set(guide,
    files.get(guide).replace('property="og:url"', 'property="og:otro"')), /metadato incorrecto: og:url/],
  ['guía marcada noindex', files => files.set(guide,
    files.get(guide).replace('</head>', '<meta name="robots" content="noindex"></head>')), /noindex/],
  ['recurso local ausente en Angular', files => files.set('prueba.js',
    'const foto = "assets/no-existe.png";'), /falta assets\/no-existe.png/],
  ['base incorrecta', files => files.set(guide,
    files.get(guide).replace('<base href="', '<base href="/otra/')), /base incorrecta/],
  ['recurso vacío', files => files.set('privacidad.html', ''), /falta privacidad.html o está vacío/],
  ['mayúsculas incorrectas', files => {
    files.set('assets/Foto.jpg', 10);
    files.set('prueba.js', 'const foto = "assets/foto.jpg";');
  }, /falta assets\/foto.jpg/],
  ['CSS fuera de la ruta del proyecto', files => files.set('prueba.css',
    'body { background: url(../no-existe.png); }'), /enlace fuera de/],
  ['script principal perdido', files => files.set(guide,
    files.get(guide).replace(/<script [^>]*src="main[^"]+\.js"[^>]*><\/script>/, '')), /falta el script principal/],
  ['guía residual', files => files.set('guia/obsoleta/index.html', files.get(guide)), /sin registrar/],
];

for (const [name, change, error] of cases) {
  test(`Pages bloquea: ${name}`, () => {
    const files = new Map(build);
    change(files);
    assert.throws(() => checkPages(files, expected), error);
  });
}
