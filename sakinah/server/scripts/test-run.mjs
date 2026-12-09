/**
 * The test suite, started the same way on every platform.
 *
 * `NODE_ENV=test node --test test/*.test.mjs` is a POSIX shell line: cmd.exe and
 * Windows PowerShell have no `VAR=value command` form, and cmd.exe does not
 * expand the glob, so on Windows it either fails outright or runs nothing. This
 * wrapper sets the variable in the child's environment and hands node an
 * explicit list of files, which every shell treats identically.
 */
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const dir = path.join(import.meta.dirname, '..', 'test');
const files = readdirSync(dir)
  .filter((name) => name.endsWith('.test.mjs'))
  .sort()
  .map((name) => path.join(dir, name));

if (files.length === 0) {
  console.error('no test files found in', dir);
  process.exit(1);
}

const result = spawnSync(process.execPath, ['--test', ...files], {
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'test' },
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
