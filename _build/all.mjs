// Everything that is generated, in order: the guide and its data pages from the live game, then the posts, lists, feed and sitemap.
//   node _build/all.mjs --game /path/to/the/live/game
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
for (const t of ['guide.mjs', 'wiki.mjs', 'build.mjs']) execFileSync(process.execPath, [join(here, t), ...args], { stdio: 'inherit', cwd: join(here, '..') });
