// Después de npm run build: NODE_PATH=<node_modules con Playwright> node tools/check-mobile-ux.mjs [carpeta de capturas]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const local = 'https://mtc.test';
const trial = 'Probar 5 preguntas sin cuenta';
const guides = [
  ['/preguntas-mtc/la-siguiente-senal-p-45-indica-a02dced516', '25', 'P45'],
  ['/simulador-mtc-b2c', '24', 'B2C'],
];

// Ninguna petición sale del navegador. La app usa sus categorías de respaldo.
async function localOnly(route) {
  const { origin: host, pathname } = new URL(route.request().url());
  if (host !== local) return route.abort('blockedbyclient');
  const file = guides.some(([path]) => path === pathname) ? `seo${pathname}.html`
    : pathname.includes('.') ? pathname.slice(1) : 'index.html';
  await route.fulfill({ path: join(dist, file) });
}

async function check(browser, { origin, serve, output }, width, height) {
  const mobile = width < 768;
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'es-PE',
  });
  page.setDefaultTimeout(5000);
  await page.route('**/*', serve);
  const button = (name) => page.getByRole('button', { name });
  const dialog = page.getByRole('dialog');
  const fonts = () => page.evaluate(() => document.fonts.ready.then(() => true));

  async function screen(label, target, firstScreen = mobile) {
    await target.waitFor();
    await fonts();
    if (!firstScreen) await target.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const box = await target.boundingBox();
    if (output && (width === 360 || ['portada', 'planes', 'P45', 'registro', 'elegir-25'].includes(label))) {
      await page.screenshot({ path: join(output, `movil-${width}-${label}.png`), animations: 'disabled' });
    }
    const message = `${width}×${height} ${label}`;
    assert.equal(overflow, 0, `${message}: desborde horizontal de ${overflow}px`);
    const visible = Math.min(box.y + box.height, height) - Math.max(0, box.y);
    assert.ok(visible >= (firstScreen ? Math.max(44, box.height - 1) : 44), `${message}: ${JSON.stringify(box)}`);
  }

  async function register(category) {
    const select = dialog.getByRole('combobox');
    await select.waitFor();
    if (category) assert.equal(await select.inputValue(), category);
    await screen(category ? 'registro-' + category : 'registro', dialog.getByRole('button', { name: 'Crear con Google' }));
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth), 'Registro desbordado');
    await dialog.getByRole('button', { name: 'Cerrar' }).click();
    await dialog.waitFor({ state: 'hidden' });
  }

  try {
    for (const [path, id, name] of guides) {
      await page.goto(origin + path);
      const cta = page.getByRole('link', { name: trial });
      assert.equal(await cta.getAttribute('href'), '/practica-invitado/' + id);
      await screen(name, cta, mobile && (name === 'B2C' || height >= 640));
      await cta.click();
      await page.getByText('Pregunta 1 de 5').waitFor();
      assert.equal(await dialog.count(), 0, 'La prueba sin cuenta no pide registro');
      assert.equal(new URL(page.url()).pathname, '/practica-invitado/' + id);
    }
    await page.goto(origin + '/planes');
    await screen('planes', page.getByRole('link', { name: /Suscribirme por/ }));
    await page.goto(origin);
    await screen('portada', button(/Vehículo grande.*Elegir categoría/));
    const guidesNav = page.getByRole('navigation', { name: 'Simuladores y balotarios MTC por categoría' });
    for (const code of ['a1', 'a2a', 'a2b', 'a3a', 'a3b', 'a3c', 'b2a', 'b2b', 'b2c']) {
      for (const type of ['simulador', 'balotario']) {
        const link = guidesNav.locator(`a[href="/${type}-mtc-${code}"]`);
        assert.ok(await link.isVisible(), `Enlace ausente: ${type} ${code}`);
        assert.ok((await link.boundingBox()).height >= 44, `Área táctil insuficiente: ${type} ${code}`);
      }
    }
    const header = page.getByRole('banner');
    assert.ok((await header.boundingBox()).height <= 73);
    await header.getByRole('button', { name: 'Crear cuenta' }).click();
    await register();
    if (mobile) {
      await button(/Vehículo grande.*Elegir categoría/).click();
      await dialog.getByRole('button', { name: /^A-IIIC ·/ }).click();
      await button('Cambiar categoría').click();
    }

    for (const [vehicle, category, id] of [['Moto', 'B-IIC', 24], ['Auto', 'A-I', 25]]) {
      await button(new RegExp(vehicle + '.*Elegir categoría')).click();
      await dialog.getByRole('button', { name: new RegExp('^' + category + ' ·') }).click();
      const start = button(trial);
      await screen('elegir-' + id, start);
      await start.click();
      await page.getByText('Pregunta 1 de 5').waitFor();
      assert.equal(new URL(page.url()).pathname, '/practica-invitado/' + id);
      if (id === 24) await page.goto(origin);
    }

    for (let i = 1; i <= 5; i++) {
      await page.getByText(`Pregunta ${i} de 5`).waitFor();
      const confirm = button('Confirmar respuesta');
      assert.ok(await confirm.isDisabled());
      await screen('pregunta-' + i, confirm);
      await page.getByRole('radio').first().check();
      await confirm.click();
      const explanation = page.getByRole('status').getByText('Respuesta correcta:');
      await explanation.waitFor();
      const next = button(i === 5 ? 'Ver mi resultado' : 'Siguiente pregunta');
      await screen('explicacion-' + i, next);
      if (mobile) {
        const feedback = page.getByRole('status').locator('[tabindex="-1"]');
        const { y, height: size } = await feedback.boundingBox();
        const nextTop = (await next.boundingBox()).y;
        assert.ok(y >= 79 && (y + size <= nextTop || y <= 81), `Explicación ${i}: y=${y}, alto=${size}, CTA=${nextTop}`);
        assert.ok((await explanation.boundingBox()).y < nextTop);
      }
      await next.click();
    }
    const signup = button('Crear cuenta gratis y seguir practicando');
    await screen('resultado', signup);
    await signup.click();
    await register('25');
    if (mobile) {
      await page.goto(origin);
      await button(/Moto.*Elegir categoría/).click();
      await dialog.getByRole('button', { name: /^B-IIC ·/ }).click();
      const continuation = page.getByRole('link', { name: 'Crear cuenta y practicar' });
      await screen('ronda-usada', continuation);
      assert.equal(await button(trial).count(), 0);
      await continuation.click();
      await register('24');
    }
    console.log(`OK ${width}×${height}`);
  } finally {
    await page.close();
  }
}

export async function checkMobileUX(config) {
  if (config.output) await mkdir(config.output, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const size of [[320, 568], [360, 640], [390, 800], [412, 850], [640, 900], [767, 960], [800, 360], [1366, 768]]) {
      await check(browser, config, ...size);
    }
  } finally {
    await browser.close();
  }
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await checkMobileUX({ origin: local, serve: localOnly, output: process.argv[2] });
}
