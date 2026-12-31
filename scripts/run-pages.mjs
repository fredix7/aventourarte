import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { pagesMode, runPages } from './pages-pipeline.mjs';

const mode = pagesMode(process.env.npm_lifecycle_event, process.argv.slice(2),
  process.env.npm_config_dry_run === 'true');
if (!process.env.npm_execpath) throw new Error('Este proceso se ejecuta mediante npm.');

function run(label, command, env = {}) {
  console.log(`\n[Pages] ${label}`);
  const childEnv = { ...process.env, ...env };
  // En simulación el CLI imprime las opciones, incluida la URL del repositorio.
  if (mode === 'rehearse') {
    delete childEnv.GH_TOKEN;
    delete childEnv.GITHUB_TOKEN;
    delete childEnv.PERSONAL_TOKEN;
  }
  execFileSync(process.execPath, command, { stdio: 'inherit', env: childEnv });
}

let output = 'dist/aventourarte';
if (mode === 'publish' || mode === 'rehearse') {
  mkdirSync('dist', { recursive: true });
  output = mkdtempSync('dist/pages-');
}
try {
  const hash = runPages({ mode, output, run });
  console.log(`[Pages] ${output}/browser · SHA-256 del inventario: ${hash}`);
} catch (error) {
  console.error(`[Pages] Proceso detenido. ${error.message}`);
  process.exitCode = error.status || 1;
}
