import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  protected readonly path = '/cart';
  readonly items: Locator;
  readonly subtotal: Locator;
  readonly total: Locator;
  readonly empty: Locator;
  readonly checkout: Locator;

  constructor(page: Page) {
    super(page);
    this.items = page.getByTestId('cart-item');
    this.subtotal = page.getByTestId('subtotal');
    this.total = page.getByTestId('total');
    this.empty = page.getByTestId('cart-empty');
    this.checkout = page.getByTestId('checkout-btn');
  }

  item(name: string): Locator {
    return this.items.filter({ hasText: name });
  }

  async increase(name: string): Promise<void> {
    await this.item(name).getByTestId('qty-increase').click();
  }

  async remove(name: string): Promise<void> {
    await this.item(name).getByTestId('remove-item').click();
  }

  async expectQuantity(name: string, qty: number): Promise<void> {
    await expect(this.item(name).getByTestId('qty-input')).toHaveValue(String(qty));
  }
}
