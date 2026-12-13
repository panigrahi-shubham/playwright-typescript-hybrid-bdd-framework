// Part 3 assignment: add to cart, update quantity, remove. Each test gets a fresh shopper.
import { test, expect } from '../../fixtures/testFixtures';
import { ProductPage } from '../../pages/ProductPage';
import { CartPage } from '../../pages/CartPage';

test('add, update quantity and remove @smoke', async ({ shopperPage }) => {
  const product = new ProductPage(shopperPage);
  const cart = new CartPage(shopperPage);

  await product.openById(8);
  await product.add();
  await product.expectCartCount(1);

  await cart.open();
  await expect(cart.item('LED Desk Lamp')).toBeVisible();
  await cart.increase('LED Desk Lamp');
  await cart.expectQuantity('LED Desk Lamp', 2);
  await cart.expectCartCount(2);

  await cart.remove('LED Desk Lamp');
  await expect(cart.empty).toBeVisible();
  await cart.expectCartCount(0);
});

test('API setup, UI check: a cart seeded through the API shows in the browser', async ({ shopperApi, shopperPage }) => {
  await shopperApi.addToCart(8, 3);
  const cart = new CartPage(shopperPage);
  await cart.open();
  await cart.expectQuantity('LED Desk Lamp', 3);
  await expect(cart.subtotal).toHaveText('$116.97');
});
