// Part 3: browser interactions on the UI Lab (/lab). Each widget lives in a card: data-testid="lab-<name>".
import { readFile } from 'node:fs/promises';
import { test, expect } from '../../fixtures/testFixtures';
import type { Page } from '@playwright/test';

const card = (page: Page, name: string) => page.getByTestId(`lab-${name}`);
test.beforeEach(async ({ page }) => { await page.goto('/lab'); });

test('alert, confirm and prompt dialogs', async ({ page }) => {
  const c = card(page, 'dialogs');
  page.once('dialog', async d => { expect(d.type()).toBe('alert'); await d.accept(); });
  await c.getByRole('button', { name: 'Alert' }).click();
  await expect(c.getByTestId('dialog-result')).toHaveText('Alert dismissed');

  page.once('dialog', d => d.dismiss());
  await c.getByRole('button', { name: 'Confirm' }).click();
  await expect(c.getByTestId('dialog-result')).toHaveText('Confirmed: Cancel');

  page.once('dialog', d => d.accept('Asha'));
  await c.getByRole('button', { name: 'Prompt' }).click();
  await expect(c.getByTestId('dialog-result')).toHaveText('Hello, Asha!');
});

test('nested iframes', async ({ page }) => {
  const outer = page.frameLocator('[data-testid="outer-frame"]');
  await outer.getByRole('button', { name: /Clicked 0 times/ }).click();
  await expect(outer.getByTestId('outer-counter')).toHaveText('Clicked 1 time');
  const inner = outer.frameLocator('[data-testid="inner-frame"]');
  await inner.getByLabel('Your name').fill('Asha');
  await inner.getByRole('button', { name: 'Greet' }).click();
  await expect(inner.getByTestId('inner-greeting')).toHaveText('Hello, Asha!');
});

test('a link that opens a new tab', async ({ page, context }) => {
  const tabPromise = context.waitForEvent('page');
  await card(page, 'windows').getByRole('link', { name: 'Open terms in new tab' }).click();
  const tab = await tabPromise;
  await tab.waitForLoadState();
  await expect(tab).toHaveTitle(/Terms of Service/);
  await tab.close();
});

test('popup window talks back to its opener', async ({ page }) => {
  const popupPromise = page.waitForEvent('popup');
  await card(page, 'windows').getByRole('button', { name: 'Open popup window' }).click();
  const popup = await popupPromise;
  await popup.getByLabel('Message').fill('Hi from the tutorial');
  await popup.getByRole('button', { name: /Send to opener/ }).click();
  await expect(page.getByTestId('popup-message')).toHaveText('Popup says: Hi from the tutorial');
});

test('hover menu, tooltip, double-click and right-click', async ({ page }) => {
  const c = card(page, 'mouse');
  await c.getByRole('button', { name: 'Hover me ▾' }).hover();
  await c.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(c.getByTestId('mouse-result')).toHaveText('Hover menu: Settings');

  await c.getByRole('button', { name: 'ⓘ Info' }).hover();
  await expect(c.getByRole('tooltip')).toHaveText('Tooltips only exist on hover');

  await c.getByTestId('dblclick-target').dblclick();
  await c.getByLabel('Edit text').fill('Playwright rocks');
  await c.getByLabel('Edit text').press('Enter');
  await expect(c.getByTestId('mouse-result')).toHaveText('Saved: Playwright rocks');

  await c.getByTestId('context-area').click({ button: 'right' });
  await page.getByTestId('context-menu').getByRole('menuitem', { name: 'Rename' }).click();
  await expect(c.getByTestId('mouse-result')).toHaveText('Context action: Rename');
});

test('drag and drop between kanban columns', async ({ page }) => {
  const c = card(page, 'dnd');
  await c.scrollIntoViewIfNeeded();
  await c.getByText('Automate login').dragTo(c.getByTestId('col-done'));
  await expect(c.getByTestId('col-done').getByTestId('task')).toHaveText(['Automate login']);
});

test('form controls: dropdown, radio, checkbox, slider', async ({ page }) => {
  const c = card(page, 'controls');
  await c.getByLabel('Skills (multi-select)').selectOption(['Playwright', 'Postman']);
  await c.getByRole('radio', { name: '3-5 yrs' }).check();
  await expect(c.getByRole('radio', { name: '3-5 yrs' })).toBeChecked();
  await c.getByRole('checkbox', { name: 'Cheese' }).check();
  await expect(c.getByRole('checkbox', { name: 'Cheese' })).toBeChecked();
  await c.getByRole('checkbox', { name: 'Cheese' }).uncheck();
  await expect(c.getByRole('checkbox', { name: 'Cheese' })).not.toBeChecked();
  await c.getByRole('slider').fill('75');
  await expect(c.getByTestId('range-value')).toHaveText('75');
});

test('keyboard: type character by character and use shortcuts', async ({ page }) => {
  const c = card(page, 'controls');
  const city = c.getByRole('combobox', { name: 'City (autocomplete)' });
  await city.pressSequentially('ja', { delay: 50 });
  await expect(c.getByRole('listbox', { name: 'City (autocomplete)' }).getByRole('option')).toHaveText(['Jamshedpur']);
  await city.press('ArrowDown');
  await city.press('Enter');
  await expect(city).toHaveValue('Jamshedpur');
});

test('upload files and download a generated file', async ({ page }) => {
  const c = card(page, 'files');
  await c.getByLabel('Choose files (multiple)').setInputFiles([
    { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') },
    { name: 'b.csv', mimeType: 'text/csv', buffer: Buffer.from('x,y\n1,2') }
  ]);
  await expect(c.getByTestId('uploaded-file')).toHaveText(['a.txt — 5 bytes', 'b.csv — 7 bytes']);

  const downloadPromise = page.waitForEvent('download');
  await c.getByRole('button', { name: '⬇ products.csv' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('products.csv');
  const firstLine = (await readFile(await download.path(), 'utf8')).split('\n')[0];
  expect(firstLine).toBe('id,name,category,price,stock');
});
