import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** The shop page (/shop): search, filters, sorting and the product grid. */
export class HomePage extends BasePage {
  protected readonly path = '/shop';
  readonly search: Locator;
  readonly cards: Locator;
  readonly resultsCount: Locator;
  readonly sort: Locator;

  constructor(page: Page) {
    super(page);
    this.search = page.getByTestId('search');
    this.cards = page.getByTestId('product-card');
    this.resultsCount = page.getByTestId('results-count');
    this.sort = page.getByTestId('sort');
  }

  async searchFor(term: string): Promise<void> {
    await this.search.fill(term);
    await this.search.press('Enter');
    await expect(this.page).toHaveURL(new RegExp(`q=${encodeURIComponent(term)}`));
  }

  card(name: string | RegExp): Locator {
    return this.cards.filter({ has: this.page.getByTestId('product-name').filter({ hasText: name }) });
  }

  async openProduct(name: string | RegExp): Promise<void> {
    await this.card(name).getByTestId('product-name').click();
    await expect(this.page.getByTestId('product-title')).toBeVisible();
  }

  async filterInStock(): Promise<void> {
    await this.page.getByTestId('filter-in-stock').check();
  }

  async productNames(): Promise<string[]> {
    return this.cards.getByTestId('product-name').allInnerTexts();
  }
}
