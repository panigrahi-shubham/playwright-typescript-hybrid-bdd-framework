// Part 6/7: a full checkout. Cart is prepared through the API (fast), the checkout is done in the UI.
import { test, expect } from '../../fixtures/testFixtures';

const ADDRESS = { fullName: 'Asha Tester', phone: '9876543210', line1: 'Flat 12, Main Road', city: 'Hyderabad', state: 'Telangana', zip: '500081' };
const CARD = { number: '4242 4242 4242 4242', expiry: '12/30', cvv: '123', name: 'Asha Tester' };

test('checkout with the success test card places an order @smoke', async ({ shopperApi, shopperPage: page }) => {
  await shopperApi.addToCart(8, 1);
  await page.goto('/checkout');

  const field = (label: string) => page.getByLabel(label, { exact: true });
  await field('Full name').fill(ADDRESS.fullName);
  await field('Phone').fill(ADDRESS.phone);
  await field('Address line 1').fill(ADDRESS.line1);
  await field('City').fill(ADDRESS.city);
  await field('Country').selectOption({ label: 'India' });
  await field('State / region').selectOption(ADDRESS.state);
  await field('Postal code').fill(ADDRESS.zip);
  await page.getByRole('button', { name: 'Continue to delivery' }).click();
  await expect(page).toHaveURL(/\/checkout\/delivery$/);

  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await field('Card number').fill(CARD.number);
  await field('Expiry (MM/YY)').fill(CARD.expiry);
  await field('CVV').fill(CARD.cvv);
  await field('Name on card').fill(CARD.name);
  await page.getByRole('button', { name: 'Review order' }).click();
  await expect(page).toHaveURL(/\/checkout\/review$/);

  await page.getByRole('checkbox', { name: /I agree to the terms of sale/ }).check();
  const orderCall = page.waitForResponse(r => r.url().endsWith('/api/checkout') && r.request().method() === 'POST');
  await page.getByRole('button', { name: /Place order/ }).click();
  const order = await (await orderCall).json();

  await expect(page.getByTestId('order-confirmation')).toBeVisible();
  await expect(page.getByTestId('order-id')).toContainText(order.id);

  // Verify the same order through the API: UI + API hybrid check.
  const orders = await (await shopperApi.get('/orders')).json();
  expect(orders.map((o: { id: string }) => o.id)).toContain(order.id);
});

test('a declined card shows a payment error and places no order', async ({ shopperApi, shopperPage: page }) => {
  await shopperApi.addToCart(8, 1);
  await page.goto('/checkout');
  const field = (label: string) => page.getByLabel(label, { exact: true });
  await field('Full name').fill(ADDRESS.fullName);
  await field('Phone').fill(ADDRESS.phone);
  await field('Address line 1').fill(ADDRESS.line1);
  await field('City').fill(ADDRESS.city);
  await field('Country').selectOption({ label: 'India' });
  await field('State / region').selectOption(ADDRESS.state);
  await field('Postal code').fill(ADDRESS.zip);
  await page.getByRole('button', { name: 'Continue to delivery' }).click();
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await field('Card number').fill('4000 0000 0000 0002');
  await field('Expiry (MM/YY)').fill(CARD.expiry);
  await field('CVV').fill(CARD.cvv);
  await field('Name on card').fill(CARD.name);
  await page.getByRole('button', { name: 'Review order' }).click();
  await page.getByRole('checkbox', { name: /I agree to the terms of sale/ }).check();
  await page.getByRole('button', { name: /Place order/ }).click();
  await expect(page.getByTestId('payment-error')).toContainText(/declined/i);
  expect(await (await shopperApi.get('/orders')).json()).toHaveLength(0);
});
