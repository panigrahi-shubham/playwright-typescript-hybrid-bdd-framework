// Part 7: UI + API hybrid. Create through the API (fast, reliable), verify in the UI (what users see).
import { test, expect } from '../../fixtures/testFixtures';
import { VortexApi } from '../../utils/VortexApi';
import { TestData } from '../../utils/TestData';

test('a product created by API shows in the shop and on the seller dashboard', async ({ sellerApi, browser, baseURL, page }) => {
  const image = await sellerApi.upload('cover.png', TestData.tinyPng());
  const sku = TestData.uniqueSku();
  const name = `Hybrid Lamp ${sku}`;
  const p = await VortexApi.json<{ id: number }>(await sellerApi.post('/seller/products', {
    name, description: 'Created by the tutorial API test.', category: 'Home', images: [image.id], price: 12, sku, stock: 9, status: 'published'
  }), 201);

  // Shopper view
  await page.goto(`/shop?q=${encodeURIComponent(sku)}`);
  await expect(page.getByTestId('product-card').filter({ hasText: name })).toBeVisible();

  // Seller view, in a second browser context signed in as seller_user
  const { token, user } = await sellerApi.login('seller_user', 'secret123');
  const ctx = await browser.newContext({ baseURL });
  await ctx.addInitScript(([t, u]) => {
    localStorage.setItem('shoplab.cookies', 'accepted');
    localStorage.setItem('shoplab.token', t);
    localStorage.setItem('shoplab.user', u);
  }, [token, JSON.stringify(user)]);
  const sellerPage = await ctx.newPage();
  await sellerPage.goto('/seller');
  const row = sellerPage.getByTestId('seller-product').filter({ hasText: name });
  await expect(row.getByTestId('seller-product-status')).toHaveText(/active/i);
  await ctx.close();

  await sellerApi.delete(`/seller/products/${p.id}`, { confirm: sku, permanent: true });
});
