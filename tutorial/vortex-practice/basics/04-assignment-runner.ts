// Part 1 practical assignment: store test cases, run validations, print PASS/FAIL.
export {}; // makes this file a module, so its names do not clash with other files
// This is a tiny test runner. Playwright Test does the same job, with far more features.
const BASE = process.env.BASE_URL ?? 'http://localhost:3000';

interface TestCase { id: string; title: string; run: () => Promise<void> }
interface Result { id: string; title: string; status: 'PASS' | 'FAIL'; ms: number; error?: string }

function assertEqual<T>(actual: T, expected: T, what: string): void {
  if (actual !== expected) throw new Error(`${what}: expected ${String(expected)}, got ${String(actual)}`);
}

const cases: TestCase[] = [
  { id: 'TC-01', title: 'Products API answers 200', run: async () => {
    const res = await fetch(`${BASE}/api/products?limit=1`);
    assertEqual(res.status, 200, 'status');
  } },
  { id: 'TC-02', title: 'Product 8 is the LED Desk Lamp', run: async () => {
    const p = await (await fetch(`${BASE}/api/products/8`)).json();
    assertEqual(p.name, 'LED Desk Lamp', 'name');
  } },
  { id: 'TC-03', title: 'Wrong password is rejected with 401', run: async () => {
    const res = await fetch(`${BASE}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'standard_user', password: 'nope' }) });
    assertEqual(res.status, 401, 'status');
  } },
  { id: 'TC-04', title: 'Deliberately failing case (shows a FAIL)', run: async () => {
    const p = await (await fetch(`${BASE}/api/products/8`)).json();
    assertEqual(p.price, 1, 'price');
  } }
];

async function runAll(): Promise<void> {
  const results: Result[] = [];
  for (const tc of cases) {
    const start = Date.now();
    try {
      await tc.run();
      results.push({ id: tc.id, title: tc.title, status: 'PASS', ms: Date.now() - start });
    } catch (e) {
      results.push({ id: tc.id, title: tc.title, status: 'FAIL', ms: Date.now() - start, error: (e as Error).message });
    }
  }
  console.table(results);
  const failed = results.filter(r => r.status === 'FAIL').length;
  console.log(`${results.length - failed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}
runAll();
