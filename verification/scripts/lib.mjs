// Shared helpers. Zero dependencies (Node 20+ for global fetch).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const UA = 'OpenWard-verification/1.0 (build-time; open-source clinical education)';
export const today = () => new Date().toISOString().slice(0, 10);
export const sha256 = (s) => createHash('sha256').update(s).digest('hex');

// Polite fetch with retry. NCBI asks for <=3 req/s without a key; we stay under that.
let last = 0;
export async function getJSON(url, { minGapMs = 400, tries = 3 } = {}) {
  for (let i = 1; ; i++) {
    const wait = last + minGapMs - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return await res.json();
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((r) => setTimeout(r, 1000 * i));
    }
  }
}

export const readJSON = (p) => JSON.parse(readFileSync(p, 'utf8'));
export function writeJSON(p, obj) {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(obj, null, 2) + '\n');
}
export const listJSON = (dir) => {
  try { return readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => join(dir, f)); }
  catch { return []; }
};
export const argFlag = (args, n) => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1] ?? true; };
