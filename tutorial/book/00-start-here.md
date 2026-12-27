<!-- Generated from tutorial/src/00-start-here.md by build-book.ts. Edit the source, not this file. -->

# Start here: how to use this book

This book teaches Playwright with TypeScript, from your first test to an MCP server and an AI testing agent. Every example runs against one site, **Vortex QA**, the practice shop you built. Nothing uses a made-up demo page.

- Live site: <https://vortex-qa.onrender.com>
- Site source: the `vortex-automation-playground` repository
- Practice code: `tutorial/vortex-practice/` next to this book. Every code listing in the book is copied from a file there, and the tests have been run against the site.

## How each part is laid out

Each part follows the same order, so you always know where you are:

1. **Concept**: what it is and why a tester cares.
2. **Syntax**: the smallest form of the API.
3. **Code**: a working file from `vortex-practice/`.
4. **Line by line**: what the important lines do.
5. **Real QA example**: how the same idea shows up on a real project.
6. **Practical task**: something to write yourself, on Vortex QA.
7. **Interview questions**: click a question to see a model answer. Answer it out loud first.
8. **Assessment**: a checklist. Move on when you can tick every box without looking.

## Set up once

You need Node.js 20 or newer and Git.

### 1. Run the site on your machine (recommended for practice)

The local site has **test controls** that the live site does not have: resetting data, a slow-network ("chaos") switch, and seeded data you can wipe. Run it like this:

```bash
git clone https://github.com/panigrahi-shubham/vortex-automation-playground.git
cd vortex-automation-playground
npm ci
# macOS / Linux / Git Bash
SHOPLAB_STORAGE=legacy npm start
# Windows PowerShell
$env:SHOPLAB_STORAGE='legacy'; npm start
```

Open <http://localhost:3000/shop>. `SHOPLAB_STORAGE=legacy` keeps everything in memory, so every restart gives you a clean shop with the seeded accounts below.

### 2. Install the practice project

```bash
cd playwright-typescript-hybrid-bdd-framework/tutorial/vortex-practice
npm ci
npx playwright install chromium     # add firefox webkit for Part 9
cp .env.example .env                # optional: change TEST_ENV or BASE_URL
npx playwright test                 # runs against http://localhost:3000
```

To run against the live site instead: `TEST_ENV=live npx playwright test` (PowerShell: `$env:TEST_ENV='live'; npx playwright test`).

> **Live site limits.** The live site keeps its data in server memory. Data resets when Vercel restarts the server, and two requests can land on two different server copies, so a user you just registered may not exist on the next request. Write and debug tests locally; use the live site for read-only checks such as search, product pages and the smoke suite.

### Seeded accounts

All use the password `secret123`.

| Username | Role | Use it for |
|---|---|---|
| `standard_user` | customer | normal shopping flows |
| `locked_user` | customer | login is refused: "This account is locked" (HTTP 423) |
| `slow_user` | customer | sign-in takes about 3 seconds, for waiting practice |
| `problem_user` | customer | the site's seeded bugs are switched on: find them |
| `mfa_user` | customer | sign-in needs an emailed one-time code (2FA) |
| `admin_user` | admin | admin pages |
| `seller_user`, `seller_two` | seller | seller dashboard; two sellers to test ownership |
| `vortex_retail` | seller | the store's own catalog |
| `support_user` | support | inbox and order support |

### Useful site facts

- Every important element has a `data-testid`. The UI Lab at `/lab` has one card per topic: `lab-dialogs`, `lab-windows`, `lab-mouse`, `lab-dnd`, `lab-controls`, `lab-files`, `lab-waits`, `lab-geo` and more.
- Product 8 is the **LED Desk Lamp**, $38.99, SKU `SL-HOM-008`. Many examples use it.
- Test cards: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined.
- The site keeps the sign-in token in `localStorage` as `shoplab.token`. Setting `shoplab.cookies` to `accepted` hides the cookie banner.

## Map of the practice project

```text
vortex-practice/
├── basics/            Part 1  plain TypeScript exercises (npm run basics)
├── config/            Part 6  environments (local, live)
├── pages/             Part 6  page objects
├── fixtures/          Part 6  custom fixtures, global setup (sign-in once)
├── utils/             Part 6–7 API client, test data, logger, schemas
├── test-data/         Part 6  JSON test data
├── tests/ui/          Parts 2–4, 6 UI tests
├── tests/lab/         Parts 3–4  interactions and waits on /lab
├── tests/advanced/    Parts 5, 9 browser control, accessibility, performance, mobile
├── tests/api/         Part 7  API tests
├── tests/db/          Part 8  database tests (need PostgreSQL)
├── ci/                Part 10 GitHub Actions workflow
├── mcp-server/        Part 12 your own MCP server
├── agent/             Parts 14–15 the AI testing agent
└── playwright.config.ts
```

## Commands you will use

| Command | What it does |
|---|---|
| `npx playwright test` | run everything |
| `npx playwright test tests/ui/login.spec.ts` | one file |
| `npx playwright test -g "declined"` | tests whose title matches |
| `npm run test:smoke` | tests tagged `@smoke` |
| `npx playwright test --ui` | UI mode: watch, time-travel, pick locators |
| `npx playwright test --headed --debug` | step through with the inspector |
| `npx playwright codegen localhost:3000` | record actions into code |
| `npx playwright show-report` | open the last HTML report |
| `npx playwright show-trace test-results/…/trace.zip` | open a trace |
| `npm run typecheck` | TypeScript errors only, no tests |

## Suggested pace

The full plan is in "24-week timeline" near the end. If you have less time: Parts 1–7 are the core of any QA automation job (about 10 weeks at 1–2 hours a day). Parts 8–10 make you ready for a team. Parts 11–15 are the newer AI skills.
