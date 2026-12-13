// Parts 3, 6: login with a page object, data-driven negative cases, logout.
import { test, expect } from '../../fixtures/testFixtures';
import { TestData } from '../../utils/TestData';
import cases from '../../test-data/login-cases.json';

test.describe('login', () => {
  test.beforeEach(async ({ loginPage }) => { await loginPage.open(); });

  test('standard user signs in and out @smoke @cross-browser', async ({ loginPage, page }) => {
    const user = TestData.user('standard');
    await loginPage.login(user.username, user.password);
    await expect(page).toHaveURL(/\/shop/);
    await loginPage.expectSignedInAs(user.username);
    await loginPage.logout();
  });

  for (const c of cases) {
    test(`shows an error for ${c.title}`, async ({ loginPage, page }) => {
      await loginPage.login(c.username, c.password);
      await expect(loginPage.error).toContainText(c.error);
      await expect(page).toHaveURL(/\/login/);
    });
  }

  test('empty form shows field errors', async ({ loginPage, page }) => {
    await loginPage.submit.click();
    await expect(page.getByText(/required/i).first()).toBeVisible();
  });
});
