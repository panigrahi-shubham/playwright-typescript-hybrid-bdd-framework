// Part 9: accessibility, visual regression and a simple performance budget.
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../../fixtures/testFixtures';

// Practice: run the same scan on /product/8. It reports "label-content-name-mismatch": find the element and explain why.
test('the login page has no WCAG 2.1 AA violations', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByTestId('login-form')).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).include('main').analyze();
  expect(results.violations.map(v => v.id)).toEqual([]);
});

test('the product page loads within the budget', async ({ page }) => {
  await page.goto('/product/8');
  await expect(page.getByTestId('product-title')).toBeVisible();
  const nav = await page.evaluate(() => {
    const t = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    return { domContentLoaded: t.domContentLoadedEventEnd - t.startTime, load: t.loadEventEnd - t.startTime };
  });
  expect(nav.domContentLoaded).toBeLessThan(3_000);
});

test('visual: the product detail block looks the same @visual', async ({ page }) => {
  test.skip(!process.env.VISUAL, 'Run with VISUAL=1; create baselines first with --update-snapshots');
  await page.goto('/product/8');
  await expect(page.getByTestId('product-detail')).toHaveScreenshot('product-8-detail.png', { maxDiffPixelRatio: 0.01 });
});
