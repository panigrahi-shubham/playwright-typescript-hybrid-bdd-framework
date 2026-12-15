// Part 1.9: asynchronous code in depth: the event loop, sequential vs parallel, allSettled, race, retry.
export {};
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

// 1) Order of execution: synchronous code first, then promise callbacks (microtasks), then timers.
async function eventLoopDemo() {
  const order: string[] = [];
  setTimeout(() => order.push('timer'), 0);
  Promise.resolve().then(() => order.push('promise'));
  order.push('sync');
  await sleep(10);
  console.log('order:', order.join(' → '));            // sync → promise → timer
}

// A fake API call that takes `ms` and fails when asked to.
async function fakeCall(name: string, ms: number, fail = false): Promise<string> {
  await sleep(ms);
  if (fail) throw new Error(`${name} failed`);
  return `${name} ok`;
}

async function main() {
  await eventLoopDemo();

  // 2) Sequential: each await waits for the previous one. 3 × 100 ms ≈ 300 ms.
  let t = Date.now();
  for (const n of ['a', 'b', 'c']) await fakeCall(n, 100);
  console.log(`sequential: ${Date.now() - t} ms`);

  // 3) Parallel: start all, then wait for all. ≈ 100 ms.
  t = Date.now();
  await Promise.all(['a', 'b', 'c'].map(n => fakeCall(n, 100)));
  console.log(`parallel:   ${Date.now() - t} ms`);

  // 4) Promise.all fails fast on the first error; allSettled reports every result.
  try { await Promise.all([fakeCall('x', 20), fakeCall('y', 10, true)]); }
  catch (e) { console.log('all  →', (e as Error).message); }
  const settled = await Promise.allSettled([fakeCall('x', 20), fakeCall('y', 10, true)]);
  console.log('allSettled →', settled.map(s => (s.status === 'fulfilled' ? s.value : `rejected: ${s.reason.message}`)));

  // 5) race: a timeout wrapper. Whichever settles first wins.
  const withTimeout = <T>(p: Promise<T>, ms: number) =>
    Promise.race([p, sleep(ms).then(() => { throw new Error(`timed out after ${ms} ms`); })]);
  console.log('race →', await withTimeout(fakeCall('fast', 20), 100));
  await withTimeout(fakeCall('slow', 200), 50).catch(e => console.log('race →', e.message));

  // 6) A generic retry with backoff. (In Playwright tests prefer expect.poll / toPass, Part 4.)
  let attempts = 0;
  async function retry<T>(fn: () => Promise<T>, times: number, delayMs = 20): Promise<T> {
    for (let i = 1; ; i++) {
      try { return await fn(); }
      catch (e) { if (i >= times) throw e; await sleep(delayMs * i); }
    }
  }
  const result = await retry(() => fakeCall('flaky', 5, ++attempts < 3), 5);
  console.log(`retry → ${result} after ${attempts} attempts`);

  // 7) The classic bug: forEach does not wait for async callbacks.
  const done: string[] = [];
  ['p', 'q'].forEach(async n => { done.push(await fakeCall(n, 10)); });
  console.log('forEach finished with', done.length, 'results (expected 2!)');
  await sleep(30);
  console.log('…and later it has', done.length, '— use for…of or Promise.all instead');
}
main();
