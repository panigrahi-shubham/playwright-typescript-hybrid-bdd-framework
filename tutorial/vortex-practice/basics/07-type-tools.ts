// Part 1.7: tools that build new types from existing ones: keyof, typeof, utility types, as const, satisfies.
export {};

interface Product { id: number; sku: string; name: string; price: number; stock: number; category: string }

type ProductKey = keyof Product;                         // 'id' | 'sku' | 'name' | 'price' | 'stock' | 'category'
type NewProduct = Omit<Product, 'id'>;                   // what you POST: everything except the server's id
type ProductPatch = Partial<Pick<Product, 'price' | 'stock' | 'name'>>;   // what you PATCH: some fields, all optional
type PriceList = Record<string, number>;                 // { [sku: string]: number }
type FrozenProduct = Readonly<Product>;                  // no property can be reassigned

// Indexed access: the type of one property.
type Price = Product['price'];                           // number

// as const: keep literal values and make everything readonly. Great for fixed test data.
const ROLES = ['customer', 'seller', 'support', 'admin'] as const;
type Role = (typeof ROLES)[number];                      // 'customer' | 'seller' | 'support' | 'admin'

// satisfies: check a value against a type but keep its exact, narrower type.
const TEST_CARDS = {
  success: '4242 4242 4242 4242',
  declined: '4000 0000 0000 0002'
} satisfies Record<string, string>;
type CardName = keyof typeof TEST_CARDS;                 // 'success' | 'declined' (Record alone would give string)

// Types that come from functions
function makeOrder(items: number[]) { return { id: `ORD-${items.length}`, items, createdAt: new Date() }; }
type Order = ReturnType<typeof makeOrder>;
type MakeOrderArgs = Parameters<typeof makeOrder>;       // [items: number[]]
async function loadProduct(): Promise<Product> { return { id: 8, sku: 'SL-HOM-008', name: 'LED Desk Lamp', price: 38.99, stock: 44, category: 'Home' }; }
type Loaded = Awaited<ReturnType<typeof loadProduct>>;   // Product (the Promise is unwrapped)

// A generic function that uses keyof: read any property with the right type.
function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map(item => item[key]);
}

// Mapped type: build a type by looping over keys.
type Checks<T> = { [K in keyof T]: (value: T[K]) => boolean };
const productChecks: Partial<Checks<Product>> = {
  price: p => p >= 0,
  sku: s => /^[A-Z]{2,}-[A-Z0-9-]+$/.test(s)
};

async function main() {
  const lamp: Loaded = await loadProduct();
  const create: NewProduct = { sku: 'TUT-1', name: 'Desk Mat', price: 25, stock: 20, category: 'Home' };
  const patch: ProductPatch = { price: 19.5 };
  const prices: PriceList = { 'SL-HOM-008': 38.99 };
  const frozen: FrozenProduct = lamp;
  // frozen.price = 1;          // ✗ error: Cannot assign to 'price' because it is a read-only property
  const role: Role = 'seller';
  const card: CardName = 'declined';
  const order: Order = makeOrder([8, 8]);
  const args: MakeOrderArgs = [[1, 2]];
  const price: Price = frozen.price;

  console.log({ create, patch, prices, role, card: TEST_CARDS[card], orderId: order.id, args, price });
  console.log('names:', pluck([lamp, { ...lamp, id: 9, name: 'Lamp Shade' }], 'name'));
  console.log('checks:', productChecks.price!(lamp.price), productChecks.sku!(lamp.sku), productChecks.sku!('bad sku'));
  const keys: ProductKey[] = ['price', 'stock'];
  console.log('keys:', keys.join(', '), '| roles:', ROLES.join(', '));
}
main();
