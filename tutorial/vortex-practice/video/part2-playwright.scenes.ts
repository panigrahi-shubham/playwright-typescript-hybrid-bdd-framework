// The scenes of the Part 2 (Playwright for beginners) video. Text follows tutorial/src/02-playwright-beginner.md
// and the practice project (playwright.config.ts, tests/ui/first.spec.ts, fixtures/global-setup.ts).
// Each caption is narration; elements appear with the caption number given in a(at, delay, animation).
import { a, out, code, ic, type Scene, type VideoMeta } from './kit';

export const meta: VideoMeta = {
  name: 'part2-playwright', brand: 'Part 2',
  title: 'Playwright for beginners — Part 2 of the Playwright + TypeScript practice book'
};

const card = (at: number, d: number, inner: string, extra = '', kind: 'up' | 'pop' | 'left' | 'right' = 'up') =>
  `<div class="card ${extra}" ${a(at, d, kind)}>${inner}</div>`;

/** A callout that shows during caption `at` only, all in the same place. */
const callout = (at: number, next: number | null, inner: string, style: string, tone = 'binfo') =>
  `<div class="card ${tone}" style="position:absolute;${style}" ${a(at, 0.3, 'right')}${next === null ? '' : out(next)}>${inner}</div>`;

const dots = `<div style="padding:12px 18px;background:#13263c;display:flex;gap:8px;align-items:center">${['#ff5f57', '#febc2e', '#28c840']
  .map(c => `<span style="width:14px;height:14px;border-radius:50%;background:${c}"></span>`).join('')}`;

/** A terminal window; each line is [html, caption, delay]. */
const term = (lines: [string, number, number][], style: string, at: number, d = 0.2, size = 21) =>
  `<div class="card" style="padding:0;overflow:hidden;${style}" ${a(at, d, 'pop')}>${dots}</div>
    <div class="mono" style="font-size:${size}px;line-height:1.7;padding:18px 24px;white-space:pre">${lines
      .map(([h, k, t]) => `<span ${a(k, t, 'fade')} style="display:block">${h || '&nbsp;'}</span>`).join('')}</div></div>`;

export const scenes: Scene[] = [
  // ───────────────────────────── intro
  {
    section: '', title: 'Playwright for beginners', intro: true,
    captions: [
      'Welcome to Part 2 of the Playwright + TypeScript practice book: Playwright for beginners. In Part 1 you learned the language. Now we use it to drive a real browser.',
      'By the end of this video you will know what Playwright really is, how a project is configured, how to write and run your first tests, and what happens behind the scenes.',
      'Every example runs against the Vortex QA practice shop, and every file you see is in the vortex-practice folder. Keep it open and try things as we go.'
    ],
    html: `<div class="intro" style="top:-40px">
      <div class="pwlogo" ${a(0, 0.1, 'pop', 0.8)}><span>▶</span></div>
      <div class="kicker" style="margin-top:46px" ${a(0, 0.5)}>Playwright + TypeScript practice book · Chapter 3</div>
      <h1 style="margin-top:22px" ${a(0, 0.75)}>Playwright <span>for beginners</span></h1>
      <div class="sub" style="margin-top:26px" ${a(0, 1.1)}>Part 2: from install to your first passing tests, and what happens when you press run.</div>
      <div style="display:flex;gap:16px;margin-top:40px;flex-wrap:wrap">
        ${['auto-waiting', 'contexts', 'config', 'first tests', 'hooks', 'codegen', 'UI mode', 'the run, step by step'].map((t, i) => `<span class="pill" ${a(1, 0.4 + i * 0.35, 'pop')}>${t}</span>`).join('')}
      </div></div>`
  },

  // ───────────────────────────── roadmap
  {
    section: 'Map', title: 'What this part covers',
    captions: [
      'Here is the route. We start with what Playwright is and why testers like it: auto-waiting, isolation and web-first assertions.',
      'Then we install it and read the configuration line by line, write and run the first tests, learn hooks, and try codegen, the inspector and UI mode.',
      'We finish with what happens when you run a test, from loading the config down to a single click, plus a practice task and interview questions.'
    ],
    html: `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px">
      ${[['2.1', 'What Playwright is'], ['2.1', 'Contexts and auto-waiting'], ['2.1', 'Web-first assertions'], ['2.1', 'vs Selenium and Cypress'],
         ['2.2', 'Install and config'], ['2.3', 'Your first tests'], ['2.4', 'Hooks'], ['2.5', 'Codegen, inspector, UI mode'],
         ['2.6', 'A smoke suite'], ['2.8', 'What a run does'], ['2.8', 'Inside one click'], ['2.7', 'Practice and interview']]
        .map(([n, t], i) => `<div class="card" style="padding:18px 22px" ${a(i < 4 ? 0 : i < 8 ? 1 : 2, (i % 4) * 0.45 + 0.3, 'pop')}>
          <div class="mono info" style="font-size:22px;font-weight:700">${n}</div><div style="font-size:25px;margin-top:6px">${t}</div></div>`).join('')}
    </div>`
  },

  // ───────────────────────────── 2.1 library vs runner
  {
    section: '2.1', title: 'What Playwright is: a library and a test runner',
    captions: [
      'First question: what exactly is Playwright? It is really two things that work together, and interviewers love to ask about the difference.',
      'The first is the Playwright library, from Microsoft. It launches real browsers and drives them: open a page, click, type, read text.',
      'It talks to each browser through the browser’s own debugging protocol, over one fast connection. That works for Chromium, Firefox and WebKit, the engine behind Safari.',
      'The second is <b>Playwright Test</b>, the package <b>@playwright/test</b>. It is the test runner: it finds your spec files, runs them in parallel and gives every test a clean browser.',
      'It also retries failed tests, keeps screenshots, videos and traces, and writes reports. For scripts you can use the library alone. For tests, you always use the runner.'
    ],
    html: `
      <div class="card" style="position:absolute;left:0;top:200px;width:250px;text-align:center" ${a(0, 0.4, 'pop')}>
        <div class="label">your tests</div><div class="mono" style="font-size:24px;margin-top:8px">*.spec.ts</div></div>
      <div class="arrow" style="left:262px;top:250px;width:60px" ${a(3, 0.2, 'grow')}></div>
      <div class="card bwarn" style="position:absolute;left:340px;top:60px;width:430px" ${a(3, 0.5, 'pop')}>
        <div class="label warn">@playwright/test</div><div style="font-size:30px;font-weight:700;margin-top:6px">Playwright Test</div>
        <div class="muted" style="font-size:21px">the test runner</div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px">
          ${['finds tests', 'parallel workers', 'fresh browser per test', 'retries', 'screenshots · traces', 'reports']
            .map((t, i) => `<span class="pill" style="font-size:18px;padding:7px 14px" ${a(i < 3 ? 3 : 4, 1 + (i % 3) * 0.4, 'pop')}>${t}</span>`).join('')}
        </div></div>
      <div class="arrow" style="left:782px;top:250px;width:60px" ${a(1, 0.9, 'grow')}></div>
      <div class="card binfo" style="position:absolute;left:860px;top:150px;width:340px" ${a(1, 0.3, 'pop')}>
        <div class="label info">playwright</div><div style="font-size:30px;font-weight:700;margin-top:6px">the library</div>
        <div class="muted" style="font-size:21px;margin-top:4px">launch · goto · click · fill · read text</div></div>
      <div class="arrow" style="left:1212px;top:250px;width:70px" ${a(2, 0.2, 'grow')}></div>
      <div class="note blue" style="left:1170px;top:300px" ${a(2, 0.6, 'pop')}>debugging protocol</div>
      ${[['Chromium', 'Chrome · Edge'], ['Firefox', 'Gecko engine'], ['WebKit', 'the engine behind Safari']]
        .map(([n, s], i) => `<div class="card bgood" style="position:absolute;left:1300px;top:${40 + i * 150}px;width:380px" ${a(2, 0.9 + i * 0.45, 'right')}>
          <div style="font-size:28px;font-weight:700">${n}</div><div class="muted" style="font-size:21px">${s}</div></div>`).join('')}`
  },

  // ───────────────────────────── 2.1 browser, context, page
  {
    section: '2.1', title: 'Isolation: browser, context and page',
    captions: [
      'Next, isolation: the reason Playwright tests don’t step on each other. There are three levels: the browser, the browser context and the page.',
      'The browser is one running program, like Chromium. Starting it takes a second or two, so Playwright starts it once per worker and reuses it.',
      'Inside it, a browser context is like a brand-new incognito profile, with its own cookies, localStorage, cache and permissions. Creating one takes only milliseconds.',
      'A page is one tab inside a context. The <b>page</b> fixture your test receives is a fresh tab in a fresh context, made just for that test.',
      'So a test that signs in, or fills a cart, leaves nothing behind for the next test. Tests can run in any order, and in parallel, without sharing state.'
    ],
    html: `
      <div class="card" style="position:absolute;left:0;top:0;width:1080px;height:600px;border-width:2px" ${a(1, 0.2, 'pop')}>
        <div class="label">browser · one process per worker</div><div style="font-size:30px;font-weight:700;margin-top:4px">Chromium</div></div>
      ${['Test A', 'Test B', 'Test C'].map((t, i) => `
        <div class="card binfo" style="position:absolute;left:${30 + i * 345}px;top:110px;width:325px;height:460px;background:rgba(20,44,70,.95)" ${a(2, 0.4 + i * 0.5, 'pop')}>
          <div class="label info">context · ${t}</div>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px">
            ${['cookies', 'localStorage', 'cache'].map(x => `<span class="mono muted" style="font-size:19px">▪ ${x}</span>`).join('')}</div>
          <div class="card bgood" style="position:absolute;left:20px;right:20px;bottom:20px;height:170px;padding:0;overflow:hidden" ${a(3, 0.4 + i * 0.4, 'up')}>
            <div style="padding:8px 14px;background:#13263c;font-size:17px" class="mono">page · tab</div>
            <div style="padding:14px;font-size:20px">${['signed in as standard_user', 'cart: 2 items', 'empty cart, signed out'][i]}</div></div>
        </div>`).join('')}
      <div class="col" style="position:absolute;left:1120px;top:0;width:560px;gap:18px">
        ${card(2, 2.2, `<h4 class="info">new context ≈ milliseconds</h4><p>A new browser takes seconds. That is why Playwright makes a context, not a browser, per test.</p>`, 'binfo')}
        ${card(4, 0.3, `<h4 class="good">nothing leaks</h4><p>Test B can’t see Test A’s sign-in or cart. Run in any order, in parallel.</p>`, 'bgood')}
      </div>`
  },

  // ───────────────────────────── 2.1 auto-waiting
  {
    section: '2.1', title: 'Auto-waiting: no more sleeps',
    captions: [
      'Auto-waiting is Playwright’s best-known feature. Before it clicks, it waits until the element is ready, so you almost never write a sleep.',
      'It checks five things. The element is attached to the page, and it is visible: not hidden, and not zero size.',
      'It is stable, meaning it has stopped moving or animating, and it is enabled: not a disabled button.',
      'And it receives events: nothing else covers it. Here a cookie banner sits on top of the button, so Playwright keeps waiting until the banner is gone.',
      'Then it clicks. If the checks still fail when the timeout ends, the error names the problem, for example which element intercepts pointer events.',
      'Compare that with a fixed sleep of three seconds: too long when the app is fast, too short when it is slow. Auto-waiting waits exactly as long as needed.'
    ],
    html: `
      <div class="card" style="position:absolute;left:0;top:10px;width:760px;height:560px;padding:0;overflow:hidden" ${a(0, 0.3, 'pop')}>
        ${dots}<span class="mono muted" style="font-size:18px;margin-left:16px">localhost:3000/product/8</span></div>
        <div style="padding:34px 40px">
          <div class="label">product</div>
          <div style="font-size:40px;font-weight:700;margin-top:8px">LED Desk Lamp</div>
          <div class="mono good" style="font-size:32px;margin-top:10px">$38.99</div>
          <div style="margin-top:40px;position:relative;width:300px">
            <div style="background:#3178c6;border-radius:12px;padding:18px 0;text-align:center;font-size:26px;font-weight:700">Add to cart</div>
            <div style="position:absolute;left:50%;top:50%;width:80px;height:80px;margin:-40px 0 0 -40px;border-radius:50%;border:4px solid #f2cc60" ${a(4, 0.3, 'pop')}></div>
          </div>
          <div class="pill good" style="margin-top:30px" ${a(4, 0.9, 'up')}>✓ Added to cart · badge 1</div>
        </div>
        <div style="position:absolute;left:0;right:0;bottom:120px;background:#1d3550;border-top:2px solid #f2cc60;padding:26px 40px;display:flex;align-items:center;gap:30px;height:200px" ${a(0, 0.9, 'up')}${out(3, 2.4)}>
          <div style="font-size:24px;flex:1">We use cookies to improve the shop.</div>
          <div style="background:#f2cc60;color:#0b1624;border-radius:10px;padding:12px 24px;font-weight:700;font-size:22px">Accept</div></div>
      </div>
      <div style="position:absolute;left:830px;top:10px;width:850px;display:flex;flex-direction:column;gap:12px">
        ${[['attached', 'it is in the page (DOM)', 1, 0.6], ['visible', 'not hidden, not zero size', 1, 2.0], ['stable', 'not moving or animating', 2, 0.5], ['enabled', 'not a disabled button', 2, 2.2], ['receives events', 'nothing covers it', 3, 0.6]]
          .map(([t, s, k, d], i) => `<div class="card" style="position:relative;display:flex;align-items:center;gap:18px;padding:14px 22px" ${a(k as number, d as number, 'right')}>
            <span class="check ${i === 4 ? 'no' : 'ok'}" ${i === 4 ? out(3, 2.6) : ''}>${i === 4 ? '…' : '✓'}</span>
            ${i === 4 ? `<span class="check ok" style="position:absolute;left:22px" ${a(3, 2.8, 'pop')}>✓</span>` : ''}
            <span style="font-size:26px;font-weight:700;width:230px">${t}</span><span class="muted" style="font-size:22px">${s}</span></div>`).join('')}
      </div>
      <div class="card bbad" style="position:absolute;left:830px;top:440px;width:850px;display:flex;gap:30px;align-items:center" ${a(5, 0.4, 'up')}>
        <div class="mono bad" style="font-size:24px;white-space:nowrap">waitForTimeout(3000)</div>
        <div style="font-size:22px;color:#c8d6e5">too slow when the app is fast, flaky when it is slow</div></div>`
  },

  // ───────────────────────────── 2.1 web-first assertions
  {
    section: '2.1', title: 'Web-first assertions retry',
    captions: [
      'The second big feature is web-first assertions. You give expect a locator, and Playwright checks it again and again until it passes or the timeout runs out.',
      'Here the cart badge still shows 0 right after the click, because the app is updating. The assertion simply checks again a few milliseconds later.',
      'After about one second the badge says 1. The assertion passes and the test moves on. Our config gives each assertion up to 5 seconds.',
      'The second version reads the text once with <b>textContent</b>, then compares a plain string. If the app is slow by even a moment, it fails: a flaky test.',
      'So the rule is: <b>await expect</b> on a locator, not expect on an awaited value. And remember the await. Without it, the check never really runs.'
    ],
    html: `
      ${code(["// ✓ web-first: retries until it passes or 5 s pass", "await expect(page.getByTestId('cart-badge')).toHaveText('1');"], 0,
        { size: 24, d: 0.4, style: 'position:absolute;left:0;top:0;width:1100px', marks: [{ line: 1, at: 0, d: 2.2, tone: 'green' }] })}
      <div style="position:absolute;left:0;top:150px;width:1100px;height:120px" ${a(1, 0.2, 'fade')}>
        <div style="position:absolute;left:0;right:0;top:60px;height:3px;background:rgba(111,180,240,.35)"></div>
        ${[0, 1, 2, 3, 4, 5].map(s => `<span class="mono muted" style="position:absolute;top:76px;left:${s * 200 - 8}px;font-size:18px">${s}s</span>`).join('')}
        ${[0, 1, 2, 3, 4].map(i => `<div style="position:absolute;left:${20 + i * 45}px;top:36px" ${a(1, 0.8 + i * 0.5, 'pop')}><span class="chip f" style="padding:8px 10px;font-size:20px">0</span></div>`).join('')}
        <div style="position:absolute;left:236px;top:30px" ${a(2, 0.4, 'pop')}><span class="chip t" style="padding:10px 14px">1 ✓</span></div>
        <div class="note green" style="left:320px;top:-6px" ${a(2, 1.0, 'pop')}>passes after ≈ 1 s</div>
      </div>
      ${code(["// ✗ reads the text once, right now", "expect(await page.getByTestId('cart-badge').textContent()).toBe('1');"], 3,
        { size: 24, d: 0.3, style: 'position:absolute;left:0;top:320px;width:1100px', marks: [{ line: 1, at: 3, d: 2.0, tone: 'red' }] })}
      <div style="position:absolute;left:0;top:470px" ${a(3, 2.4, 'pop')}><span class="chip f">'0' ≠ '1' → fails at once</span></div>
      <div class="col" style="position:absolute;left:1160px;top:0;width:520px">
        ${card(2, 1.6, `<h4 class="good">expect.timeout</h4><p>${ic('expect: { timeout: 5_000 }')} in the config: each web-first assertion may retry for 5 s.</p>`, 'bgood')}
        ${card(4, 0.3, `<h4 class="info">the rule</h4><p>${ic('await expect(locator)')}<br>not ${ic('expect(await …)')}.<br>Never forget the ${ic('await')}.</p>`, 'binfo')}
      </div>`
  },

  // ───────────────────────────── 2.1 comparison
  {
    section: '2.1', title: 'Playwright vs Selenium vs Cypress',
    captions: [
      'A favourite interview question: how does Playwright compare with Selenium and Cypress? Let’s go row by row.',
      'Playwright speaks each browser’s debugging protocol over one connection. Selenium sends a WebDriver HTTP request for every command. Cypress runs inside the browser, next to your app.',
      'Waiting: Playwright and Cypress retry for you; with Selenium you write explicit waits. Browsers: Selenium covers the most, including real Safari and old versions.',
      'Playwright fully supports tabs, pop-ups and iframes, while Cypress works in one tab. Playwright runs in TypeScript, JavaScript, Python, Java and .NET. Cypress is JavaScript only.',
      'And parallel runs are built into Playwright, with workers and shards. A good answer is balanced: every tool has its place, but Playwright gives the most out of the box.'
    ],
    html: `<div style="display:grid;grid-template-columns:250px 1fr 1fr 1fr;gap:0;font-size:22px" class="cmp">
      ${['', 'Playwright', 'Selenium WebDriver', 'Cypress'].map((h, i) => `<div style="padding:14px 18px;font-weight:700;font-size:25px;${i === 1 ? 'color:#5fd38d' : ''}" ${a(0, 0.3 + i * 0.3, 'fade')}>${h}</div>`).join('')}
      ${[
        [1, 'Talks to browser', 'debugging protocol, one connection', 'W3C WebDriver, HTTP request per command', 'runs inside the browser'],
        [2, 'Waiting', 'auto-wait + retrying assertions', 'explicit waits by hand', 'built-in retries'],
        [2, 'Browsers', 'Chromium, Firefox, WebKit', 'all major, real Safari, old ones', 'Chromium family, Firefox'],
        [3, 'Tabs, iframes', 'full support', 'yes, with window switching', 'limited: one tab'],
        [3, 'Languages', 'TS/JS, Python, Java, .NET', 'almost any', 'JS/TS only'],
        [4, 'Parallel', 'built in: workers, shards', 'via Grid or framework', 'paid dashboard or plugins']
      ].map(([k, ...cells], r) => cells.map((c, i) => `<div style="padding:16px 18px;border-top:1px solid rgba(111,180,240,.18);${i === 0 ? 'color:#8aa3bd;font-weight:600' : ''}${i === 1 ? ';background:rgba(95,211,141,.08)' : ''}" ${a(k as number, 0.3 + i * 0.35 + (r % 2 === 0 && (k === 2 || k === 3) ? 5.0 : 0), 'fade')}>${c}</div>`).join('')).join('')}
    </div>`
  },

  // ───────────────────────────── 2.2 install
  {
    section: '2.2', title: 'Install and project structure',
    captions: [
      'Let’s install it. For a brand-new project, run <b>npm init playwright@latest</b>. It asks a few questions, like TypeScript or JavaScript and where tests live, then creates everything.',
      'Browsers are downloaded separately. <b>npx playwright install chromium</b> fetches one browser. Add firefox and webkit when you need them.',
      'On a Linux CI machine, add <b>--with-deps</b>. It also installs the system libraries the browsers need, which a fresh server usually lacks.',
      'You get a config file, a tests folder with an example spec, and package.json. Our practice project is already set up this way, so you can start right away.'
    ],
    html: `<div class="row" style="gap:50px">
      <div style="width:980px">${term([
        ['<span class="good">$</span> npm init playwright@latest', 0, 0.7],
        ['<span class="muted">✔ TypeScript or JavaScript? · TypeScript</span>', 0, 2.0],
        ['<span class="muted">✔ Where to put your end-to-end tests? · tests</span>', 0, 2.6],
        ['', 0, 2.8],
        ['<span class="good">$</span> npx playwright install chromium', 1, 0.5],
        ['<span class="muted">  downloading Chromium … done</span>', 1, 1.6],
        ['', 1, 1.8],
        ['<span class="good">$</span> npx playwright install --with-deps', 2, 0.5],
        ['<span class="muted">  + system libraries for Linux (CI)</span>', 2, 1.6]], 'width:980px', 0, 0.2, 22)}</div>
      <div class="card" style="flex:1" ${a(3, 0.3, 'right')}>
        <div class="label">what you get</div>
        <div class="mono" style="font-size:23px;line-height:1.8;margin-top:12px;white-space:pre">my-tests/
├─ <span class="warn">playwright.config.ts</span>
├─ package.json
└─ tests/
   └─ <span class="info">example.spec.ts</span></div></div>
    </div>`
  },

  // ───────────────────────────── 2.2 config part 1
  {
    section: '2.2', title: 'playwright.config.ts: running the tests',
    captions: [
      'This is the heart of every project: <b>playwright.config.ts</b>. Let’s read our practice config line by line, because every setting changes how tests run.',
      '<b>testDir</b> says where to look for spec files. <b>timeout</b> gives one whole test 30 seconds. The expect timeout gives each retrying assertion up to 5 seconds.',
      '<b>fullyParallel</b> lets tests inside the same file run at the same time, not only separate files. That is faster, but it means tests must never depend on each other.',
      '<b>forbidOnly</b>: on CI, a forgotten test.only fails the run, instead of silently running one test and skipping all the rest. A real lifesaver.',
      '<b>retries</b>: two on CI, none locally. A test that fails and then passes on a retry is reported as flaky, so you see it and can fix it.',
      '<b>workers</b> is the number of parallel processes: two on CI. On your own machine, Playwright picks a number based on your CPU cores.'
    ],
    html: `${code(["export default defineConfig({", "  testDir: './tests',", "  timeout: 30_000,", "  expect: { timeout: 5_000 },", "  fullyParallel: true,",
        "  forbidOnly: !!process.env.CI,", "  retries: process.env.CI ? 2 : 0,", "  workers: process.env.CI ? 2 : undefined,", "  // reporter, globalSetup, use, projects …", "});"], 0,
        { size: 25, speed: 2, title: 'vortex-practice/playwright.config.ts', style: 'position:absolute;left:0;top:0;width:840px',
          marks: [{ line: 1, at: 1, d: 0.2, out: 2 }, { line: 2, at: 1, d: 1.0, out: 2 }, { line: 3, at: 1, d: 2.0, out: 2 }, { line: 4, at: 2, d: 0.2, out: 3 },
                  { line: 5, at: 3, d: 0.2, out: 4, tone: 'amber' }, { line: 6, at: 4, d: 0.2, out: 5, tone: 'amber' }, { line: 7, at: 5, d: 0.2, tone: 'green' }] })}
      ${callout(1, 2, `<h4 class="info">where and how long</h4><p>${ic("testDir")}: folder with ${ic('*.spec.ts')}<br>${ic('timeout')}: 30 s for one whole test<br>${ic('expect.timeout')}: 5 s per assertion</p>`, 'left:900px;top:40px;width:780px')}
      ${callout(2, 3, `<h4 class="info">fullyParallel</h4><p>Tests inside one file run at the same time too.<br><b class="warn">So no test may depend on another one.</b></p>`, 'left:900px;top:40px;width:780px')}
      ${callout(3, 4, `<h4 class="warn">forbidOnly on CI</h4><p>${ic("test.only('…')")} left in by mistake → the CI run fails, instead of running 1 test and skipping 300.</p>`, 'left:900px;top:40px;width:780px', 'bwarn')}
      ${callout(4, 5, `<h4 class="warn">retries → flaky</h4><p>fail, then pass on retry = <b>flaky</b> in the report. Retries hide nothing: they label it.</p>`, 'left:900px;top:40px;width:780px', 'bwarn')}
      ${callout(5, null, `<h4 class="good">workers</h4><p>Parallel worker processes. ${ic('undefined')} locally = Playwright chooses from your CPU cores.</p>`, 'left:900px;top:40px;width:780px', 'bgood')}`
  },

  // ───────────────────────────── 2.2 config part 2
  {
    section: '2.2', title: 'playwright.config.ts: reports, setup and use',
    captions: [
      'Next, reporters. <b>list</b> prints each test in the terminal as it runs. <b>html</b> writes a full report into the playwright-report folder, which you open with show-report.',
      '<b>globalSetup</b> is a function that runs once, before any test. Ours signs in standard_user through the API and saves the session, so UI tests start signed in.',
      'Everything inside <b>use</b> is given to every test. <b>baseURL</b> means you write page.goto with just a path, and the same tests run locally or against the live site by changing one variable.',
      '<b>testIdAttribute</b> tells getByTestId which attribute to read: data-testid here. Many teams use data-test or data-qa instead, and this one line adapts to them.',
      '<b>trace</b>, <b>screenshot</b> and <b>video</b> keep evidence only when a test fails. Passing tests leave nothing behind, so runs stay fast and the disk stays clean.'
    ],
    html: `${code(["  reporter: [['list'], ['html', { open: 'never' }]],", "  globalSetup: './fixtures/global-setup.ts',", "  use: {", "    baseURL: env.baseURL,",
        "    testIdAttribute: 'data-testid',", "    trace: 'retain-on-failure',", "    screenshot: 'only-on-failure',", "    video: 'retain-on-failure'", "  },"], 0,
        { size: 24, speed: 2, title: 'playwright.config.ts (continued)', style: 'position:absolute;left:0;top:0;width:900px',
          marks: [{ line: 0, at: 0, d: 1.5, out: 1 }, { line: 1, at: 1, d: 0.2, out: 2 }, { line: 3, at: 2, d: 0.2, out: 3 }, { line: 4, at: 3, d: 0.2, out: 4 },
                  { line: 5, at: 4, d: 0.2, tone: 'amber' }, { line: 6, at: 4, d: 0.5, tone: 'amber' }, { line: 7, at: 4, d: 0.8, tone: 'amber' }] })}
      ${callout(0, 1, `<h4 class="info">reporters</h4><p>${ic('list')}: one line per test in the terminal<br>${ic('html')}: playwright-report/<br>open it: ${ic('npx playwright show-report', 'bash')}</p>`, 'left:950px;top:40px;width:730px')}
      ${callout(1, 2, `<h4 class="info">globalSetup, once per run</h4><p>Signs in <b>standard_user</b> via ${ic('POST /api/login')} and writes ${ic('.auth/standard-user.json')}.</p>`, 'left:950px;top:40px;width:730px')}
      ${callout(2, 3, `<h4 class="good">baseURL</h4><p>${ic("page.goto('/shop')")}<br>local: ${ic('localhost:3000')}<br>live: ${ic('TEST_ENV=live', 'bash')} → vortex-qa.onrender.com</p>`, 'left:950px;top:40px;width:730px', 'bgood')}
      ${callout(3, 4, `<h4 class="info">testIdAttribute</h4><p>${ic("getByTestId('cart-badge')")} finds<br>${ic('<span data-testid="cart-badge">', 'xml')}</p>`, 'left:950px;top:40px;width:730px')}
      ${callout(4, null, `<h4 class="warn">evidence on failure only</h4><p>trace, screenshot and video are kept in ${ic('test-results/')} only for failed tests.</p>`, 'left:950px;top:40px;width:730px', 'bwarn')}`
  },

  // ───────────────────────────── 2.2 projects
  {
    section: '2.2', title: 'Projects: the same tests, different settings',
    captions: [
      'The last part of the config is <b>projects</b>. A project is a named set of settings, and Playwright runs the matching tests once for every project.',
      '<b>api</b> and <b>db</b> are projects that only read their own folders. Their tests call the API or the database directly, so they don’t need a page at all.',
      '<b>chromium</b> runs every UI test with Desktop Chrome settings. <b>firefox</b> and <b>webkit</b> only pick tests tagged cross-browser, so the slow full matrix stays small.',
      '<b>mobile</b> uses Pixel 7 emulation for files ending in -mobile.spec.ts. To run one project, add <b>--project=</b> and its name, like npm run test:api does.'
    ],
    html: `<div class="center" style="position:absolute;left:0;right:0;top:0" ${a(0, 0.3, 'pop')}><span class="chip" style="font-size:26px">npx playwright test</span></div>
      <div class="varrow" style="left:838px;top:62px;height:50px" ${a(0, 0.9, 'growy')}></div>
      <div style="position:absolute;left:0;right:0;top:140px;display:grid;grid-template-columns:repeat(3,1fr);gap:22px">
        ${[['api', 'tests/api', 'no browser page: request fixture', 1, 'binfo'], ['db', 'tests/db', 'database checks', 1, 'binfo'], ['chromium', 'Desktop Chrome', 'every UI test', 2, 'bgood'],
           ['firefox', 'Desktop Firefox', 'only @cross-browser', 2, 'bwarn'], ['webkit', 'Desktop Safari', 'only @cross-browser', 2, 'bwarn'], ['mobile', 'Pixel 7', '*-mobile.spec.ts', 3, 'binfo']]
          .map(([n, d, s, k, tone], i) => `<div class="card ${tone}" ${a(k as number, 0.4 + (i % 3) * 0.5, 'pop')}>
            <div class="mono" style="font-size:30px;font-weight:700">${n}</div>
            <div style="font-size:22px;margin-top:6px">${d}</div><div class="muted" style="font-size:20px">${s}</div></div>`).join('')}
      </div>
      <div class="center" style="position:absolute;left:0;right:0;top:500px" ${a(3, 2.0, 'up')}>${code(['$ npx playwright test --project=api        # = npm run test:api'], 3, { lang: 'bash', size: 24, d: 2.2 })}</div>`
  },

  // ───────────────────────────── 2.3 anatomy
  {
    section: '2.3', title: 'Anatomy of a test',
    captions: [
      'Time to write tests. Every spec file starts by importing <b>test</b> and <b>expect</b> from @playwright/test. Those two names are all you need for a first test.',
      '<b>test</b> registers a test. The first argument is its title, shown in the terminal and in the report, so write it as a sentence that describes the behaviour.',
      'The second argument is an async function. The curly braces destructure fixtures: Playwright sees that you asked for <b>page</b> and hands you a fresh tab, made only for this test.',
      '<b>page.goto</b> opens a URL. Because baseURL is set, a path is enough. goto waits for the page’s load event before it returns.',
      '<b>toHaveTitle</b> is a web-first assertion, so it retries. Every Playwright call returns a promise, and that is why every line starts with await.'
    ],
    html: `${code(["import { test, expect } from '@playwright/test';", "", "test('the shop opens', async ({ page }) => {", "  await page.goto('/shop');", "  await expect(page).toHaveTitle(/vortex/i);", "});"], 0,
        { size: 32, d: 0.4, style: 'position:absolute;left:220px;top:110px;width:1060px',
          marks: [{ line: 0, at: 0, d: 2.2, out: 1 }, { line: 2, at: 1, d: 0.2, out: 2, tone: 'amber' }, { line: 2, at: 2, d: 0.2, out: 3, tone: 'green' }, { line: 3, at: 3, d: 0.2, out: 4 }, { line: 4, at: 4, d: 0.2, tone: 'green' }] })}
      <div class="note blue" style="left:240px;top:40px" ${a(0, 2.4, 'pop')}>two names: test and expect</div>
      <div class="note" style="left:400px;top:40px" ${a(1, 0.6, 'pop')}${out(2)}>title → terminal and report</div>
      <div class="note green" style="left:700px;top:40px" ${a(2, 0.8, 'pop')}>{ page }: a fixture, a fresh tab</div>
      <div class="note blue" style="left:320px;top:470px" ${a(3, 0.6, 'pop')}>baseURL + '/shop' · waits for load</div>
      <div class="note green" style="left:800px;top:520px" ${a(4, 0.6, 'pop')}>web-first: retries · every call is awaited</div>`
  },

  // ───────────────────────────── 2.3 first.spec part 1
  {
    section: '2.3', title: 'first.spec.ts: setup and the smoke test',
    captions: [
      'Now the real file from the practice project: <b>tests/ui/first.spec.ts</b>. It uses only @playwright/test, no page objects yet.',
      '<b>beforeEach</b> runs before every test in the file. <b>addInitScript</b> runs a script in the page before the site’s own code. Here it marks the cookies as accepted.',
      'Why? Otherwise the cookie banner appears and can cover the buttons we want to click. Removing a known obstacle up front makes every test calmer.',
      'The first test has the tag <b>@smoke</b> in its title. Tags let you run a group of tests with --grep, without moving any files.',
      '<b>toHaveTitle</b> uses a regular expression with i, ignore case, because the real title is Shop · VORTEX in capitals. The first version used a capital V, and it failed.',
      'The last line picks the first product card. There are many cards, and without <b>first</b>, this assertion would hit strict mode. Let’s see what that means.'
    ],
    html: `${code(["test.beforeEach(async ({ page }) => {", "  await page.addInitScript(() =>", "    localStorage.setItem('shoplab.cookies', 'accepted'));", "});", "",
        "test('the shop opens and shows products @smoke', async ({ page }) => {", "  await page.goto('/shop');", "  await expect(page).toHaveTitle(/vortex/i);",
        "  await expect(page.getByTestId('product-card').first()).toBeVisible();", "});"], 0,
        { size: 22, speed: 1.6, title: 'tests/ui/first.spec.ts', style: 'position:absolute;left:0;top:0;width:1080px',
          marks: [{ line: 0, at: 1, d: 0.2, out: 3 }, { line: 1, at: 1, d: 1.2, out: 3 }, { line: 2, at: 1, d: 1.4, out: 3 }, { line: 5, at: 3, d: 0.2, out: 4, tone: 'amber' },
                  { line: 7, at: 4, d: 0.2, out: 5, tone: 'green' }, { line: 8, at: 5, d: 0.2, tone: 'red' }] })}
      ${callout(1, 2, `<h4 class="info">addInitScript</h4><p>Runs in every new page <b>before</b> the site’s scripts. The site then thinks cookies were already accepted.</p>`, 'left:1130px;top:40px;width:550px')}
      ${callout(2, 3, `<h4 class="warn">no banner, no covered buttons</h4><p>Remove known obstacles up front instead of clicking them away in every test.</p>`, 'left:1130px;top:40px;width:550px', 'bwarn')}
      ${callout(3, 4, `<h4 class="warn">tags</h4><p>${ic('npx playwright test --grep @smoke', 'bash')}<br>or ${ic('npm run test:smoke', 'bash')}</p>`, 'left:1130px;top:40px;width:550px', 'bwarn')}
      ${callout(4, 5, `<h4 class="good">pattern, not exact text</h4><p>Title: <b>Shop · VORTEX</b><br>${ic('/Vortex/')} <span class="bad">✗</span> fails<br>${ic('/vortex/i')} <span class="good">✓</span> ignores case</p>`, 'left:1130px;top:40px;width:550px', 'bgood')}
      ${callout(5, null, `<h4 class="bad">many cards</h4><p>12 elements match ${ic("getByTestId('product-card')")}. ${ic('.first()')} picks one.</p>`, 'left:1130px;top:40px;width:550px', 'bbad')}`
  },

  // ───────────────────────────── 2.3 strict mode
  {
    section: '2.3', title: 'Strict mode: one locator, one element',
    captions: [
      'Strict mode is a safety rule. An action like click, or an assertion about one element, must match exactly one element. Otherwise Playwright refuses.',
      'getByTestId product-card matches all twelve cards on the shop page. Which one should it click? Playwright won’t guess: it throws a strict mode violation.',
      'That protects you from clicking the wrong one of several Add to cart buttons. To fix it, make the locator specific, for example filter by the text the card contains.',
      'Or choose on purpose with <b>first</b>, <b>last</b> or <b>nth</b>, but only when any match is acceptable, like checking that at least one card is visible.'
    ],
    html: `
      <div style="position:absolute;left:0;top:0" ${a(1, 0.2, 'pop')}><span class="chip">getByTestId('product-card')</span></div>
      <div style="position:absolute;left:0;top:80px;display:grid;grid-template-columns:repeat(4,150px);gap:16px">
        ${['Clean Code', 'Robot Kit', 'Coffee Mug', 'Wall Clock', 'Bug Hunting Notebook', 'LED Desk Lamp', 'Aroma Diffuser', 'Cutting Board', 'Throw Blanket', 'Plant Pot Set', 'Storage Basket', 'QA Field Guide'].map((n, i) => `
          <div class="card" style="height:115px;padding:12px;position:relative;overflow:hidden" ${a(0, 0.3 + i * 0.08, 'pop')}>
            <div style="height:44px;border-radius:8px;background:rgba(111,180,240,.15)"></div><div style="font-size:16px;margin-top:8px">${n}</div>
            <div style="position:absolute;inset:0;background:rgba(255,123,114,.28);border:3px solid #ff7b72;border-radius:18px" ${a(1, 1.0 + i * 0.05, 'fade')}${out(2)}></div>
            ${i === 5 ? `<div style="position:absolute;inset:0;background:rgba(95,211,141,.28);border:3px solid #5fd38d;border-radius:18px" ${a(2, 2.6, 'fade')}${out(3)}></div>` : ''}
            ${i === 0 ? `<div style="position:absolute;inset:0;background:rgba(95,211,141,.28);border:3px solid #5fd38d;border-radius:18px" ${a(3, 1.4, 'fade')}></div>` : ''}
          </div>`).join('')}
      </div>
      <div class="card bbad" style="position:absolute;left:720px;top:0;width:960px" ${a(1, 1.8, 'up')}${out(2)}>
        <div class="mono" style="font-size:22px;line-height:1.6"><span class="bad">Error: strict mode violation:</span><br>getByTestId('product-card') resolved to <b class="bad">12 elements</b></div></div>
      <div style="position:absolute;left:720px;top:150px;width:960px" class="col">
        ${code(["const lamp = page.getByTestId('product-card')", "  .filter({ hasText: 'LED Desk Lamp' });", "await lamp.getByRole('button', { name: 'Add to cart' }).click();"], 2,
          { size: 22, d: 0.8, style: 'width:960px' })}
        ${code(["cards.first()   cards.last()   cards.nth(2)   // only if any match is fine"], 3, { size: 22, d: 0.5, style: 'width:960px' })}
      </div>`
  },

  // ───────────────────────────── 2.3 first.spec part 2
  {
    section: '2.3', title: 'first.spec.ts: groups, clicks and skips',
    captions: [
      'The rest of the file shows more building blocks. <b>test.describe</b> groups related tests. The group name appears in the report, and hooks can live inside a group.',
      'The first header test checks that a new visitor’s cart badge shows 0. <b>toHaveText</b> compares the whole text of the element, and it retries like every web-first assertion.',
      'The second test clicks the sign-in link. Note that click does not wait for the new page. The next line, <b>toHaveURL</b>, does the waiting, until the address contains /login.',
      'Then <b>getByRole</b> finds the heading by its accessible role and name. Role locators read the page the way a user or a screen reader does, so they rarely break.',
      '<b>test.skip</b> and <b>test.fixme</b> don’t run. fixme means known broken, fix later. Both still appear in the report, so nobody forgets them.'
    ],
    html: `${code(["test.describe('header', () => {", "  test('has a cart link with a count of 0 for a new visitor', async ({ page }) => {", "    await page.goto('/shop');",
        "    await expect(page.getByTestId('cart-badge')).toHaveText('0');", "  });", "", "  test('sign-in link opens the login page', async ({ page }) => {", "    await page.goto('/shop');",
        "    await page.getByTestId('nav-login').click();", "    await expect(page).toHaveURL(/\\/login/);", "    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();",
        "  });", "});", "", "test.skip('skipped: shows how test.skip looks in the report', async () => {});", "test.fixme('fixme: wishlist sharing is not built yet', async () => {});"], 0,
        { size: 18, speed: 2, style: 'position:absolute;left:0;top:0;width:1110px',
          marks: [{ line: 0, at: 0, d: 2.6, out: 1, tone: 'amber' }, { line: 3, at: 1, d: 0.2, out: 2, tone: 'green' }, { line: 8, at: 2, d: 0.2, out: 3 }, { line: 9, at: 2, d: 1.4, out: 3, tone: 'green' },
                  { line: 10, at: 3, d: 0.2, out: 4, tone: 'green' }, { line: 14, at: 4, d: 0.2, tone: 'amber' }, { line: 15, at: 4, d: 0.5, tone: 'amber' }] })}
      ${callout(0, 1, `<h4 class="warn">describe = a group</h4><p>Report: <b>header › has a cart link…</b><br>Hooks inside apply to the group only.</p>`, 'left:1150px;top:40px;width:530px', 'bwarn')}
      ${callout(1, 2, `<h4 class="good">toHaveText</h4><p>Whole text must match: '0'. Retries until the timeout. Use ${ic('toContainText')} for part of it.</p>`, 'left:1150px;top:40px;width:530px', 'bgood')}
      ${callout(2, 3, `<h4 class="info">click doesn’t wait for the result</h4><p>${ic('toHaveURL(/\\/login/)')} waits for the navigation.</p>`, 'left:1150px;top:40px;width:530px')}
      ${callout(3, 4, `<h4 class="good">role locators</h4><p>${ic("getByRole('heading', { name: /sign in/i })")}<br>What users and screen readers see.</p>`, 'left:1150px;top:40px;width:530px', 'bgood')}
      ${callout(4, null, `<h4 class="warn">skip · fixme</h4><p>Not run, but listed as <b>skipped</b> in the report, so they are never forgotten.</p>`, 'left:1150px;top:40px;width:530px', 'bwarn')}`
  },

  // ───────────────────────────── 2.3 running
  {
    section: '2.3', title: 'Running tests',
    captions: [
      'Let’s run it. Pass a file path to run one file. Tests run headless by default: no window, faster, and it works on servers.',
      'Playwright prints each test as it finishes, with its project in brackets, then the file and the title. Four passed, and the skip and the fixme are listed as skipped.',
      'Useful variations: <b>--headed</b> shows the browser window. <b>--grep @smoke</b> runs only tests tagged smoke. <b>-g</b> matches part of a title.',
      'A file name with a colon and a line number runs one single test. <b>--project</b> picks one project from the config.',
      'When something fails, open the HTML report with <b>npx playwright show-report</b>. It shows every step, the error, the screenshot and the trace.'
    ],
    html: `${term([
        ['<span class="good">$</span> npx playwright test tests/ui/first.spec.ts', 0, 0.8],
        ['', 1, 0],
        ['Running 6 tests using 4 workers', 1, 0.2],
        ['  <span class="good">✓</span> [chromium] › first.spec.ts › the shop opens and shows products @smoke', 1, 0.7],
        ['  <span class="good">✓</span> [chromium] › first.spec.ts › header › has a cart link with a count of 0…', 1, 1.1],
        ['  <span class="good">✓</span> [chromium] › first.spec.ts › header › sign-in link opens the login page', 1, 1.5],
        ['  <span class="good">✓</span> [chromium] › first.spec.ts › a product page shows its title and price', 1, 1.9],
        ['  <span class="warn">-</span> [chromium] › first.spec.ts › skipped: shows how test.skip looks…', 1, 2.3],
        ['  <span class="warn">-</span> [chromium] › first.spec.ts › fixme: wishlist sharing is not built yet', 1, 2.5],
        ['', 1, 2.6],
        ['  <span class="warn">2 skipped</span>', 1, 2.8],
        ['  <span class="good">4 passed</span> (3.8s)', 1, 3.0]], 'position:absolute;left:0;top:0;width:1090px', 0, 0.2, 19)}
      <div class="col" style="position:absolute;left:1130px;top:0;width:550px;gap:12px">
        ${[['--headed', 'watch the browser', 2, 0.6], ['--grep @smoke', 'only tagged tests', 2, 1.8], ['-g "cart"', 'title contains “cart”', 2, 3.2], ['first.spec.ts:20', 'one test, by line', 3, 0.6], ['--project=chromium', 'one project', 3, 2.0], ['npx playwright show-report', 'open the HTML report', 4, 0.6]]
          .map(([c, s, k, d]) => `<div class="card" style="padding:12px 18px" ${a(k as number, d as number, 'right')}><div class="mono info" style="font-size:21px">${c}</div><div class="muted" style="font-size:19px">${s}</div></div>`).join('')}
      </div>`
  },

  // ───────────────────────────── 2.4 hooks
  {
    section: '2.4', title: 'Hooks: code around your tests',
    captions: [
      'Hooks run code around your tests. There are four, and the order matters. Here is one file with two tests, running in one worker.',
      '<b>beforeAll</b> runs once, before the first test of the file or group. Use it for expensive shared setup, like creating one seller product through the API.',
      '<b>beforeEach</b> runs before every test: open the page under test, or sign in. <b>afterEach</b> runs after every test, even after a failure, to attach logs or delete test data.',
      '<b>afterAll</b> runs once at the end: delete the shared data, close connections. Hooks are perfect for small things that belong to one file.',
      'For bigger setup, Playwright prefers fixtures, which you’ll meet in Part 6. A fixture does the setup, hands the test a value and cleans up afterwards, all in one place.'
    ],
    html: `<div style="display:flex;gap:14px;align-items:center;flex-wrap:nowrap">
      ${[['beforeAll', 1, 0.4, 'bwarn'], ['beforeEach', 2, 0.4, 'binfo'], ['test 1', 0, 1.0, 'bgood'], ['afterEach', 2, 1.6, 'binfo'], ['beforeEach', 2, 2.2, 'binfo'], ['test 2', 0, 1.6, 'bgood'], ['afterEach', 2, 2.8, 'binfo'], ['afterAll', 3, 0.4, 'bwarn']]
        .map(([t, k, d, tone], i) => `<div style="display:flex;gap:14px;align-items:center" ${a(k as number, d as number, 'pop')}>${i ? '<span class="muted" style="font-size:22px">→</span>' : ''}<div class="card ${tone}" style="padding:16px 14px;font-size:22px;white-space:nowrap">${t}</div></div>`).join('')}
    </div>
    <div style="position:absolute;left:0;right:0;top:130px;display:grid;grid-template-columns:240px 1fr 1fr;font-size:23px">
      ${[['Hook', 'Runs', 'Typical use', 0], ['test.beforeAll', 'once per worker, before the tests', 'shared setup: create a seller product once', 1],
         ['test.beforeEach', 'before every test', 'open the page under test, sign in', 2], ['test.afterEach', 'after every test, even after failures', 'attach logs, clean up test data', 2],
         ['test.afterAll', 'once per worker, at the end', 'delete shared data, close connections', 3]]
        .map(([h, r, u, k], i) => [h, r, u].map((c, j) => `<div style="padding:14px 16px;border-top:1px solid rgba(111,180,240,.18);${i === 0 ? 'font-weight:700' : ''}${j === 0 && i > 0 ? ';font-family:JetBrains Mono,monospace;color:#79c0ff;font-size:21px' : ''}" ${a(k as number, (i === 3 ? 2.2 : 0.8) + j * 0.3, 'fade')}>${c}</div>`).join('')).join('')}
    </div>
    <div class="card bgood" style="position:absolute;left:0;right:0;top:490px;display:flex;gap:24px;align-items:center" ${a(4, 0.4, 'up')}>
      <span class="pill good">Part 6</span><span style="font-size:23px">Fixtures: setup → <b>use(value)</b> → teardown, in one place, reusable in any test.</span></div>`
  },

  // ───────────────────────────── 2.4 beforeAll per worker
  {
    section: '2.4', title: 'beforeAll is per worker, global setup is per run',
    captions: [
      'Here is a classic trap. <b>beforeAll</b> runs once per worker process, not once per run. With four workers, the same beforeAll can run four times.',
      'Each worker is a separate Node.js process with its own memory, so a variable set in one worker’s beforeAll is invisible to the other workers.',
      'For things that must happen once for the whole run, use <b>global setup</b>. It runs before any worker starts. Ours signs in once and saves the session to a file.',
      'Every worker then reads that file, so all UI tests start signed in without typing a password. Never commit that file: it contains a token.'
    ],
    html: `
      ${[0, 1, 2, 3].map(i => `<div style="position:absolute;left:470px;top:${10 + i * 125}px;width:1210px;height:105px" ${a(0, 0.3 + i * 0.35, 'right')}>
        <div class="card" style="position:absolute;inset:0;padding:0"></div>
        <div class="mono muted" style="position:absolute;left:20px;top:36px;font-size:21px">worker ${i + 1}</div>
        <div class="card bbad" style="position:absolute;left:170px;top:18px;padding:14px 18px;font-size:21px" ${a(0, 1.8 + i * 0.25, 'pop')}>beforeAll</div>
        ${[0, 1, 2].map(j => `<div class="card bgood" style="position:absolute;left:${370 + j * 170}px;top:18px;padding:14px 18px;font-size:21px">test</div>`).join('')}
        <div class="mono" style="position:absolute;left:910px;top:34px;font-size:19px;color:#8aa3bd" ${a(1, 0.6 + i * 0.3, 'fade')}>own memory · own browser</div>
      </div>`).join('')}
      <div class="note red" style="left:600px;top:-36px" ${a(0, 3.0, 'pop')}>beforeAll ran 4 times</div>
      <div class="card bwarn" style="position:absolute;left:0;top:60px;width:400px" ${a(2, 0.4, 'left')}>
        <div class="label warn">once per run</div><div style="font-size:28px;font-weight:700;margin-top:6px">global setup</div>
        <div class="muted" style="font-size:20px;margin-top:4px">signs in standard_user via the API</div></div>
      <div class="varrow" style="left:198px;top:210px;height:60px" ${a(2, 1.4, 'growy')}></div>
      <div class="card bgood" style="position:absolute;left:0;top:300px;width:400px" ${a(2, 2.0, 'pop')}>
        <div class="mono" style="font-size:22px">.auth/standard-user.json</div>
        <div class="muted" style="font-size:19px;margin-top:6px">token + user in localStorage</div></div>
      <div class="arrow" style="left:410px;top:345px;width:50px" ${a(3, 0.3, 'grow')}></div>
      <div class="card bbad" style="position:absolute;left:0;top:450px;width:400px;font-size:21px" ${a(3, 1.4, 'up')}><b class="bad">never commit .auth/</b><br><span class="muted">it holds a sign-in token</span></div>`
  },

  // ───────────────────────────── 2.5 tools
  {
    section: '2.5', title: 'Codegen, the inspector and UI mode',
    captions: [
      'Playwright comes with three tools that make writing tests much easier. First, <b>codegen</b>: open the site, click around, and the code appears in a window as you go.',
      'Codegen is excellent for finding locators and for a first draft. But it is a recorder, not a framework: no page objects, no real assertions, no test data. Rewrite what it gives you.',
      'Second, the <b>inspector</b>, with --debug. It pauses before every step, so you can walk through a test and watch the browser. Pick locator shows the locator Playwright would use for any element.',
      'Third, <b>UI mode</b>, with --ui. It is a watch mode with time travel: click any step and see the page exactly as it was at that moment.',
      'In practice: codegen and pick locator to explore, UI mode while you write, and the inspector when one step behaves strangely.'
    ],
    html: `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px">
      ${[['codegen', 'npx playwright codegen localhost:3000/shop', 'records clicks → code', 0, 'bgood'], ['inspector', 'npx playwright test --debug', 'step through · pick locator', 2, 'binfo'], ['UI mode', 'npx playwright test --ui', 'watch mode · time travel', 3, 'bwarn']]
        .map(([n, c, s, k, tone]) => `<div class="card ${tone}" style="height:250px" ${a(k as number, 0.4, 'pop')}>
          <div style="font-size:32px;font-weight:700">${n}</div><div class="muted" style="font-size:22px;margin-top:6px">${s}</div>
          <div class="mono info" style="font-size:18px;margin-top:22px;background:#08121e;border-radius:10px;padding:12px 14px">${c}</div></div>`).join('')}
    </div>
    <div class="card bbad" style="position:absolute;left:0;top:290px;width:820px" ${a(1, 0.4, 'up')}>
      <h4 class="bad">codegen is a draft, not a framework</h4>
      <p>✓ good locators, a rough flow<br>✗ no page objects · few real assertions · no test data · lots of repetition</p></div>
    <div class="card" style="position:absolute;left:860px;top:290px;width:820px" ${a(2, 2.2, 'up')}>
      <h4 class="info">Pick locator</h4>
      <p>Hover an element → ${ic("getByRole('button', { name: 'Sign in' })")}<br>Copy it into your page object.</p></div>
    <div class="center" style="position:absolute;left:0;right:0;top:500px;gap:16px" ${a(4, 0.4, 'up')}>
      ${['explore: codegen + pick locator', 'write: UI mode', 'debug one step: inspector'].map(t => `<span class="pill">${t}</span>`).join('')}</div>`
  },

  // ───────────────────────────── 2.6 smoke suite
  {
    section: '2.6', title: 'A real QA example: the smoke suite',
    captions: [
      'On a real project, the first week of automation usually produces a <b>smoke suite</b>: five to fifteen tests that prove the main paths still work.',
      'The shop loads, search finds products, a user can sign in, add a product to the cart, and finish checkout. If any of these breaks, nothing else matters.',
      'The smoke suite runs on every deploy and finishes in a few minutes. In our project the @smoke tag marks it, and <b>npm run test:smoke</b> runs it.',
      'Once the smoke suite is stable and trusted, you grow the regression suite around it, one feature at a time.'
    ],
    html: `<div style="display:flex;gap:14px;align-items:center;margin-top:30px">
      ${['the shop loads', 'search works', 'sign-in works', 'add to cart', 'checkout succeeds'].map((t, i) => `<div style="flex:1;display:flex;gap:14px;align-items:center" ${a(1, 0.4 + i * 0.9, 'pop')}>${i ? '<span class="muted" style="font-size:26px">→</span>' : ''}<div class="card bgood" style="flex:1;text-align:center;padding:26px 12px">
        <span class="check ok">✓</span><div style="font-size:24px;margin-top:12px">${t}</div></div></div>`).join('')}
    </div>
    <div class="center" style="position:absolute;left:0;right:0;top:0" ${a(0, 0.4, 'fade')}><span class="label">5–15 tests · the main paths</span></div>
    <div style="position:absolute;left:0;right:0;top:280px;display:flex;gap:24px;justify-content:center">
      ${card(2, 0.4, `<div class="label">runs</div><div style="font-size:28px;font-weight:700;margin-top:6px">on every deploy</div>`, 'binfo" style="text-align:center;width:340px', 'pop')}
      ${card(2, 0.8, `<div class="label">takes</div><div style="font-size:28px;font-weight:700;margin-top:6px">a few minutes</div>`, 'binfo" style="text-align:center;width:340px', 'pop')}
      ${card(2, 1.2, `<div class="label">command</div><div class="mono" style="font-size:26px;font-weight:700;margin-top:6px">npm run test:smoke</div>`, 'bwarn" style="text-align:center;width:420px', 'pop')}
    </div>
    <div class="center" style="position:absolute;left:0;right:0;top:470px" ${a(3, 0.4, 'up')}><span class="pill good">stable smoke suite → grow the regression suite, feature by feature</span></div>`
  },

  // ───────────────────────────── 2.8 the run
  {
    section: '2.8', title: 'What happens when you run npx playwright test',
    captions: [
      'What actually happens when you type <b>npx playwright test</b>? Knowing the steps helps you understand every error message you will meet later.',
      'First, the config is loaded. Projects, testDir, grep and your command-line filters decide which tests exist for this run.',
      'Second, global setup runs, once. Third, workers start. Each worker is a separate Node.js process with its own browser, and test files are handed out to them.',
      'Fourth, every test runs inside a worker: fixtures are created, hooks run, then the test body, and then everything is torn down, even when the test failed.',
      'Fifth, if a test failed and retries allow it, it runs again in a brand-new worker, so no broken state carries over from the failed attempt.',
      'Sixth: afterAll hooks, worker teardown and global teardown. Seventh, the reporters, which listen the whole time, write the terminal output and the HTML report.'
    ],
    html: `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:14px;margin-top:20px">
      ${[['1', 'Load config', 'projects, filters → which tests', 1], ['2', 'Global setup', 'once per run', 2], ['3', 'Start workers', 'Node.js processes, one browser each', 2],
         ['4', 'Run each test', 'fixtures → hooks → body → teardown', 3], ['5', 'Retry', 'in a fresh worker', 4], ['6', 'Teardown', 'afterAll, workers, global', 5], ['7', 'Reporters', 'terminal + HTML report', 5]]
        .map(([n, t, s, k], i) => `<div class="card ${i === 3 ? 'bgood' : ''}" style="height:330px;padding:20px 16px" ${a(k as number, 0.4 + (i === 2 || i === 6 ? 2.0 : 0), 'pop')}>
          <div class="huge info" style="font-size:56px">${n}</div><div style="font-size:24px;font-weight:700;margin-top:12px">${t}</div>
          <div class="muted" style="font-size:19px;margin-top:10px;line-height:1.4">${s}</div></div>`).join('')}
    </div>
    <div style="position:absolute;left:0;right:0;top:400px;height:6px;border-radius:6px;background:linear-gradient(90deg,#3178c6,#6fb4f0)" ${a(5, 1.6, 'grow', 1.5)}></div>
    <div class="note blue" style="left:1300px;top:430px" ${a(5, 2.2, 'pop')}>reporters listen the whole time</div>`
  },

  // ───────────────────────────── 2.8 one test
  {
    section: '2.8', title: 'Inside one test: fixtures and hooks',
    captions: [
      'Let’s zoom into a single test. Worker-scoped fixtures, like <b>browser</b>, are created once per worker and shared by all of its tests.',
      'Test-scoped fixtures are created fresh for each test, in dependency order: <b>context</b> first, then <b>page</b>, then anything built on page, like a login page object.',
      'Then the beforeEach hooks run, then the test body, then the afterEach hooks.',
      'Teardown runs in reverse order, and it runs even if the test failed. Finally, the screenshot, video and trace are kept or deleted, depending on the use settings.'
    ],
    html: `<div style="display:flex;gap:16px;align-items:center;margin-top:120px">
      ${[['browser', 'worker', 0, 0.5, 'bwarn'], ['context', 'test', 1, 0.5, 'binfo'], ['page', 'test', 1, 1.2, 'binfo'], ['loginPage', 'test', 1, 1.9, 'binfo'],
         ['beforeEach', 'hook', 2, 0.3, ''], ['test body', '', 2, 0.9, 'bgood'], ['afterEach', 'hook', 2, 1.5, '']]
        .map(([t, s, k, d, tone], i) => `<div style="display:flex;gap:16px;align-items:center" ${a(k as number, d as number, 'pop')}>${i ? '<span class="muted" style="font-size:24px">→</span>' : ''}<div class="card ${tone}" style="padding:18px 14px;text-align:center;min-width:150px">
          <div class="mono" style="font-size:22px;font-weight:700">${t}</div><div class="muted" style="font-size:17px">${s}</div></div></div>`).join('')}
    </div>
    <div class="label" style="position:absolute;left:0;top:60px" ${a(0, 0.2, 'fade')}>setup ↓ in dependency order</div>
    <div style="position:absolute;left:180px;top:300px;display:flex;gap:16px;align-items:center" ${a(3, 0.4, 'up')}>
      <span class="label warn" style="margin-right:10px">teardown, reverse order</span>
      ${['loginPage', 'page', 'context'].map(t => `<div class="card" style="padding:14px 18px"><span class="mono" style="font-size:21px">${t}</span></div>`).join('<span class="muted" style="font-size:24px">→</span>')}
    </div>
    <div class="center" style="position:absolute;left:0;right:0;top:450px;gap:16px" ${a(3, 2.0, 'up')}>
      ${['screenshot: only-on-failure', 'video: retain-on-failure', 'trace: retain-on-failure'].map(t => `<span class="pill">${t}</span>`).join('')}</div>`
  },

  // ───────────────────────────── 2.8 one click
  {
    section: '2.8', title: 'Inside one await locator.click()',
    captions: [
      'Now zoom in even further, into one line: <b>await locator.click()</b>. Five things happen.',
      'One: find the elements matching the locator. More than one is a strict mode error. None means keep retrying, because the element may still appear.',
      'Two: wait until it is visible, stable, enabled and receives events. Three: scroll it into view.',
      'Four: move the mouse to the centre of the element, press and release. Five: return. Click does not wait for whatever the click triggers, like a navigation or an API call.',
      'That is why the next line should be a web-first assertion: it does the waiting for the result.',
      'If step one or two doesn’t succeed before the timeout, the error shows the locator and a log of every attempt, like an element covered by the cookie banner. Read that log first.'
    ],
    html: `<div class="col" style="position:absolute;left:0;top:0;width:820px;gap:12px">
      ${[['1', 'find the element(s)', '> 1 → strict error · 0 → retry', 1], ['2', 'wait: visible, stable, enabled, receives events', '', 2], ['3', 'scroll into view', '', 2],
         ['4', 'mouse to the centre · down · up', '', 3], ['5', 'return', 'does not wait for what the click triggers', 3]]
        .map(([n, t, s, k], i) => `<div class="card" style="display:flex;gap:18px;align-items:center;padding:14px 20px" ${a(k as number, 0.4 + (i === 2 ? 2.4 : i === 4 ? 2.6 : 0), 'left')}>
          <span class="huge info" style="font-size:40px;width:36px">${n}</span><div><div style="font-size:24px;font-weight:600">${t}</div>${s ? `<div class="muted" style="font-size:19px">${s}</div>` : ''}</div></div>`).join('')}
    </div>
    <div style="position:absolute;left:880px;top:0;width:800px" ${a(4, 0.3, 'up')}${out(5)}>
      ${code(["await page.getByTestId('nav-login').click();", "await expect(page).toHaveURL(/\\/login/);   // waits"], 4, { size: 23, d: 0.4, marks: [{ line: 1, at: 4, d: 1.4, tone: 'green' }] })}</div>
    <div style="position:absolute;left:880px;top:0;width:800px">${term([
      ['<span class="bad">Error: locator.click: Test timeout of 30000ms</span>', 5, 0.6],
      ['<span class="bad">exceeded.</span>', 5, 0.6],
      ['Call log:', 5, 1.0],
      ['  - waiting for getByTestId(\'add-to-cart\')', 5, 1.4],
      ['  - attempting click action', 5, 1.8],
      ['    - element is visible, enabled and stable', 5, 2.2],
      ['    - <span class="warn">&lt;div class="cookie-banner"&gt;…&lt;/div&gt;</span>', 5, 2.6],
      ['      <span class="warn">intercepts pointer events</span>', 5, 2.6],
      ['  - retrying click action', 5, 3.0]], 'width:800px', 5, 0.3, 19)}</div>`
  },

  // ───────────────────────────── 2.8 headless and files
  {
    section: '2.8', title: 'Headless, headed, and the files Playwright creates',
    captions: [
      'By default browsers run <b>headless</b>, with no window. It’s faster, and it works on CI servers that have no screen. <b>--headed</b> shows the window, and the behaviour is the same.',
      'Playwright also creates some folders. <b>test-results</b> holds the traces, screenshots and videos of the last run. <b>playwright-report</b> holds the HTML report. Don’t commit either.',
      'Our <b>.auth</b> folder holds the saved sign-in state. Never commit it: it contains tokens. It belongs in .gitignore.',
      'Snapshot folders hold the baseline images for visual tests, which you’ll meet in Part 9. Those you do commit, because they are the expected result.'
    ],
    html: `<div class="col" style="position:absolute;left:0;top:0;width:520px">
      ${card(0, 0.3, `<h4 class="info">headless (default)</h4><p>No window. Faster. Runs on CI servers without a screen.</p>`, 'binfo')}
      ${card(0, 1.6, `<h4 class="good">--headed</h4><p>Shows the window so you can watch. Same behaviour.</p>`, 'bgood')}
    </div>
    <div style="position:absolute;left:590px;top:0;width:1090px;display:grid;grid-template-columns:300px 1fr 200px;font-size:23px">
      ${[['Folder', 'Content', 'Commit?', 1, 0], ['test-results/', 'traces, screenshots, videos of the last run', '<span class="bad">no</span>', 1, 0.6], ['playwright-report/', 'the HTML report', '<span class="bad">no</span>', 1, 1.6],
         ['.auth/', 'saved sign-in state with tokens', '<b class="bad">never</b>', 2, 0.3], ['*-snapshots/', 'visual baselines (Part 9)', '<span class="good">yes</span>', 3, 0.3]]
        .map(([f, c, g, k, d], i) => [f, c, g].map((x, j) => `<div style="padding:18px 16px;border-top:1px solid rgba(111,180,240,.18);${i === 0 ? 'font-weight:700' : ''}${j === 0 && i > 0 ? ';font-family:JetBrains Mono,monospace;color:#79c0ff;font-size:21px' : ''}" ${a(k as number, (d as number) + j * 0.25, 'fade')}>${x}</div>`).join('')).join('')}
    </div>`
  },

  // ───────────────────────────── 2.7 practice
  {
    section: '2.7', title: 'Practical task: your first spec file',
    captions: [
      'Your turn. Create <b>tests/ui/my-first.spec.ts</b> with three tests. Test one: the shop shows at least twelve product cards.',
      'toHaveCount can’t say “at least”. So wait until the first card is visible, then compare count with toBeGreaterThanOrEqual. count doesn’t retry, which is why the wait comes first.',
      'Test two: product 8 shows the price 38.99 inside product-detail. Test three: the cart icon opens /cart and shows the empty-cart message.',
      'Add a beforeEach that opens the shop, tag test one as smoke and run only it. Then run the file headed and in UI mode, and try codegen on the login page.'
    ],
    html: `<div class="col" style="position:absolute;left:0;top:0;width:640px;gap:12px">
      ${[['1', 'at least 12 product cards on /shop', 0, 1.0], ['2', '/product/8 shows $38.99 in product-detail', 2, 0.4], ['3', 'cart icon → /cart shows cart-empty', 2, 2.4],
         ['4', 'beforeEach opens /shop · tag @smoke', 3, 0.4], ['5', '--headed, --ui, codegen on /login', 3, 1.8]]
        .map(([n, t, k, d]) => `<div class="card" style="padding:14px 20px;font-size:22px" ${a(k as number, d as number, 'right')}><span class="info mono">${n}</span>  ${t}</div>`).join('')}
    </div>
    ${code(["const cards = page.getByTestId('product-card');", "await expect(cards.first()).toBeVisible();      // wait for the list", "expect(await cards.count()).toBeGreaterThanOrEqual(12);"], 1,
      { size: 22, d: 0.5, title: 'test one: “at least”', style: 'position:absolute;left:700px;top:0;width:980px', marks: [{ line: 1, at: 1, d: 3.0, tone: 'amber' }, { line: 2, at: 1, d: 4.0, tone: 'green' }] })}
    <div class="note" style="left:760px;top:260px" ${a(1, 5.0, 'pop')}>count() reads once, so wait first</div>`
  },

  // ───────────────────────────── interview
  {
    section: 'Q&A', title: 'Interview practice',
    captions: [
      'Interview practice. What is a browser context? An isolated profile inside one browser, with its own cookies and storage, created in milliseconds, one per test.',
      'What does auto-waiting check before a click? Attached, visible, stable, enabled, and receives events. For fill, it also checks that the field is editable.',
      'What is strict mode? An action, or an assertion about one element, fails if the locator matches more than one element. Fix it with a more specific locator.',
      'beforeAll or global setup? beforeAll runs once per worker. Global setup runs once per run, before any worker starts. So you sign in once, in global setup.',
      'Why test WebKit? It is the engine behind Safari. Running it on Linux CI is the cheapest way to catch Safari-only bugs, though it isn’t identical to Safari on a Mac.'
    ],
    html: `<div class="col" style="gap:12px">
      ${[['What is a browser context?', 'an isolated profile: own cookies and storage · milliseconds · one per test'], ['What does auto-waiting check?', 'attached · visible · stable · enabled · receives events (+ editable for fill)'],
         ['What is strict mode?', 'one locator must match one element for actions → make it specific'], ['beforeAll or global setup?', 'beforeAll: per worker · global setup: once per run'],
         ['Why test WebKit?', 'Safari’s engine: catches Safari-only bugs cheaply on Linux CI']]
        .map(([q, ans], i) => `<div class="card" style="padding:14px 22px;display:flex;gap:24px;align-items:center" ${a(i, 0.3, 'right')}>
          <div style="font-size:23px;font-weight:700;width:460px">${q}</div><div class="muted" style="font-size:21px" ${a(i, 2.0, 'fade')}>${ans}</div></div>`).join('')}
    </div>`
  },

  // ───────────────────────────── recap
  {
    section: 'Recap', title: 'What to remember',
    captions: [
      'Let’s recap. Playwright is the library, Playwright Test is the runner. Every test gets a fresh context. Auto-waiting and web-first assertions replace sleeps.',
      'The config decides timeouts, retries, workers, evidence and projects. Tests receive fixtures like page, and a locator used for an action must match exactly one element.',
      'beforeAll runs per worker, global setup per run. Codegen finds locators, and UI mode and traces explain failures.',
      'Now open the practice project, run first.spec.ts headed, and write your own three tests. Next up, Part 3: locators and interactions.'
    ],
    html: `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:18px">
      ${[[0, 'library + test runner'], [0, 'a fresh context per test'], [0, 'auto-wait, no sleeps'], [1, 'config: timeouts, retries'], [1, 'fixtures like page'], [1, 'one locator, one element'],
         [2, 'beforeAll: per worker'], [2, 'global setup: per run'], [2, 'codegen · UI mode · traces']]
        .map(([at, t], i, all) => `<div class="card bgood" style="display:flex;gap:16px;align-items:center;padding:20px 22px" ${a(at as number, 0.4 + all.slice(0, i).filter(x => x[0] === at).length * 0.7, 'pop')}><span class="check ok">✓</span><span style="font-size:25px">${t}</span></div>`).join('')}
    </div>
    <div style="position:absolute;left:0;right:0;top:400px;display:flex;justify-content:center;gap:40px;align-items:center" ${a(3, 0.5, 'up')}>
      <div class="card binfo" style="text-align:center;padding:20px 40px"><div class="label">try it now</div><div class="big" style="font-size:30px;margin-top:6px">npx playwright test first --headed</div></div>
      <div class="big muted">→</div>
      <div class="card" style="text-align:center;padding:20px 40px"><div class="label">next</div><div style="font-size:32px;font-weight:700;margin-top:6px">Part 3 · Locators and interactions</div></div>
    </div>`
  }
];
