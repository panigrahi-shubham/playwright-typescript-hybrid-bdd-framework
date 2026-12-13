import { expect, type Locator, type Page } from '@playwright/test';

/** Part 6: what every page of the site has in common (header, user menu, toasts). */
export abstract class BasePage {
  /** The route this page object opens, e.g. '/shop'. */
  protected abstract readonly path: string;

  readonly cartBadge: Locator;
  readonly userMenu: Locator;
  readonly toasts: Locator;

  constructor(protected readonly page: Page) {
    this.cartBadge = page.getByTestId('cart-badge');
    this.userMenu = page.getByTestId('user-menu');
    this.toasts = page.getByTestId('toasts');
  }

  async open(query = ''): Promise<this> {
    await this.page.goto(this.path + query);
    return this;
  }

  async expectCartCount(count: number): Promise<void> {
    await expect(this.cartBadge).toHaveText(String(count));
  }

  async logout(): Promise<void> {
    const logout = this.page.getByTestId('logout');
    // The menu may already be open (e.g. after checking who is signed in): only open it if needed.
    if (!(await logout.isVisible())) await this.userMenu.click();
    await logout.click();
    await expect(this.page.getByTestId('nav-login')).toBeVisible();
  }
}
