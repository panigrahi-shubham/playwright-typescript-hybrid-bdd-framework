import { chromium, type Browser } from '@playwright/test';
import { env } from '../config/environment';

/** One shared browser for all tool calls (session management). Closed when the server exits. */
let browser: Browser | undefined;
export async function getBrowser(): Promise<Browser> {
  browser ??= await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined });
  return browser;
}
export async function closeBrowser(): Promise<void> {
  await browser?.close();
  browser = undefined;
}

/** Only pages on the site under test may be opened: a tool must not become a general web fetcher. */
export function resolveSiteUrl(path: string): string {
  const url = new URL(path, env.baseURL);
  if (url.origin !== new URL(env.baseURL).origin) throw new Error(`Refusing to open ${url.origin}: only ${env.baseURL} is allowed`);
  return url.toString();
}

export interface PageVisit {
  url: string; title: string; snapshot: string;
  consoleErrors: string[]; failedRequests: { method: string; url: string; status: number | string }[];
  screenshot: Buffer;
}

/** Opens a page in a fresh context and records what a tester would look at. */
export async function visit(path: string): Promise<PageVisit> {
  const context = await (await getBrowser()).newContext({ baseURL: env.baseURL });
  await context.addInitScript(() => localStorage.setItem('shoplab.cookies', 'accepted'));
  const page = await context.newPage();
  const consoleErrors: string[] = [];
  const failedRequests: PageVisit['failedRequests'] = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => consoleErrors.push(`Uncaught: ${e.message}`));
  page.on('requestfailed', r => failedRequests.push({ method: r.method(), url: r.url(), status: r.failure()?.errorText ?? 'failed' }));
  page.on('response', r => { if (r.status() >= 400) failedRequests.push({ method: r.request().method(), url: r.url(), status: r.status() }); });
  try {
    await page.goto(resolveSiteUrl(path));
    await page.waitForLoadState('networkidle');
    return {
      url: page.url(), title: await page.title(),
      snapshot: await page.locator('body').ariaSnapshot(),
      consoleErrors, failedRequests,
      screenshot: await page.screenshot()
    };
  } finally {
    await context.close();
  }
}
