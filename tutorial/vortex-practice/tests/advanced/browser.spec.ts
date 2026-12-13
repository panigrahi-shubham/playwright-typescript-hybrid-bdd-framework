// Part 5: contexts, storage, auth state, network control, console, geolocation, devices, screenshots.
import { test, expect } from '../../fixtures/testFixtures';

test.describe('reusing a signed-in session (storage state from global setup)', () => {
  test.use({ storageState: '.auth/standard-user.json' });
  test('starts signed in without typing a password', async ({ page }) => {
    await page.goto('/shop');
    await page.getByTestId('user-menu').click();
    await expect(page.getByTestId('signed-in-as')).toHaveText('standard_user');
  });
});

test('local storage: theme choice survives a reload', async ({ page }) => {
  await page.goto('/shop');
  await page.getByTestId('theme-toggle').click();
  const theme = await page.evaluate(() => localStorage.getItem('shoplab.theme'));
  expect(theme).toBeTruthy();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme!);
});

test('two browser contexts are two separate users', async ({ browser, baseURL }) => {
  const a = await browser.newContext({ baseURL, storageState: '.auth/standard-user.json' });
  const b = await browser.newContext({ baseURL });
  const pa = await a.newPage(), pb = await b.newPage();
  await pa.goto('/shop'); await pb.goto('/shop');
  await expect(pa.getByTestId('user-menu')).toBeVisible();
  await expect(pb.getByTestId('nav-login')).toBeVisible();
  await a.close(); await b.close();
});

test('mock the product list (route.fulfill)', async ({ page }) => {
  await page.route('**/api/products?*', route => route.fulfill({
    json: { total: 1, page: 1, pages: 1, limit: 12, items: [{ id: 999, sku: 'SL-MOCK-999', name: 'Mocked Gadget', category: 'Electronics', brand: 'Mock', price: 1, stock: 5, rating: 5, reviewCount: 1 }] }
  }));
  await page.goto('/shop');
  await expect(page.getByTestId('product-card')).toHaveCount(1);
  await expect(page.getByTestId('product-name')).toHaveText('Mocked Gadget');
});

test('patch a real response (route.fetch then fulfill)', async ({ page }) => {
  await page.route('**/api/products?*', async route => {
    const response = await route.fetch();
    const body = await response.json();
    body.items[0].name = 'Patched by Playwright';
    await route.fulfill({ response, json: body });
  });
  await page.goto('/shop');
  await expect(page.getByTestId('product-name').first()).toHaveText('Patched by Playwright');
});

test('block images and record every API call', async ({ page }) => {
  await page.route(/\.(png|jpg|jpeg|webp)$/, route => route.abort());
  const calls: string[] = [];
  page.on('request', r => { if (r.url().includes('/api/')) calls.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  await page.goto('/shop');
  await expect(page.getByTestId('product-card').first()).toBeVisible();
  expect(calls).toContain('GET /api/products');
});

// Known, accepted noise. Keep this list short and explain every entry.
const IGNORED_CONSOLE = [
  /Content Security Policy directive 'connect-src' contains an invalid source/ // local dev server only: CSP lists ws://[::1]:* for live reload
];

test('fail the test on any console error or uncaught exception', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', m => {
    if (m.type() === 'error' && !IGNORED_CONSOLE.some(re => re.test(m.text()))) problems.push(m.text());
  });
  page.on('pageerror', e => problems.push(e.message));
  await page.goto('/shop');
  await expect(page.getByTestId('product-card').first()).toBeVisible();
  expect(problems).toEqual([]);
});

test.describe('geolocation and permissions', () => {
  test.use({ geolocation: { latitude: 17.4375, longitude: 78.4483 }, permissions: ['geolocation'] });
  test('nearest store uses the fake location', async ({ page }) => {
    await page.goto('/lab');
    await page.getByTestId('lab-geo').getByRole('button', { name: /Find my nearest store/ }).click();
    await expect(page.getByTestId('geo-result')).toContainText('Hyderabad');
  });
});

test('screenshots: full page and one element', async ({ page }, testInfo) => {
  await page.goto('/product/8');
  await page.screenshot({ path: testInfo.outputPath('product-full.png'), fullPage: true });
  await page.getByTestId('product-detail').screenshot({ path: testInfo.outputPath('product-detail.png') });
});
