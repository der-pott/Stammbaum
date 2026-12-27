// The live site sits behind a proxy that lets browsers keep scripts and
// styles for hours. index.html is always fetched fresh, so it names each file
// with the start of its content hash: a changed file gets a new address and
// reaches every browser with the next page load.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const html = readFileSync(join(pub, 'index.html'), 'utf8');

for (const file of ['stammbaum.js', 'styles.css', 'layout_geom.js']) {
  test(`index.html nennt ${file} mit dem Hash seines Inhalts`, () => {
    const hash = createHash('sha256').update(readFileSync(join(pub, file))).digest('hex').slice(0, 10);
    const found = html.match(new RegExp(`${file.replace('.', '\\.')}\\?v=([0-9a-z]+)`));
    assert.ok(found, `${file}?v=... fehlt in index.html`);
    assert.equal(found[1], hash, `nach einer Aenderung an ${file}: node scripts/stamp_assets.mjs`);
  });
}
