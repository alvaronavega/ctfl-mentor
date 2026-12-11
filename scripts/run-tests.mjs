import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testDirectory = path.join(projectRoot, 'tests');
const files = readdirSync(testDirectory)
  .filter((file) => file.endsWith('.test.ts'))
  .sort()
  .map((file) => path.join(testDirectory, file));

if (files.length === 0) throw new Error('Nenhum teste encontrado.');

const result = spawnSync(process.execPath, ['--import', 'tsx', '--test', ...files], {
  cwd: projectRoot,
  env: { ...process.env, APP_ENV: 'test' },
  stdio: 'inherit',
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
