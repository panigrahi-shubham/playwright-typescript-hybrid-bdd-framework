// npm run basics → runs every Part 1 example in order.
import { execSync } from 'node:child_process';
for (const f of ['01-language.ts', '02-async.ts', '03-typescript.ts', '04-assignment-runner.ts']) {
  console.log(`\n===== ${f} =====`);
  try { execSync(`npx tsx basics/${f}`, { stdio: 'inherit' }); } catch { /* the assignment exits 1 on purpose */ }
}
