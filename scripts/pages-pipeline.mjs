import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function fingerprint(directory) {
  const hash = createHash('sha256');
  const files = readdirSync(directory, { recursive: true }).map(name => name.replaceAll('\\', '/')).sort();
  for (const file of files) {
    const path = join(directory, file);
    const info = lstatSync(path);
    if (info.isDirectory()) continue;
    if (!info.isFile()) throw new Error(`Entrada no publicable: ${file}`);
    const digest = createHash('sha256').update(readFileSync(path)).digest('hex');
    hash.update(JSON.stringify([file, digest]) + '\n');
  }
  return hash.digest('hex');
}

export function pagesMode(task, args, dryRun = false) {
  if (task === 'deploy:pages' && args.length === 1 && args[0] === '--dry-run') return 'rehearse';
  if (args.length) throw new Error('Pages no admite parámetros adicionales ni cambios de directorio.');
  switch (task) {
    case 'build:pages': return 'build';
    case 'verify:pages': return 'verify';
    case 'rehearse:pages': return 'rehearse';
    case 'deploy:pages': return dryRun ? 'rehearse' : 'publish';
    default: throw new Error('Usa npm run build:pages, verify:pages, rehearse:pages o deploy:pages.');
  }
}

export function publisherArgs(directory, dryRun) {
  return ['node_modules/angular-cli-ghpages/angular-cli-ghpages', '--dir=' + directory,
    '--no-notfound', ...(dryRun ? ['--dry-run'] : [])];
}

// Una etapa que falla lanza una excepción. El publicador solo recibe la carpeta ya comprobada.
export function runPages({ mode, output, run, digest = fingerprint }) {
  if (!['build', 'verify', 'rehearse', 'publish'].includes(mode)) throw new Error('Modo de Pages desconocido');
  const browser = output + '/browser';
  const env = { AVA_PAGES_BROWSER: browser };
  if (mode !== 'build') {
    run('Controles de publicación', ['--test', 'scripts/pages-pipeline.test.mjs']);
    run('Angular', [process.env.npm_execpath, 'test', '--', '--watch=false', '--browsers=ChromeHeadless', '--no-progress']);
    run('Receptor', [process.env.npm_execpath, 'run', 'test:reports']);
  }
  run('Compilación de producción', [process.env.npm_execpath, 'run', 'build', '--',
    '--configuration', 'production', '--base-href', '/aventourarte/', '--output-path', output]);
  run('TypeScript de Pages', ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.pages.json']);
  run('Generación de HTML', ['scripts/prepare-github-pages.mjs'], env);
  const original = digest(browser);
  run('Validación de Pages', ['--test', 'scripts/check-pages-404.mjs', 'scripts/check-pages-output.mjs'], env);
  if (mode !== 'build') {
    run('Navegación en Chrome', ['--test', 'scripts/smoke-pages.mjs'], env);
    run('Regresión visual', ['--test', 'scripts/visual-pages.mjs'], env);
  }
  if (digest(browser) !== original) throw new Error('Cambió el contenido de Pages durante la validación');
  if (mode === 'publish' || mode === 'rehearse') {
    run('GitHub Pages', publisherArgs(browser, mode === 'rehearse'));
  }
  return original;
}
