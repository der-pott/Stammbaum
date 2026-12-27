#!/usr/bin/env node
// Writes the content hash of each script and style into its address in
// public/index.html (file?v=<hash>). Run after every change to one of them;
// tests/asset_versions.test.mjs fails until it is done. Reason: the proxy in
// front of the live site lets browsers keep these files for hours, only
// index.html is fetched fresh on every visit.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const index = join(pub, 'index.html');
let html = readFileSync(index, 'utf8');
for (const file of ['stammbaum.js', 'styles.css', 'layout_geom.js']) {
  const hash = createHash('sha256').update(readFileSync(join(pub, file))).digest('hex').slice(0, 10);
  const re = new RegExp(`(${file.replace('.', '\\.')}\\?v=)[0-9a-z]+`);
  if (!re.test(html)) throw new Error(`${file}?v=... not found in index.html`);
  html = html.replace(re, `$1${hash}`);
  console.log(`${file} ${hash}`);
}
writeFileSync(index, html);
