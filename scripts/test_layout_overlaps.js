#!/usr/bin/env node
// Headless layout regression check: node overlaps, solid-line overlaps, quality.
//
// Runs the SAME computeLayout()/renderTree() the browser does (loaded straight
// from public/stammbaum.js by scripts/layout_harness.mjs), then measures with
// public/layout_geom.js:
//   - node bbox overlaps (computeLayout().overlaps)
//   - collinear overlapping solid line segments
//   - solid line segments through a node (avatar or label)
//   - line crossings and total width (quality numbers, reported only)
// Dashed lines are only those that styles.css really dashes
// (`hypothetical`, `edge-spouse-remote`, see DASHED_CLASS in the harness).
//
// Data source (exactly one; there is no default, never production, see G21):
//   node scripts/test_layout_overlaps.js --file export.json        # {persons, edges}
//   node scripts/test_layout_overlaps.js --db data/stammbaum.db    # needs sqlite3 CLI, read-only
//   BASE=http://localhost:8080 PIN=... node scripts/test_layout_overlaps.js   # running instance
// Optional: --overrides overrides.json  ({personId: {dx}}, as saved by drag-and-drop)
//
// Exit 0 when node overlaps and line overlaps are 0, 1 otherwise, 2 on setup error.

import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRenderer, measure } from './layout_harness.mjs';

const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

async function loadTree() {
  const file = opt('--file');
  if (file) return JSON.parse(readFileSync(file, 'utf8'));
  const db = opt('--db');
  if (db) {
    const q = (sql) => JSON.parse(execFileSync('sqlite3', ['-readonly', '-json', db, sql], { maxBuffer: 1 << 28 }).toString() || '[]');
    return {
      persons: q('SELECT * FROM persons WHERE deleted_at IS NULL'),
      edges: q('SELECT * FROM edges WHERE deleted_at IS NULL'),
    };
  }
  const BASE = process.env.BASE;
  if (!BASE) { console.error('Quelle fehlt: --file <export.json>, --db <stammbaum.db> oder BASE=<url>'); process.exit(2); }
  const loginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ role: process.env.ROLE || 'viewer', pin: process.env.PIN }),
  });
  const cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];
  if (!cookie) { console.error('login failed'); process.exit(2); }
  return (await fetch(`${BASE}/api/tree`, { headers: { cookie } })).json();
}

const tree = await loadTree();
const overrides = opt('--overrides') ? JSON.parse(readFileSync(opt('--overrides'), 'utf8')) : {};
const drawn = createRenderer().render(tree, overrides);
if (!drawn.layout) { console.error('computeLayout returned null'); process.exit(2); }
const m = measure(drawn);
const name = (n) => n.name || n.id;

console.log(`Knoten: ${drawn.nodes.length}, Linien-Segmente: ${drawn.segs.length}`);
console.log(`Knoten-Ueberlappungen: ${m.nodeOverlaps}`);
console.log(`Linien-Ueberlappungen (kollinear): ${m.collinear}`);
console.log(`Linien-Ueberlappungen (durch Knoten): ${m.throughNodes}`);
console.log(`Linien-Ueberlappungen gesamt: ${m.lineOverlaps}`);
console.log(`Kreuzungen: ${m.crossings}`);
console.log(`Breite: ${m.width} px`);

const { overlaps, colin, through } = m.detail;
for (const o of overlaps.slice(0, 25)) console.error(`  Knoten ${o.aName}  <->  ${o.bName}`);
for (const c of colin.slice(0, 25)) console.error(`  kollinear ${c.axis === 'h' ? 'y' : 'x'}=${c.at} ${Math.round(c.from)}..${Math.round(c.to)} (${Math.round(c.length)} px)`);
for (const t of through.slice(0, 25)) console.error(`  Linie durch ${name(t.node)}: (${Math.round(t.seg.x1)},${Math.round(t.seg.y1)})-(${Math.round(t.seg.x2)},${Math.round(t.seg.y2)})`);

process.exit(m.nodeOverlaps + m.lineOverlaps === 0 ? 0 : 1);
