// Part 1.6: union types and narrowing: how TypeScript knows which type you have at each line.
export {};

// typeof narrowing on primitives
function describe(value: string | number | boolean): string {
  if (typeof value === 'string') return `text of length ${value.length}`;   // here value: string
  if (typeof value === 'number') return `number ${value.toFixed(2)}`;       // here value: number
  return value ? 'yes' : 'no';                                              // here value: boolean
}

// Truthiness and null checks
function greet(name?: string | null): string {
  if (!name) return 'Hello, guest';          // covers undefined, null and ''
  return `Hello, ${name.toUpperCase()}`;      // name: string
}

// Discriminated union: every member has the same literal property ("kind"), with different values.
type ApiResult =
  | { kind: 'ok'; status: 200 | 201; body: { id: number } }
  | { kind: 'validation'; status: 422; fields: Record<string, string> }
  | { kind: 'error'; status: number; message: string };

function explain(r: ApiResult): string {
  switch (r.kind) {
    case 'ok': return `created/read id ${r.body.id}`;
    case 'validation': return `invalid fields: ${Object.keys(r.fields).join(', ')}`;
    case 'error': return `HTTP ${r.status}: ${r.message}`;
    default: {
      const unreachable: never = r;            // compile error here if a new kind is added and not handled
      return unreachable;
    }
  }
}

// "in" narrowing and instanceof narrowing
type Shopper = { username: string; cart: number[] };
type Seller = { username: string; store: string };
function home(u: Shopper | Seller): string {
  return 'store' in u ? `/seller (${u.store})` : `/shop (${u.cart.length} in cart)`;
}
function messageOf(e: unknown): string {
  if (e instanceof Error) return e.message;     // e: Error
  if (typeof e === 'string') return e;
  return JSON.stringify(e);
}

// A user-defined type guard: "value is Product" teaches TypeScript your own check.
interface Product { id: number; name: string; price: number }
function isProduct(value: unknown): value is Product {
  return typeof value === 'object' && value !== null
    && typeof (value as Product).id === 'number'
    && typeof (value as Product).name === 'string'
    && typeof (value as Product).price === 'number';
}

// unknown vs any: unknown forces you to check before use; any switches type checking off.
const fromApi: unknown = JSON.parse('{"id":8,"name":"LED Desk Lamp","price":38.99}');
if (isProduct(fromApi)) console.log('guarded:', fromApi.name, fromApi.price);

console.log(describe('lamp'), '|', describe(38.987), '|', describe(false));
console.log(greet(), '|', greet(''), '|', greet('asha'));
console.log(explain({ kind: 'ok', status: 201, body: { id: 42 } }));
console.log(explain({ kind: 'validation', status: 422, fields: { price: 'required', sku: 'required' } }));
console.log(explain({ kind: 'error', status: 403, message: 'not_owner' }));
console.log(home({ username: 'standard_user', cart: [8, 8] }), '|', home({ username: 'seller_user', store: 'Keyhaus Store' }));
console.log(messageOf(new Error('boom')), '|', messageOf('plain text'), '|', messageOf({ code: 42 }));
