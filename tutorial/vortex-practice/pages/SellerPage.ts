import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** /seller: the seller dashboard (sign in as seller_user). */
export class SellerPage extends BasePage {
  protected readonly path = '/seller';
  readonly products: Locator;
  readonly search: Locator;

  constructor(page: Page) {
    super(page);
    this.products = page.getByTestId('seller-product');
    this.search = page.getByTestId('seller-search');
  }

  row(name: string): Locator {
    return this.products.filter({ hasText: name });
  }

  async expectStatus(name: string, status: RegExp | string): Promise<void> {
    await expect(this.row(name).getByTestId('seller-product-status')).toHaveText(status);
  }
}
