import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { HomePage } from '../pages/HomePage';
import { ProductPage } from '../pages/ProductPage';
import { CartPage } from '../pages/CartPage';
import { SellerPage } from '../pages/SellerPage';
import { VortexApi } from '../utils/VortexApi';
import { Logger } from '../utils/Logger';
import { TestData } from '../utils/TestData';
import { env } from '../config/environment';

type Fixtures = {
  log: Logger;
  loginPage: LoginPage;
  homePage: HomePage;
  productPage: ProductPage;
  cartPage: CartPage;
  sellerPage: SellerPage;
  /** API client signed in as a brand-new shopper (registered for this test only). */
  shopperApi: VortexApi;
  /** Browser page signed in as that same new shopper. */
  shopperPage: import('@playwright/test').Page;
  /** API client signed in as seller_user. */
  sellerApi: VortexApi;
};

export const test = base.extend<Fixtures>({
  // Hide the cookie banner for every page: it would cover buttons.
  page: async ({ page }, use) => {
    await page.addInitScript(() => localStorage.setItem('shoplab.cookies', 'accepted'));
    await use(page);
  },
  log: async ({}, use, testInfo) => { await use(new Logger(testInfo.title)); },
  loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
  homePage: async ({ page }, use) => { await use(new HomePage(page)); },
  productPage: async ({ page }, use) => { await use(new ProductPage(page)); },
  cartPage: async ({ page }, use) => { await use(new CartPage(page)); },
  sellerPage: async ({ page }, use) => { await use(new SellerPage(page)); },

  shopperApi: async ({ playwright, baseURL }, use, testInfo) => {
    const ctx = await playwright.request.newContext({ baseURL });
    const api = new VortexApi(ctx);
    const username = TestData.uniqueUsername();
    const password = 'Playwright123';
    await VortexApi.json(await api.post('/register', {
      username, email: `${username}@example.test`, name: 'Tutorial Shopper', password, confirmPassword: password, acceptTerms: true
    }), 201);
    await api.login(username, password);
    testInfo.annotations.push({ type: 'shopper', description: username });
    await use(api);
    await ctx.dispose(); // teardown: runs after the test, even if it failed
  },

  shopperPage: async ({ browser, baseURL, shopperApi }, use) => {
    const me = await VortexApi.json<{ username: string }>(await shopperApi.get('/me'));
    const token = (shopperApi as unknown as { token: string }).token;
    const context = await browser.newContext({ baseURL });
    await context.addInitScript(([t, u]) => {
      localStorage.setItem('shoplab.cookies', 'accepted');
      localStorage.setItem('shoplab.token', t);
      localStorage.setItem('shoplab.user', u);
    }, [token, JSON.stringify(me)]);
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  sellerApi: async ({ playwright, baseURL }, use) => {
    const ctx = await playwright.request.newContext({ baseURL });
    const api = new VortexApi(ctx);
    await api.login('seller_user', env.password);
    await use(api);
    await ctx.dispose();
  }
});

export { expect };
