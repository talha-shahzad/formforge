/**
 * Shared access to free-exercise-db (https://github.com/yuhonas/free-exercise-db), the public-domain
 * database the app's photos, technique steps and muscle lists come from.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const RAW = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main';
const CACHE = join(ROOT, 'node_modules', '.cache', 'formforge', 'exercises.json');

/** Folder or id that is safe as an Android resource path. */
export const slug = (id) => id.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

export async function fetchBuffer(url, attempts = 5) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (i >= attempts) throw new Error(`${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
}

/** The whole database, downloaded once and cached under node_modules/.cache. */
export async function loadDatabase() {
  if (!existsSync(CACHE)) {
    mkdirSync(dirname(CACHE), { recursive: true });
    writeFileSync(CACHE, await fetchBuffer(`${RAW}/dist/exercises.json`));
  }
  return JSON.parse(readFileSync(CACHE, 'utf8'));
}

/** Every database id referenced by a `source: '...'` line in the given data files. */
export function sourcesIn(...files) {
  const ids = new Set();
  for (const f of files) {
    if (!existsSync(f)) continue;
    for (const m of readFileSync(f, 'utf8').matchAll(/source: '((?:[^'\\]|\\.)+)'/g)) ids.add(m[1].replace(/\\'/g, "'"));
  }
  return [...ids].sort();
}
