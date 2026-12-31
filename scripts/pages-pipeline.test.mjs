import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fingerprint, pagesMode, runPages } from './pages-pipeline.mjs';

// El doble solo registra invocaciones. Ni siquiera el caso positivo ejecuta Git o el publicador.
const output = 'dist/pages-prueba';
const browser = output + '/browser';
function simulate(mode, calls, failAt, digest = () => 'same') {
  return runPages({ mode, output, digest, run(label, args, env) {
    calls.push({ label, args, env });
    if (calls.length === failAt) throw new Error('fallo simulado');
  } });
}

test('CI y publicación manual usan la misma entrada de Pages', () => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  for (const task of ['build', 'verify', 'deploy', 'rehearse']) {
    assert.equal(scripts[task + ':pages'], 'node scripts/run-pages.mjs');
  }
  const workflow = readFileSync('.github/workflows/maintenance.yml', 'utf8');
  assert.match(workflow, /run: npm run verify:pages\s*$/m);
  assert.doesNotMatch(workflow, /npm run deploy:pages/);
});

test('la verificación acaba después de las pruebas, una compilación y los controles de Chrome', () => {
  const calls = [];
  simulate('verify', calls);
  assert.deepEqual(calls.map(c => c.args), [
    ['--test', 'scripts/pages-pipeline.test.mjs'],
    [process.env.npm_execpath, 'test', '--', '--watch=false', '--browsers=ChromeHeadless', '--no-progress'],
    [process.env.npm_execpath, 'run', 'test:reports'],
    [process.env.npm_execpath, 'run', 'build', '--', '--configuration', 'production',
      '--base-href', '/aventourarte/', '--output-path', output],
    ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.pages.json'],
    ['scripts/prepare-github-pages.mjs'],
    ['--test', 'scripts/check-pages-404.mjs', 'scripts/check-pages-output.mjs'],
    ['--test', 'scripts/smoke-pages.mjs'],
    ['--test', 'scripts/visual-pages.mjs']
  ]);
});

for (const mode of ['publish', 'rehearse']) {
  test(`${mode} usa la misma secuencia y entrega solo el directorio validado`, () => {
    const verify = [], calls = [];
    simulate('verify', verify);
    simulate(mode, calls);
    const publisher = calls.pop();
    assert.deepEqual(calls, verify);
    assert.deepEqual(calls[3].args.slice(-2), ['--output-path', output]);
    for (const call of calls.slice(-4)) assert.equal(call.env.AVA_PAGES_BROWSER, browser);
    assert.deepEqual(publisher.args, [
      'node_modules/angular-cli-ghpages/angular-cli-ghpages', '--dir=' + browser,
      '--no-notfound', ...(mode === 'rehearse' ? ['--dry-run'] : [])
    ]);
  });
}

const stages = [];
simulate('verify', stages);
for (const [i, stage] of stages.entries()) {
  test(`un fallo en ${stage.label} impide publicar`, () => {
    const calls = [];
    assert.throws(() => simulate('publish', calls, i + 1), /fallo simulado/);
    assert.deepEqual(calls, stages.slice(0, i + 1));
  });
}

test('si cambia el contenido mientras se valida, la publicación se detiene', () => {
  const calls = [];
  let version = 0;
  assert.throws(() => simulate('publish', calls, null, () => ++version), /Cambió el contenido/);
  assert.deepEqual(calls, stages);
});

test('un error del publicador también se propaga', () => {
  assert.throws(() => simulate('publish', [], stages.length + 1), /fallo simulado/);
});

test('solo la orden manual de despliegue puede activar una publicación real', () => {
  assert.equal(pagesMode('build:pages', []), 'build');
  assert.equal(pagesMode('verify:pages', []), 'verify');
  assert.equal(pagesMode('rehearse:pages', []), 'rehearse');
  assert.equal(pagesMode('deploy:pages', ['--dry-run']), 'rehearse');
  assert.equal(pagesMode('deploy:pages', [], true), 'rehearse');
  assert.equal(pagesMode('deploy:pages', []), 'publish');
  assert.throws(() => pagesMode('verify:pages', ['publish']), /parámetros/);
  assert.throws(() => pagesMode('deploy:pages', ['--dir=otro']), /parámetros/);
  assert.throws(() => pagesMode(undefined, []), /Usa npm/);
});

test('la huella distingue cambios de bytes del mismo tamaño y archivos añadidos', t => {
  const dir = mkdtempSync(join(tmpdir(), 'ava-pages-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'index.html');
  writeFileSync(file, 'uno');
  const first = fingerprint(dir);
  assert.equal(fingerprint(dir), first);
  writeFileSync(file, 'dos');
  assert.notEqual(fingerprint(dir), first);
  writeFileSync(file, 'uno');
  writeFileSync(join(dir, '.nojekyll'), '');
  assert.notEqual(fingerprint(dir), first);
});
