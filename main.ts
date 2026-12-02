// makefun nonogram entry: parent driver. Spawns one child worker per instance so a
// worker crash (rare wasm/V8 fault on large instances) degrades to a valid empty
// grid for that instance only, never losing the others. Fully deterministic:
// fixed seeds, fixed work budgets, no clocks, sequential execution.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const selfDir = new URL('.', import.meta.url).pathname;
const ids = [];
for (let k = 1; k <= 10; k++) ids.push('i' + String(k).padStart(3, '0'));

function dimsOf(id) {
  try {
    const t = readFileSync(`/input/${id}/puzzle.txt`, 'utf8');
    const first = t.split('\n', 1)[0].trim().split(/\s+/).map(Number);
    return first;
  } catch { return null; }
}

function writeFallback(id, W, H) {
  mkdirSync(`/output/${id}`, { recursive: true });
  const row = '.'.repeat(W) + '\n';
  writeFileSync(`/output/${id}/solution.txt`, row.repeat(H));
}

for (const id of ids) {
  const d = dimsOf(id);
  if (!d) continue;
  const [W, H] = d;
  let done = false;
  try {
    const r = spawnSync(process.execPath, ['--single-threaded', selfDir + 'worker.mjs', String(parseInt(id.slice(1), 10)), '30000', '1'], {
      maxBuffer: 1 << 20,
      stdio: ['ignore', 'ignore', 'ignore'],
    });
    if (r.status === 0 && existsSync(`/output/${id}/solution.txt`)) {
      const sol = readFileSync(`/output/${id}/solution.txt`, 'utf8');
      const lines = sol.trim().split('\n');
      if (lines.length === H && lines.every(l => l.length === W)) done = true;
    }
  } catch {}
  if (!done) writeFallback(id, W, H);
}
