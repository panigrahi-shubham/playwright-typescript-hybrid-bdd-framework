// Parts 3-4: search, filters, sort and product details on /shop.
import { test, expect } from '../../fixtures/testFixtures';

test('search finds the LED Desk Lamp @smoke', async ({ homePage }) => {
  await homePage.open();
  await homePage.searchFor('lamp');
  await expect(homePage.card('LED Desk Lamp')).toBeVisible();
  for (const name of await homePage.productNames()) expect(name.toLowerCase()).toContain('lamp');
});

test('a search with no results shows the empty state', async ({ homePage, page }) => {
  await homePage.open('?q=zzzzqqq');
  await expect(page.getByTestId('empty-results')).toBeVisible();
});

test('category and in-stock filters narrow the results', async ({ homePage, page }) => {
  await homePage.open('?category=Books');
  const before = await homePage.resultsCount.innerText();
  await homePage.filterInStock();
  await expect(page).toHaveURL(/inStock=true/);
  await expect(homePage.resultsCount).not.toHaveText(before);
  await expect(page.getByTestId('stock-status').filter({ hasText: /out of stock/i })).toHaveCount(0);
});

test('price low to high sorting', async ({ homePage, page }) => {
  await homePage.open('?category=Toys');
  await homePage.sort.selectOption({ label: 'Price: low to high' });
  await expect(page).toHaveURL(/sort=price_asc/);
  const prices = (await page.getByTestId('product-grid').getByTestId('product-price').allInnerTexts())
    .map(t => Number(t.replace(/[^0-9.]/g, '')));
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
});

test('opening a product from the grid shows its details', async ({ homePage, page }) => {
  await homePage.open('?q=lamp');
  await homePage.openProduct('LED Desk Lamp');
  await expect(page).toHaveURL(/\/product\/8/);
  await expect(page.getByTestId('product-brand')).not.toBeEmpty();
  await page.getByRole('tab', { name: 'Specifications' }).click();
  await expect(page.getByTestId('panel-specs')).toBeVisible();
});
