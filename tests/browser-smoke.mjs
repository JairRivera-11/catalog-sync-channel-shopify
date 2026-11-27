import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { createApi } from '../src/lib/api.ts';
import { createStore } from '../src/lib/db.ts';
import { gateway, product, pubs } from './helpers.ts';

// The real API and production bundle run against an isolated in-memory store and fake Shopify.
assert.ok(existsSync('dist/index.html'), 'Run npm run build before the browser check.');
const output = path.resolve('test-results/frontend');
mkdirSync(output, { recursive: true });
for (const name of ['accessibility-failure.json', 'report.json']) rmSync(path.join(output, name), { force: true });
const store = createStore(':memory:');
const remote = gateway([
  ...Array.from({ length: 51 }, (_, index) => product(String(index + 1), [pubs[0].id])),
  product('900', pubs.map(p => p.id)),
  { ...product('901'), status: 'DRAFT' },
  { ...product('902', [pubs[0].id]), scheduledIds: [pubs[1].id] },
]);
let clock = Date.now();
const app = express();
const server = await new Promise((resolve, reject) => {
  const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
  listening.on('error', reject);
});
const origin = `http://127.0.0.1:${server.address().port}`;
const runtime = createApi({ store, origins: [origin], factory: () => remote.client, now: () => clock, verificationDelay: 0 });
app.use(runtime.app);
runtime.app.use(express.static(path.resolve('dist')));
let browser;
let context;
const pageErrors = [];
const a11yResults = [];
async function until(check) {
  const start = Date.now();
  while (!await check()) {
    if (Date.now() - start > 15_000) throw new Error('Timed out waiting for expected state.');
    await new Promise(resolve => setTimeout(resolve, 50));
  }
}
try {
  browser = await chromium.launch({ headless: true, timeout: 30_000, ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) });
  context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.on('pageerror', error => pageErrors.push(error.message));
  async function settle() {
    await page.waitForFunction(() =>
      [...document.querySelectorAll('[data-slot="blur-fade"]')].every(element => getComputedStyle(element).opacity === '1') &&
      [...document.querySelectorAll('[role=progressbar]')].every(element => Math.abs(parseFloat(element.firstElementChild.style.width) - Number(element.getAttribute('aria-valuenow'))) < 0.1) &&
      document.getAnimations().every(animation => animation.effect?.getComputedTiming().iterations === Infinity || animation.playState === 'finished')
    );
  }
  async function accessibility(label) {
    await settle();
    await page.evaluate(() => document.fonts.ready);
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    a11yResults.push({ label, violations: result.violations.length });
    if (result.violations.length) writeFileSync(path.join(output, 'accessibility-failure.json'), JSON.stringify(result.violations, null, 2));
    assert.deepEqual(result.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) })), [], label);
  }
  async function noOverflow() {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'The page must not overflow horizontally.');
  }
  async function connect() {
    await page.getByLabel('Dominio de Shopify').fill('example.myshopify.com');
    await page.getByLabel('Token de Admin API').fill('FAKE-BROWSER-SESSION-KEY');
    await page.getByRole('button', { name: 'Conectar por esta sesión' }).click();
    await page.getByRole('heading', { name: 'Auditoría de canales' }).waitFor();
    await page.getByLabel('Tienda online', { exact: true }).waitFor();
  }
  await page.goto(origin);
  await page.getByRole('heading', { name: 'Conecta tu tienda' }).waitFor();
  await settle(); await page.screenshot({ path: path.join(output, 'connection-dark-desktop.png'), fullPage: true });
  await accessibility('Connection / dark / desktop');
  await page.getByRole('button', { name: 'Activar modo claro' }).click();
  await accessibility('Connection / light / desktop');
  await page.setViewportSize({ width: 390, height: 844 });
  await noOverflow();
  await settle(); await page.screenshot({ path: path.join(output, 'connection-light-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await connect();
  await page.getByText('Tu próxima auditoría comienza aquí').waitFor();
  await accessibility('Empty audit / light / desktop');
  assert.equal(await page.getByRole('button', { name: 'Iniciar escaneo', exact: true }).isDisabled(), true);
  const storage = await page.evaluate(() => ({ local: { ...localStorage }, session: { ...sessionStorage } }));
  assert.deepEqual(storage, { local: { 'channel-sync-theme': 'light' }, session: {} });
  const cookies = await context.cookies();
  assert.equal(cookies.length, 1);
  assert.equal(cookies[0].httpOnly, true);
  assert.equal(cookies[0].expires, -1);
  assert.ok(!JSON.stringify(cookies).includes('FAKE-BROWSER'));
  await page.getByLabel('Tienda online', { exact: true }).check();
  await page.getByLabel('POS', { exact: true }).check();
  await page.getByRole('button', { name: 'Guardar selección (2)' }).click();
  await page.getByRole('button', { name: 'Iniciar escaneo', exact: true }).click();
  await until(() => store.getJob().scan_status === 'completed');
  await page.getByRole('button', { name: 'Corregir / reintentar' }).waitFor({ state: 'visible' });
  await page.waitForFunction(() => [...document.querySelectorAll('button')].find(button => button.textContent.includes('Corregir / reintentar'))?.disabled === false);
  assert.equal(remote.calls.length, 0, 'Scanning must not publish products.');
  await settle(); await page.screenshot({ path: path.join(output, 'audit-light-desktop.png'), fullPage: true });
  await accessibility('Audit / light / desktop');

  // The modal must focus Cancel, trap Tab, close on Escape and restore its invoking button.
  const fix = page.getByRole('button', { name: 'Corregir / reintentar' });
  await fix.click();
  const dialog = page.getByRole('alertdialog');
  await dialog.waitFor();
  assert.equal(await page.getByRole('button', { name: 'Cancelar', exact: true }).evaluate(el => el === document.activeElement), true);
  await accessibility('Confirmation dialog / light');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)), true);
  await page.keyboard.press('Tab');
  assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)), true);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await fix.evaluate(el => el === document.activeElement), true);
  assert.equal(remote.calls.length, 0, 'Cancelling must not publish products.');

  // Keep an actual product error visible, then exercise the explicit retry flow.
  const publish = remote.client.publish;
  let failOnce = true;
  remote.client.publish = async (id, ...args) => {
    if (id === product('1').id && failOnce) { failOnce = false; throw new Error('Permiso temporalmente denegado'); }
    return publish(id, ...args);
  };
  await fix.click();
  await page.route('**/api/fix/start', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'No se pudo iniciar la corrección.' }) }));
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await dialog.getByRole('alert').getByText('No se pudo iniciar la corrección.', { exact: true }).waitFor();
  assert.equal(remote.calls.length, 0);
  await accessibility('Operation error inside confirmation / light');
  await page.unroute('**/api/fix/start');
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await until(() => store.getAnalytics().errors === 1 && store.getAnalytics().fixed === 50);
  await page.getByText('Permiso temporalmente denegado', { exact: true }).waitFor();
  await accessibility('Product error / light');
  await fix.click();
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await until(() => store.getAnalytics().fixed === 51);
  await page.getByLabel('Filtrar productos').selectOption('all');
  await page.getByText('Corregido', { exact: true }).first().waitFor();
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
  await page.getByText('54 resultados · Página 2 de 2', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Anterior', exact: true }).click();
  await page.getByText('54 resultados · Página 1 de 2', { exact: true }).waitFor();
  await page.getByLabel('Filtrar productos').selectOption('skipped');
  await page.getByText('Omitido', { exact: true }).waitFor();
  await page.getByLabel('Filtrar productos').selectOption('all');
  await page.getByRole('button', { name: 'Activar modo oscuro' }).click();
  await accessibility('Audit / dark / desktop');
  await noOverflow();
  await settle(); await page.screenshot({ path: path.join(output, 'audit-dark-desktop.png'), fullPage: true });
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await noOverflow();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await accessibility('Audit / dark / mobile');
  await settle(); await page.screenshot({ path: path.join(output, 'audit-dark-mobile.png'), fullPage: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
  await page.getByRole('button', { name: 'Reiniciar progreso', exact: true }).click();
  await accessibility('Confirmation dialog / dark / mobile / reduced motion');
  await settle(); await page.screenshot({ path: path.join(output, 'dialog-dark-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();

  // Simulate a failed polling request, keeping the last results and disabling mutations.
  await page.route('**/api/status?*', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Sin conexión con el servidor.' }) }));
  await page.getByText('Conexión interrumpida', { exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Iniciar escaneo', exact: true }).isDisabled(), true);
  await page.unroute('**/api/status?*');
  await page.getByText('Sesión conectada', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Reiniciar progreso', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await until(() => store.getJob().initialized === 0);
  await page.getByText('Tu próxima auditoría comienza aquí').waitFor();
  assert.equal(store.getPublications().filter(p => p.selected).length, 2);

  await page.goto('about:blank');
  await until(() => runtime.sessions.credentials() === null);
  await page.goto(origin);
  await page.getByRole('button', { name: 'Conectar por esta sesión' }).waitFor();
  assert.equal(await page.getByLabel('Token de Admin API').inputValue(), '');
  await connect();
  await page.getByRole('button', { name: 'Cerrar sesión y borrar token' }).click();
  await page.getByRole('button', { name: 'Conectar por esta sesión' }).waitFor();
  assert.equal(runtime.sessions.credentials(), null);
  await connect();
  clock += 121_000;
  await runtime.sessions.sweep();
  await page.getByRole('button', { name: 'Conectar por esta sesión' }).waitFor();
  assert.equal(runtime.sessions.credentials(), null);
  assert.equal(await page.getByLabel('Token de Admin API').inputValue(), '');
  assert.deepEqual(pageErrors, []);
  const report = { status: 'passed', accessibility: a11yResults, screenshots: output, checks: 'connection, theme, empty state, channels, scan, modal keyboard/focus, errors/retry, filters, pagination, responsive layout, reduced motion, connectivity, reset, credential storage, pagehide, logout, expiry' };
  writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await context?.close();
  await browser?.close();
  await runtime.dispose();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  store.close();
}
