// Part 1.5: functions in depth: parameters, return types, callbacks, closures, higher-order functions.
export {};

// Optional (?) and default (=) parameters. Optional ones must come after required ones.
function formatPrice(amount: number, currency = 'USD', showCode?: boolean): string {
  const text = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  return showCode ? `${text} (${currency})` : text;
}

// Rest parameter: any number of arguments, received as an array.
function total(...prices: number[]): number {
  return prices.reduce((sum, p) => sum + p, 0);
}

// A function TYPE: describes the shape of a function, like an interface describes an object.
type Validator = (value: string) => string | null;          // returns an error message or null
const required: Validator = value => (value.trim() ? null : 'is required');
const maxLength = (max: number): Validator => value =>        // a function that RETURNS a function
  value.length <= max ? null : `must be at most ${max} characters`;

// Callback: a function passed to another function, which calls it later.
function validate(field: string, value: string, rules: Validator[]): string[] {
  return rules.map(rule => rule(value)).filter((e): e is string => e !== null).map(e => `${field} ${e}`);
}

// Closure: the inner function remembers variables of the function that created it.
function makeCounter(prefix: string) {
  let n = 0;
  return () => `${prefix}-${String(++n).padStart(3, '0')}`;
}
const nextTestId = makeCounter('TC');

// Overloads: one function, two call signatures, one implementation.
function findUser(id: number): { id: number; name: string };
function findUser(name: string): { id: number; name: string };
function findUser(key: number | string) {
  const users = [{ id: 1, name: 'standard_user' }, { id: 2, name: 'seller_user' }];
  const user = users.find(u => (typeof key === 'number' ? u.id === key : u.name === key));
  if (!user) throw new Error(`No user ${key}`);
  return user;
}

// void: returns nothing useful. never: never returns (always throws or loops forever).
function log(message: string): void { console.log(`  · ${message}`); }
function fail(message: string): never { throw new Error(message); }

console.log(formatPrice(38.99), formatPrice(38.99, 'INR', true));
console.log('total:', total(38.99, 29.5, 64));
console.log(validate('Username', '   ', [required, maxLength(20)]));
console.log(validate('Username', 'a_very_long_username_indeed', [required, maxLength(20)]));
console.log(nextTestId(), nextTestId(), nextTestId());
console.log(findUser(2).name, findUser('standard_user').id);
log('void functions return undefined');
try { fail('stop here'); } catch (e) { console.log('caught:', (e as Error).message); }
