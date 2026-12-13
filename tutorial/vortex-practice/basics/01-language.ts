// Part 1, chapters 1-8: variables, types, operators, conditions, loops, functions, arrays, objects, strings.
export {}; // makes this file a module, so its names do not clash with other files
const site = 'Vortex QA';            // const: cannot be reassigned
let attempts = 0;                     // let: can change
attempts += 1;
const price: number = 38.99;
const inStock: boolean = true;
const tags: string[] = ['smoke', 'cart'];

const priceWithTax = Number((price * 1.08).toFixed(2));
const isCheap = price < 50 && inStock;          // logical AND
const status = isCheap ? 'buy' : 'wait';        // ternary

function shippingFor(subtotal: number): number {
  if (subtotal >= 100) return 0;
  else if (subtotal >= 50) return 2.99;
  return 5.99;
}
const label = (count: number) => (count === 1 ? '1 product' : `${count} products`); // arrow function

const products = [
  { id: 8, name: 'LED Desk Lamp', price: 38.99, stock: 44 },
  { id: 3, name: 'Clean Code', price: 29.5, stock: 0 },
  { id: 21, name: 'Robot Kit', price: 64, stock: 7 }
];
const available = products.filter(p => p.stock > 0);
const names = available.map(p => p.name);
const lamp = products.find(p => p.id === 8);
const total = available.reduce((sum, p) => sum + p.price, 0);
const { name, ...rest } = lamp!;                 // destructuring

for (const p of products) {
  switch (true) {
    case p.stock === 0: console.log(`${p.name}: out of stock`); break;
    case p.stock <= 5: console.log(`${p.name}: low stock`); break;
    default: console.log(`${p.name}: in stock`);
  }
}
console.log({ site, attempts, priceWithTax, status, shipping: shippingFor(total), label: label(names.length), name, rest, tags: tags.join(', ').toUpperCase() });
