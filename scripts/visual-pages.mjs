import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { guide, home, missing, visit } from './pages-browser.mjs';

// Referencias en píxeles CSS. Evitar alturas que dependan del texto o de las fuentes del SO.
const screens = [
  { width: 360, height: 800, header: 129, logo: 56, search: 251, inset: 8, card: 322 },
  { width: 390, height: 844, header: 129, logo: 56, search: 281, inset: 8, card: 352 },
  { width: 768, height: 1024, header: 80, logo: 56, search: 427, inset: 12, card: 714 },
  { width: 1366, height: 768, header: 97, logo: 70, search: 330, inset: 93, card: 355 }
];
const output = 'test-results/pages-visual';
const captures = [];
const background = '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480"><rect width="720" height="480" fill="#176070"/></svg>';
// Igual que una foto ráster, el patrón debe estirarse cuando CSS impone object-fit: fill.
const photo = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480" preserveAspectRatio="none">
  <rect width="720" height="480" fill="#11586c"/>
  <path d="M0 0L720 480M0 480L720 0" stroke="#38a897" stroke-width="8"/>
  <circle cx="360" cy="240" r="120" fill="#ff00ff"/>
</svg>`;

function fixture(url) {
  if (url.origin === 'https://flagcdn.com') return background;
  // La portada y algunas fichas reutilizan el mismo identificador. Solo el fondo usa c_scale.
  if (url.origin === 'https://res.cloudinary.com') return url.pathname.includes('c_scale') ? background : photo;
}

async function capture(page, name, target) {
  const width = page.viewportSize().width;
  const file = width + '-' + name + '.png';
  const options = { path: output + '/' + file, animations: 'disabled', scale: 'css' };
  // Solo para el recorte del panel, sin cambiar la geometría comprobada.
  if (name === 'filtros') options.style = '.app-header, .scroll-top { visibility: hidden !important }';
  const png = await (target ?? page).screenshot(options);
  captures.push(`<a href="${file}"><img src="${file}" alt="${name}"><span>${width} px · ${name}</span></a>`);
  return png;
}

after(async () => {
  await mkdir(output, { recursive: true });
  await writeFile(output + '/index.html', `<!doctype html><html lang="es"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1"><title>Control visual · AvenTourArte</title>
    <style>body{font:16px system-ui;margin:3%;background:#eef4f4;color:#123a5a}
    main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:18px}
    a{color:inherit;background:white;padding:12px;border-radius:12px;text-align:center}
    img{display:block;width:100%;height:280px;object-fit:contain;margin-bottom:12px}</style>
    <h1>AvenTourArte · Control visual</h1><p>Capturas de Chrome con imágenes de prueba. Abre cada vista para ampliarla.
    El resultado de las comprobaciones figura en el registro de pruebas.</p><main>${captures.join('')}</main></html>`);
});

// Comprueba el píxel pintado, también si la deformación viene de un ancestro o de una superposición.
async function checkCircle(page, png) {
  const [width, height, size] = await page.evaluate(async data => {
    const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const { width, height } = image;
    const ctx = new OffscreenCanvas(width, height).getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, width, height).data;
    let left = width, right = -1, top = height, bottom = -1;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] < 225 || pixels[i + 1] > 35 || pixels[i + 2] < 225) continue;
      const x = (i / 4) % width, y = Math.floor(i / 4 / width);
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    return [right - left + 1, bottom - top + 1, Math.min(width, height)];
  }, png.toString('base64'));
  assert.ok(width > size * 0.3 && height > size * 0.3, 'Patrón fotográfico ausente u oculto');
  assert.ok(Math.abs(width - height) <= 3, `Fotografía deformada: círculo de ${width} × ${height} px`);
}

async function layout(page, selectors) {
  return page.evaluate(list => {
    const boxes = {};
    for (const selector of list) {
      const nodes = document.querySelectorAll(selector);
      if (!nodes.length) throw Error('Falta ' + selector);
      boxes[selector] = [...nodes].map(node => {
        const { x, y, width, height, right, bottom } = node.getBoundingClientRect();
        if (!node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) ||
            width < 1 || height < 1 || x < -1 || right > innerWidth + 1) {
          throw Error(`${selector} oculto o fuera de pantalla: x=${x}, ancho=${width}, ventana=${innerWidth}`);
        }
        return { x, y, width, height, right, bottom };
      });
    }
    return boxes;
  }, selectors);
}

function near(value, expected, label, tolerance = 3) {
  assert.ok(Math.abs(value - expected) <= tolerance, `${label}: ${value} px, referencia ${expected} ± ${tolerance}`);
}

async function cover(page, screen) {
  const boxes = await layout(page, ['.app-header', '.logo-img', '#destination-search', '.welcome', '.welcome-logo', '.welcome h2']);
  const header = boxes['.app-header'][0], logo = boxes['.logo-img'][0];
  const search = boxes['#destination-search'][0], brand = boxes['.welcome-logo'][0];
  near(header.height, screen.header, 'Altura de cabecera');
  near(logo.width, screen.logo, 'Ancho de logotipo');
  near(logo.height, screen.logo, 'Alto de logotipo');
  near(search.width, screen.search, 'Ancho de buscador', 10);
  near(boxes['.welcome'][0].y, header.bottom, 'Inicio de portada');
  near(brand.x + brand.width / 2, screen.width / 2, 'Centrado del logotipo');
  near(brand.width, brand.height, 'Proporción del logotipo');
  assert.ok(brand.bottom <= boxes['.welcome h2'][0].y, 'Logotipo sobre el título');
  if (screen.width < 1000) {
    const [menu] = (await layout(page, ['.menu-toggle']))['.menu-toggle'];
    assert.ok(menu.x >= logo.right && (menu.y >= search.bottom || menu.bottom <= search.y ||
      menu.x >= search.right), 'Menú sobre el logotipo o buscador');
  }
}

async function gastronomy(page, screen) {
  const boxes = await layout(page, ['.gastronomy-filter-panel', '.preference-filter-group',
    '.allergen-filter-group', '.item-card', '.item-card h3']);
  const diet = boxes['.preference-filter-group'][0], allergy = boxes['.allergen-filter-group'][0];
  const cards = boxes['.item-card'];
  const desktop = screen.width === 1366;
  assert.ok(desktop ? diet.right <= allergy.x : diet.bottom <= allergy.y, 'Grupos de filtros solapados o desplazados');
  assert.ok(boxes['.gastronomy-filter-panel'][0].bottom <= cards[0].y, 'Filtros sobre las fichas');
  for (const [i, card] of cards.entries()) {
    near(card.width, screen.card, 'Ancho de ficha ' + (i + 1));
    const columns = desktop ? 3 : 1;
    if (i >= columns) assert.ok(cards[i - columns].bottom <= card.y, 'Filas solapadas');
    if (i % columns) assert.ok(cards[i - 1].right <= card.x, 'Columnas solapadas');
    near(card.x, cards[i % columns].x, 'Alineación de columna');
  }
}

for (const screen of screens) {
  const { width, height } = screen;
  test(`Control visual en ${width} × ${height}`, async t => {
    const page = await visit(t, { mobile: width < 1000, viewport: { width, height }, fixture });
    await page.goto(home);
    await page.locator('.welcome-logo').waitFor();
    await capture(page, 'portada');
    await cover(page, screen);

    await page.goto(home + guide);
    await page.locator('.city-title').waitFor();
    await capture(page, 'san-fernando');
    const boxes = await layout(page, ['.guide-hero', '.city-title', '.city-flag', '.guide-tabs']);
    const hero = boxes['.guide-hero'][0];
    near(hero.x, screen.inset, 'Margen izquierdo de guía');
    near(width - hero.right, screen.inset, 'Margen derecho de guía');
    near(hero.y, screen.header, 'Posición de guía');
    await page.getByRole('tab', { name: 'Gastronomía' }).click();
    const filters = page.locator('.gastronomy-filter-panel');
    await filters.waitFor();
    await capture(page, 'filtros', filters);
    await gastronomy(page, screen);

    const image = page.locator('.item-card img').first();
    await image.evaluate(img => img.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await image.evaluate(img => img.decode());
    await checkCircle(page, await capture(page, 'fotografia', image));

    await page.goto(home + missing);
    await page.locator('#not-found-title').waitFor();
    await capture(page, '404');
    const error = await layout(page, ['#not-found-title', '.unavailable a']);
    const link = error['.unavailable a'][0];
    near(link.x + link.width / 2, width / 2, 'Centrado del enlace de regreso');
    assert.ok(link.y >= error['#not-found-title'][0].bottom && link.bottom <= height, 'Regreso a portada fuera de vista');
  });
}

test('El control rechaza desbordamientos, desplazamientos y fotos deformadas', async t => {
  const screen = screens[1];
  const page = await visit(t, { mobile: true, fixture });
  await page.goto(home);
  await page.locator('.welcome-logo').waitFor();
  await cover(page, screen);
  const overflow = await page.addStyleTag({ content: '#destination-search { width: 150vw !important }' });
  await assert.rejects(cover(page, screen), /fuera de pantalla/);
  await overflow.evaluate(node => node.remove());
  await page.addStyleTag({ content: '.welcome-logo { translate: 25px 0 !important }' });
  await assert.rejects(cover(page, screen), /Centrado del logotipo/);

  await page.goto(home + guide);
  await page.getByRole('tab', { name: 'Gastronomía' }).click();
  const image = page.locator('.item-card img').first();
  await image.evaluate(img => img.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await image.evaluate(img => img.decode());
  await page.addStyleTag({ content: '.item-card img { object-fit: fill !important }' });
  await assert.rejects(checkCircle(page, await image.screenshot({ animations: 'disabled' })), /Fotografía deformada/);
});
