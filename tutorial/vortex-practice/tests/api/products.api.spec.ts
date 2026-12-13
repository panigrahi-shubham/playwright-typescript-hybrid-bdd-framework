// Part 7: API testing with APIRequestContext: GET with query params, schema checks, negative cases.
import { test, expect } from '@playwright/test';
import { VortexApi } from '../../utils/VortexApi';
import { ProductListSchema, ErrorSchema } from '../../utils/schemas';

test('GET /api/products returns a valid, paginated list @smoke', async ({ request }) => {
  const res = await request.get('/api/products', { params: { category: 'Books', limit: 5 } });
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('application/json');
  const body = ProductListSchema.parse(await res.json()); // throws with a clear message if the shape is wrong
  expect(body.items).toHaveLength(5);
  for (const p of body.items) expect(p.category).toBe('Books');
});

test('search is case-insensitive', async ({ request }) => {
  const lower = await (await request.get('/api/products', { params: { q: 'lamp' } })).json();
  const upper = await (await request.get('/api/products', { params: { q: 'LAMP' } })).json();
  expect(upper.total).toBe(lower.total);
});

test('an unknown product is 404 with an error body', async ({ request }) => {
  const res = await request.get('/api/products/999999');
  expect(res.status()).toBe(404);
  ErrorSchema.parse(await res.json());
});

test.describe('auth', () => {
  test('login returns a token that unlocks /api/me', async ({ request }) => {
    const api = new VortexApi(request);
    const { user } = await api.login('standard_user', 'secret123');
    expect(user.username).toBe('standard_user');
    const me = await VortexApi.json<{ username: string }>(await api.get('/me'));
    expect(me.username).toBe('standard_user');
  });

  test('without a token /api/me is 401', async ({ request }) => {
    expect((await request.get('/api/me')).status()).toBe(401);
  });

  test('wrong password is 401, missing fields are 422', async ({ request }) => {
    expect((await request.post('/api/login', { data: { username: 'standard_user', password: 'x' } })).status()).toBe(401);
    expect((await request.post('/api/login', { data: {} })).status()).toBe(422);
  });
});
