// Part 1.8: errors, Map/Set, strings, regular expressions, dates and JSON: the everyday toolbox of test code.
export {};

// Custom error classes carry extra data and can be told apart with instanceof.
class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}
function checkStatus(status: number, body: { error?: string; code?: string }): void {
  if (status >= 400) throw new ApiError(status, body.code ?? 'unknown', body.error ?? `HTTP ${status}`);
}
try {
  checkStatus(403, { error: 'You do not own this product', code: 'not_owner' });
} catch (e) {
  if (e instanceof ApiError && e.status === 403) console.log(`${e.name} ${e.status} ${e.code}: ${e.message}`);
  else throw e;                           // never swallow errors you did not expect
}

// Map: key → value with any key type, keeps insertion order. Set: unique values.
const stockBySku = new Map<string, number>([['SL-HOM-008', 44], ['SL-TOY-021', 7]]);
stockBySku.set('SL-BOO-003', 0);
const outOfStock = [...stockBySku].filter(([, stock]) => stock === 0).map(([sku]) => sku);
const categories = new Set(['Home', 'Books', 'Home', 'Toys', 'Books']);
console.log('size', stockBySku.size, 'has lamp?', stockBySku.has('SL-HOM-008'), 'out of stock:', outOfStock, 'categories:', [...categories]);

// Strings
const priceText = '  Price: $1,234.50 ';
const amount = Number(priceText.replace(/[^0-9.]/g, ''));                 // 1234.5
console.log(amount, '|', 'led desk lamp'.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' '),
  '|', 'SL-HOM-008'.startsWith('SL-'), '|', 'Order ORD-7'.includes('ORD-'), '|', 'x'.padEnd(3, '.'), '|', priceText.trim());

// Regular expressions: test, match with groups, replace
const orderLine = 'Order ORD-20261215-0042 placed for $116.97';
const m = orderLine.match(/ORD-(\d{8})-(\d{4}).*\$(\d+\.\d{2})/);
if (m) { const [, date, seq, total] = m; console.log({ date, seq, total: Number(total) }); }
console.log(/^[\w.+-]+@[\w-]+\.[\w.]+$/.test('asha@example.test'), /^\d{6}$/.test('50008'));

// Dates: always be explicit about time zones in tests.
const placed = new Date('2026-12-15T10:30:00Z');
const delivery = new Date(placed.getTime() + 3 * 24 * 60 * 60 * 1000);   // + 3 days
console.log(placed.toISOString(), '→', delivery.toISOString().slice(0, 10),
  '|', delivery.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }));

// JSON: parse gives `any`, so give it a type (and validate it in real tests, Part 7).
interface CartLine { productId: number; qty: number }
const parsed = JSON.parse('[{"productId":8,"qty":3}]') as CartLine[];
console.log(JSON.stringify({ lines: parsed, count: parsed.length }), '|', JSON.stringify(parsed[0], null, 2).split('\n').length, 'lines when pretty');

// Spread and destructuring with defaults: copy and change without mutating the original
const base = { username: 'standard_user', role: 'customer', locale: 'en-IN' };
const seller = { ...base, username: 'seller_user', role: 'seller' };
const { locale = 'en-US', timezone = 'Asia/Kolkata' } = base as typeof base & { timezone?: string };
console.log(base.username, seller.username, locale, timezone);
