// Part 1, chapters 9-11: promises, async/await, try/catch/finally, modules (this file imports nothing but fetch).
export {}; // makes this file a module, so its names do not clash with other files
const BASE = process.env.BASE_URL ?? 'http://localhost:3000';

function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getProduct(id: number): Promise<{ id: number; name: string; price: number }> {
  const res = await fetch(`${BASE}/api/products/${id}`);
  if (!res.ok) throw new Error(`Product ${id}: HTTP ${res.status}`);
  return res.json() as Promise<{ id: number; name: string; price: number }>;
}

async function main() {
  console.time('two products in parallel');
  const [lamp, other] = await Promise.all([getProduct(8), getProduct(1)]); // both requests at once
  console.timeEnd('two products in parallel');
  console.log(lamp.name, other.name);

  try {
    await getProduct(999999);
  } catch (error) {
    console.log('Expected failure:', (error as Error).message);
  } finally {
    console.log('finally always runs');
  }
  await wait(100);
}
main();
