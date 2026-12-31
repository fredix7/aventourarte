import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guide, home, missing, visit } from './pages-browser.mjs';

const heading = (page, name) => page.getByRole('heading', { name, exact: true }).waitFor();
const welcome = page => heading(page, 'Bienvenido a AvenTourArte');

async function keyboardFocus(locator, label) {
  assert.ok(await locator.evaluate(el => el === document.activeElement && el.matches(':focus-visible')),
    'El teclado debe enfocar ' + label);
  assert.ok(await locator.evaluate(el => {
    const style = getComputedStyle(el);
    return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
  }), 'Falta el contorno de foco en ' + label);
}

async function tabToHeaderControl(page, target, label) {
  // Admitir enlaces previos de navegación sin saltarnos el orden de tabulación real.
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate(el => el === document.activeElement)) break;
  }
  await keyboardFocus(target, label);
}

async function checkGuide(page) {
  await page.locator('h1.city-title').waitFor();
  await heading(page, 'San Fernando');
  assert.equal(page.url().replace(/\/$/, ''), (home + guide).slice(0, -1));
  assert.match(await page.title(), /San Fernando/);
  assert.equal(await page.locator('meta[name="robots"][content*="noindex"]').count(), 0);
}

async function checkFilters(page) {
  const tab = page.getByRole('tab', { name: 'Gastronomía' });
  await tab.click();
  const panel = page.getByRole('tabpanel').filter({ has: page.getByRole('radio', { name: 'Vegano' }) });
  const cards = panel.getByRole('article');
  await cards.first().waitFor();
  assert.equal(await tab.getAttribute('aria-selected'), 'true');
  const original = await cards.evaluateAll(items => items.map(item => item.id));
  const gluten = panel.getByRole('button', { name: /^Cereales con gluten/ });
  await gluten.click();
  assert.equal(await gluten.getAttribute('aria-pressed'), 'true');
  const churros = cards.filter({ has: page.getByRole('heading', { name: 'Churros', exact: true }) });
  await churros.getByText('No encaja con tus filtros', { exact: true }).waitFor();
  const diet = panel.getByRole('radio', { name: 'Vegano' });
  await diet.click();
  assert.equal(await diet.getAttribute('aria-checked'), 'true');
  const counts = await panel.locator('.gastronomy-result-counts dd').allTextContents();
  assert.equal(counts.length, 3);
  assert.equal(counts.reduce((sum, n) => sum + Number(n), 0), original.length);
  assert.ok(Number(counts[2]) > 0);
  assert.deepEqual(counts.map(Number), await Promise.all(['match', 'unknown', 'conflict'].map(state =>
    panel.locator('article.gastronomy-' + state).count()
  )));
  await panel.getByRole('button', { name: 'Limpiar todo' }).click();
  assert.equal(await gluten.getAttribute('aria-pressed'), 'false');
  assert.equal(await diet.getAttribute('aria-checked'), 'false');
  assert.equal(await panel.locator('.gastronomy-results').count(), 0);
  assert.deepEqual(await cards.evaluateAll(items => items.map(item => item.id)), original);
}

test('Escritorio: buscar San Fernando, recargar la URL y filtrar Gastronomía', async t => {
  const page = await visit(t);
  assert.equal((await page.goto(home)).status(), 200);
  await welcome(page);
  const search = page.getByRole('searchbox', { name: 'Buscar destinos disponibles' });
  await tabToHeaderControl(page, search, 'el buscador');
  await page.keyboard.type('San Fernando');
  const result = page.getByRole('link', { name: /San Fernando/ });
  await result.waitFor();
  await page.keyboard.press('Tab');
  await keyboardFocus(result, 'la sugerencia de San Fernando');
  await page.keyboard.press('Enter');
  await checkGuide(page);
  assert.equal((await page.reload()).status(), 200);
  await checkGuide(page);
  await checkFilters(page);
});

test('Móvil: foco, Escape y navegación táctil por el menú hasta Gastronomía', async t => {
  const page = await visit(t, { mobile: true });
  await page.goto(home);
  await welcome(page);
  const toggle = page.getByRole('button', { name: 'Destinos', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Destinos' });
  const close = drawer.getByRole('button', { name: /Cerrar/ });
  await tabToHeaderControl(page, toggle, 'Destinos');
  await page.keyboard.press('Enter');
  await drawer.locator('button.menu-close:focus').waitFor();
  await keyboardFocus(close, 'el cierre del menú');
  assert.equal(await drawer.getAttribute('aria-modal'), 'true');
  await page.keyboard.press('Shift+Tab');
  assert.ok(await drawer.evaluate(el => el.contains(document.activeElement) && !document.activeElement.matches('.menu-close')),
    'Mayús+Tab debe mantener el foco dentro del menú');
  await page.keyboard.press('Tab');
  await keyboardFocus(close, 'el cierre al completar el ciclo');
  await page.keyboard.press('Escape');
  await page.locator('button.menu-toggle:focus').waitFor();
  await keyboardFocus(toggle, 'Destinos tras cerrar el menú');
  await toggle.tap();
  for (const name of ['Europa', 'España', 'Andalucía', 'Cádiz']) {
    await drawer.getByRole('button', { name, exact: true }).tap();
  }
  await drawer.getByRole('link', { name: 'San Fernando', exact: true }).tap();
  await drawer.waitFor({ state: 'hidden' });
  await checkGuide(page);
  await checkFilters(page);
});

test('Un destino registrado sin guía sigue en preparación', async t => {
  const page = await visit(t);
  await page.goto(home + 'guia/america/norteamerica/usa/new-york/');
  await heading(page, 'Guía en preparación');
  assert.match(await page.title(), /Guía en preparación/);
});

for (const js of [true, false]) {
  test(`404 y regreso a portada ${js ? 'con' : 'sin'} JavaScript`, async t => {
    const page = await visit(t, { js, mobile: true });
    assert.equal((await page.goto(home + missing)).status(), 404);
    await heading(page, 'Página no encontrada');
    assert.match(await page.title(), /Página no encontrada/);
    assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex');
    await page.getByRole('link', { name: js ? 'Volver a la portada' : 'Todas las guías de AvenTourArte' }).click();
    await page.waitForURL(home);
    if (js) await welcome(page);
    else await heading(page, 'AvenTourArte | Guías de viaje');
    assert.equal(await page.locator('meta[name="robots"][content*="noindex"]').count(), 0);
  });
}
