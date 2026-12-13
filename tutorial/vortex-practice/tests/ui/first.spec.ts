// Part 2: your first tests. Only @playwright/test, no page objects yet.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shoplab.cookies', 'accepted'));
});

test('the shop opens and shows products @smoke', async ({ page }) => {
  await page.goto('/shop');
  await expect(page).toHaveTitle(/vortex/i);
  await expect(page.getByTestId('product-card').first()).toBeVisible();
});

test.describe('header', () => {
  test('has a cart link with a count of 0 for a new visitor', async ({ page }) => {
    await page.goto('/shop');
    await expect(page.getByTestId('cart-badge')).toHaveText('0');
  });

  test('sign-in link opens the login page', async ({ page }) => {
    await page.goto('/shop');
    await page.getByTestId('nav-login').click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();
  });
});

test('a product page shows its title and price', async ({ page }) => {
  await page.goto('/product/8');
  await expect(page.getByTestId('product-title')).toHaveText('LED Desk Lamp');
  await expect(page.getByTestId('product-detail').getByTestId('product-price')).toContainText('$');
});

test.skip('skipped: shows how test.skip looks in the report', async () => {});
test.fixme('fixme: wishlist sharing is not built yet', async () => {});
