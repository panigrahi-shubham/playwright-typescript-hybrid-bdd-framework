import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductPage extends BasePage {
  protected path = '/product';
  readonly title: Locator;
  readonly price: Locator;
  readonly qty: Locator;
  readonly addToCart: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.getByTestId('product-title');
    this.price = page.getByTestId('product-detail').getByTestId('product-price');
    this.qty = page.getByTestId('qty-input');
    this.addToCart = page.getByTestId('product-detail').getByTestId('add-to-cart');
  }

  async openById(id: number): Promise<void> {
    this.path = `/product/${id}`;
    await this.open();
    await expect(this.title).toBeVisible();
  }

  async add(quantity = 1): Promise<void> {
    if (quantity > 1) await this.qty.fill(String(quantity));
    await this.addToCart.click();
  }
}
