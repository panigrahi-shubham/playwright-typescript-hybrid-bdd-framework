// Part 5/9: device emulation. Runs in the "mobile" project (Pixel 7).
import { test, expect } from '../../fixtures/testFixtures';

test('the bottom tab bar replaces the header links on a phone', async ({ page, isMobile }) => {
  expect(isMobile).toBe(true);
  await page.goto('/shop');
  await expect(page.getByTestId('tab-bar')).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width); // no horizontal scroll
});
