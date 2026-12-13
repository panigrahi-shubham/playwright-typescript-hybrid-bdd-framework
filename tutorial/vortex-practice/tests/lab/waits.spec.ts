// Part 4: assertions, auto-waiting and synchronisation. No waitForTimeout anywhere.
import { test, expect } from '../../fixtures/testFixtures';

test('auto-waiting for slow content, a delayed button and a temporary message', async ({ page }) => {
  await page.goto('/lab');
  const c = page.getByTestId('lab-waits');
  await c.getByRole('button', { name: 'Load data (1–3 s)' }).click();
  await expect(c.getByTestId('wait-result')).toHaveText('Data loaded ✓', { timeout: 5_000 });

  const delayed = c.getByTestId('delayed-button');
  await expect(delayed).toBeEnabled({ timeout: 7_000 });
  await delayed.click();
  await expect(c.getByTestId('delayed-result')).toHaveText('Clicked after waiting ✓');

  await c.getByRole('button', { name: 'Show temporary message' }).click();
  await expect(c.getByTestId('temp-message')).toBeVisible();
  await expect(c.getByTestId('temp-message')).toBeHidden({ timeout: 5_000 });

  await c.getByRole('button', { name: 'Start upload' }).click();
  await expect(c.getByRole('progressbar', { name: 'Upload progress' })).toHaveAttribute('aria-valuenow', '100', { timeout: 10_000 });
});

test('waitForResponse: wait for the exact API call a click triggers', async ({ page }) => {
  await page.goto('/shop');
  const responsePromise = page.waitForResponse(r => r.url().includes('/api/products') && r.url().includes('q=lamp'));
  await page.getByTestId('search').fill('lamp');
  await page.getByTestId('search').press('Enter');
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const body = await response.json();
  await expect(page.getByTestId('product-card')).toHaveCount(body.items.length);
});

test('soft assertions report every mismatch, not only the first', async ({ page }) => {
  await page.goto('/product/8');
  await expect.soft(page.getByTestId('product-title')).toHaveText('LED Desk Lamp');
  await expect.soft(page.getByTestId('product-sku')).toContainText('SL-HOM-008');
  await expect.soft(page.getByTestId('returns-summary')).toContainText('30 days');
});

test('toPass retries a whole block until it passes', async ({ page }) => {
  await page.goto('/lab');
  const list = page.getByTestId('infinite-list');
  const items = list.getByTestId('infinite-item');
  await list.scrollIntoViewIfNeeded();
  await expect(async () => {
    await items.last().scrollIntoViewIfNeeded();
    await expect(items).toHaveCount(100, { timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
});
