// Runs every Part 1 example in order: npm run basics
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';

const files = readdirSync(__dirname).filter(f => /^\d\d-.*\.ts$/.test(f)).sort();
for (const f of files) {
  console.log(`\n===== ${f} =====`);
  try { execFileSync('npx', ['tsx', path.join(__dirname, f)], { stdio: 'inherit' }); }
  catch { console.log(`(${f} exited with an error code — 04 does this on purpose)`); }
}
