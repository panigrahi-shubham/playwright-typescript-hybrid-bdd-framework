// Runs every Part 1 example in order: npm run basics
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';

const files = readdirSync(__dirname).filter(f => /^\d\d-.*\.ts$/.test(f)).sort();
for (const f of files) {
  console.log(`\n===== ${f} =====`);
  try { execFileSync(process.execPath, [require.resolve('tsx/cli'), path.join(__dirname, f)], { stdio: 'inherit' }); }
  catch (error) {
    if (f.startsWith('04-')) console.log(`(${f} exited with an error code on purpose)`);
    else console.log(`(${f} failed: ${(error as Error).message})`);
  }
}
