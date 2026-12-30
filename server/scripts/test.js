// Windows terminals may open this folder as c:\ instead of C:\. Vitest then loads itself twice
// and fails, so it is started from the folder's real path.
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import path from 'node:path';

const root = realpathSync.native(path.join(import.meta.dirname, '..'));
const vitest = path.join(root, 'node_modules', 'vitest', 'vitest.mjs');
const { status } = spawnSync(process.execPath, [vitest, 'run', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' });
process.exit(status ?? 1);
