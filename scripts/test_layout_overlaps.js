#!/usr/bin/env node
// Headless layout regression check: node overlaps, solid-line overlaps, quality.
//
// Runs the SAME computeLayout()/renderTree() the browser does (loaded straight
// from public/stammbaum.js into a vm sandbox with a recording DOM stub), then
// measures with public/layout_geom.js:
//   - node bbox overlaps (computeLayout().overlaps)
//   - collinear overlapping solid line segments
//   - solid line segments through a node (avatar or label)
//   - line crossings and total width (quality numbers, reported only)
//
// Data source (exactly one; there is no default, never production, see G21):
//   node scripts/test_layout_overlaps.js --file export.json        # {persons, edges}
//   node scripts/test_layout_overlaps.js --db data/stammbaum.db    # needs sqlite3 CLI, read-only
//   BASE=http://localhost:8080 PIN=... node scripts/test_layout_overlaps.js   # running instance
//
// Exit 0 when node overlaps and line overlaps are 0, 1 otherwise, 2 on setup error.

import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { pathToSegments, collinearOverlaps, segmentsThroughNodes, crossings, layoutWidth } from '../public/layout_geom.js';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

// --- Load tree {persons, edges} -----------------------------------------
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

// --- Recording DOM stub: keeps tag, attributes and children --------------
function rec(tag) {
  const el = {
    tag, attrs: {}, children: [], style: {}, dataset: {}, hidden: false, textContent: '',
    clientWidth: 1280, clientHeight: 800,
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    appendChild(c) { this.children.push(c); return c; },
    append(...cs) { this.children.push(...cs); },
    insertBefore(c) { this.children.push(c); return c; },
    addEventListener() {}, removeEventListener() {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    getContext: () => ({ measureText: (s) => ({ width: String(s).length * 7 }), save() {}, restore() {}, clearRect() {}, translate() {}, rotate() {}, scale() {}, drawImage() {} }),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 800 }),
    querySelector: () => null, querySelectorAll: () => [],
  };
  Object.defineProperty(el, 'innerHTML', { get() { return ''; }, set() { el.children.length = 0; } });
  return el;
}
const svgRoot = rec('svg');
const byId = { tree: svgRoot, 'tree-canvas': rec('div') };

// --- Load stammbaum.js ----------------------------------------------------
const src = readFileSync(join(here, '..', 'public', 'stammbaum.js'), 'utf8');
const win = {
  addEventListener() {}, removeEventListener() {},
  matchMedia: () => ({ matches: false, addListener() {}, removeListener() {} }),
  location: { hash: '' },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  dispatchEvent() {}, requestAnimationFrame: () => 0,
};
const sandbox = {
  state: { persons: tree.persons, edges: tree.edges },
  window: win,
  document: {
    getElementById: (id) => byId[id] || null,
    createElementNS: (_ns, tag) => rec(tag),
    createElement: (tag) => rec(tag),
    addEventListener() {}, removeEventListener() {},
    body: rec('body'), documentElement: rec('html'),
    querySelector: () => null, querySelectorAll: () => [],
  },
  console, Map, Set,
  requestAnimationFrame: () => 0,
  fetch: async () => ({ ok: false, status: 0, json: async () => ({}), text: async () => '' }),
  localStorage: win.localStorage,
  URL, URLSearchParams,
  Image: class { constructor() { this.onload = null; } set src(_) {} get src() { return ''; } },
  MutationObserver: class { constructor(_) {} observe() {} disconnect() {} takeRecords() { return []; } },
  IntersectionObserver: class { constructor(_) {} observe() {} disconnect() {} unobserve() {} },
  ResizeObserver: class { constructor(_) {} observe() {} disconnect() {} unobserve() {} },
  setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
};
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
sandbox.OffscreenCanvas = undefined;
sandbox.location = { hash: '', search: '', pathname: '/', href: 'http://localhost/' };
sandbox.__persons = tree.persons;
sandbox.__edges = tree.edges;
const ctx = vm.createContext(sandbox);
vm.runInContext(src, ctx, { filename: 'stammbaum.js' });
// The module's own `const state` shadows sandbox.state; set the data on it.
vm.runInContext('state.persons = __persons; state.edges = __edges;', ctx);

// computeLayout() for the node overlaps; renderTree() to get the drawn lines.
vm.runInContext('renderTree()', ctx);
const layout = vm.runInContext('state.layout', ctx);
if (!layout) { console.error('computeLayout returned null'); process.exit(2); }

// --- Collect line segments from <g class="edges"> ---------------------------
function findEdgeGroup(el) {
  if (el.tag === 'g' && el.attrs.class === 'edges') return el;
  for (const c of el.children) { const r = findEdgeGroup(c); if (r) return r; }
  return null;
}
const edgeG = findEdgeGroup(svgRoot);
const segs = [];
let lineNo = 0;
for (const el of edgeG ? edgeG.children : []) {
  const cls = el.attrs.class || '';
  const meta = { id: `L${lineNo++}`, dashed: /hypothetical|dashed|remote|arc/.test(cls) || /stroke-dasharray/.test(el.attrs.style || '') || !!el.attrs['stroke-dasharray'] };
  if (el.tag === 'line') {
    const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(k => parseFloat(el.attrs[k]));
    segs.push({ x1, y1, x2, y2, ...meta });
  } else if (el.tag === 'path' && el.attrs.d) {
    segs.push(...pathToSegments(el.attrs.d, meta));
  }
}

// --- Measure and report -----------------------------------------------------
const nodes = layout.nodes;
const nodeOv = layout.overlaps;
const colin = collinearOverlaps(segs);
const through = segmentsThroughNodes(segs, nodes);
const cross = crossings(segs);
const width = Math.round(layoutWidth(nodes));
const name = (n) => n.name || n.id;

console.log(`Knoten: ${nodes.length}, Linien-Segmente: ${segs.length}`);
console.log(`Knoten-Ueberlappungen: ${nodeOv.length}`);
console.log(`Linien-Ueberlappungen (kollinear): ${colin.length}`);
console.log(`Linien-Ueberlappungen (durch Knoten): ${through.length}`);
console.log(`Linien-Ueberlappungen gesamt: ${colin.length + through.length}`);
console.log(`Kreuzungen: ${cross.length}`);
console.log(`Breite: ${width} px`);

for (const o of nodeOv.slice(0, 25)) console.error(`  Knoten ${o.aName}  <->  ${o.bName}`);
for (const c of colin.slice(0, 25)) console.error(`  kollinear ${c.axis === 'h' ? 'y' : 'x'}=${c.at} ${Math.round(c.from)}..${Math.round(c.to)} (${Math.round(c.length)} px)`);
for (const t of through.slice(0, 25)) console.error(`  Linie durch ${name(t.node)}: (${Math.round(t.seg.x1)},${Math.round(t.seg.y1)})-(${Math.round(t.seg.x2)},${Math.round(t.seg.y2)})`);

process.exit(nodeOv.length + colin.length + through.length === 0 ? 0 : 1);
