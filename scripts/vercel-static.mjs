/* Copies the public files for Vercel's CDN. index.html is left out: the server renders every page. */
import { cp, rm } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'vercel-static');
const index = path.join(root, 'web/dist/client/index.html');

await rm(out, { recursive: true, force: true });
await cp(path.join(root, 'web/dist/client'), out, { recursive: true, filter: (source) => path.resolve(source) !== index });
