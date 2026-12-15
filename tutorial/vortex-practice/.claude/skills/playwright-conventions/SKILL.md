---
name: playwright-conventions
description: House rules for Playwright TypeScript tests in the Vortex practice framework - imports, fixtures, page objects, locators, assertions, tags and Xray annotations. Use whenever writing or reviewing a spec.
---
# Playwright conventions (Vortex practice framework)

- Import `test`, `expect` from `fixtures/testFixtures` (relative path), never directly from `@playwright/test` in UI tests.
- Use fixtures for pages and data: `loginPage`, `homePage`, `productPage`, `cartPage`, `sellerPage`, `shopperApi`, `shopperPage`, `sellerApi`, `request`.
- Locators live in `pages/`. Priority: `getByRole` with name → `getByLabel` → `getByTestId` (attribute `data-testid`) → CSS only as a last resort. Scope inside containers; no `nth()` to pick business items.
- Assertions: web-first (`await expect(locator).toHaveText(…)`). No `waitForTimeout`, no `force: true`, no `test.only`, no `innerText()` followed by `toBe`.
- Data: unique values from `utils/TestData.ts`; create through the API; delete what you create.
- Titles describe behaviour. Generated tests start with `[TC-n]`.
- Tags: `@smoke` for P1 flows, `@<STORY-KEY>` for traceability, `@cross-browser` for flows to run on Firefox and WebKit.
- Xray: `annotation: [{ type: 'test_key', description: 'PROJ-123' }, { type: 'requirements', description: 'PROJ-45' }]`. The pipeline config's JUnit reporter (`embedAnnotationsAsProperties: true`) turns them into properties Xray reads.
- Check with `npx tsc --noEmit` and run the spec before calling it done.

See `tests/ui/search.spec.ts` and `tests/ui/checkout.spec.ts` for the style.
