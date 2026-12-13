// Part 7 assignment: create a product through the API, check it, update it, delete it, restore it.
import { test, expect } from '../../fixtures/testFixtures';
import { VortexApi } from '../../utils/VortexApi';
import { TestData } from '../../utils/TestData';

interface SellerProduct { id: number; name: string; sku: string; price: number; status: string; sellerId: string }

test('seller product lifecycle: create → read → update → delete → restore', async ({ sellerApi, request }) => {
  const image = await sellerApi.upload('cover.png', TestData.tinyPng());
  const sku = TestData.uniqueSku();
  const created = await VortexApi.json<SellerProduct>(await sellerApi.post('/seller/products', {
    name: `Tutorial Desk Mat ${sku}`, description: 'A felt desk mat for the tutorial.', category: 'Home',
    images: [image.id], price: 25, sku, stock: 20, status: 'published'
  }), 201);
  expect(created).toMatchObject({ status: 'published', sellerId: 'seller_user', price: 25 });

  // The public catalog sees it (no token needed).
  const pub = await request.get(`/api/products/${created.id}`);
  expect(pub.status()).toBe(200);

  const updated = await VortexApi.json<SellerProduct>(await sellerApi.patch(`/seller/products/${created.id}`, { price: 19.5 }));
  expect(updated.price).toBe(19.5);

  const del = await VortexApi.json<{ status: string }>(await sellerApi.delete(`/seller/products/${created.id}`, { confirm: sku }));
  expect(del.status).toBe('trash');
  expect((await request.get(`/api/products/${created.id}`)).status()).toBe(404);

  const restored = await VortexApi.json<SellerProduct>(await sellerApi.post(`/seller/products/${created.id}/restore`));
  expect(restored.status).toBe('published');

  // Teardown: leave nothing behind.
  await sellerApi.delete(`/seller/products/${created.id}`, { confirm: sku, permanent: true });
});

test('negative: validation errors, wrong confirmation, another seller is 403', async ({ sellerApi, playwright, baseURL }) => {
  const bad = await sellerApi.post('/seller/products', { name: 'ab', status: 'published' });
  expect(bad.status()).toBe(422);
  const body = await bad.json();
  expect(Object.keys(body.fields)).toEqual(expect.arrayContaining(['name', 'description', 'category', 'images', 'price', 'sku']));

  const sku = TestData.uniqueSku();
  const draft = await VortexApi.json<SellerProduct>(await sellerApi.post('/seller/products', { name: `Draft ${sku}`, sku, status: 'draft' }), 201);
  expect((await sellerApi.delete(`/seller/products/${draft.id}`, { confirm: 'WRONG' })).status()).toBe(422);

  const ctx = await playwright.request.newContext({ baseURL });
  const other = new VortexApi(ctx);
  await other.login('seller_two', 'secret123');
  const res = await other.patch(`/seller/products/${draft.id}`, { price: 1 });
  expect(res.status()).toBe(403);
  expect((await res.json()).code).toBe('not_owner');
  await ctx.dispose();
  await sellerApi.delete(`/seller/products/${draft.id}`, { confirm: sku, permanent: true });
});
