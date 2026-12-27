// Headless renderer for the family tree: loads public/stammbaum.js into a vm
// sandbox with a recording DOM stub and runs the real computeLayout() and
// renderTree(). Returns the drawn line segments and nodes, so the line
// geometry can be measured with public/layout_geom.js without a browser or a
// running instance.
//
// Used by scripts/test_layout_overlaps.js, scripts/fuzz_layout.js and
// tests/layout_lines.test.mjs.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { pathToSegments, collinearOverlaps, segmentsThroughNodes, crossings, layoutWidth } from '../public/layout_geom.js';

const here = dirname(fileURLToPath(import.meta.url));

// CSS classes of dashed (hypothetical / remote) lines; they do not count as solid.
export const DASHED_CLASS = /hypothetical|edge-spouse-remote/;  // only classes that styles.css really dashes

function rec(tag) {
  const el = {
    tag, attrs: {}, children: [], style: {}, dataset: {}, hidden: false, textContent: '',
    clientWidth: 1280, clientHeight: 800,
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    appendChild(c) { this.children.push(c); return c; },
    append(...cs) { this.children.push(...cs); },
    insertBefore(c) { this.children.push(c); return c; },
    showModal() {}, close() {}, focus() {}, blur() {}, remove() {}, scrollIntoView() {}, reset() {},
    addEventListener() {}, removeEventListener() {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    getContext: () => ({ measureText: (s) => ({ width: String(s).length * 7 }), save() {}, restore() {}, clearRect() {}, translate() {}, rotate() {}, scale() {}, drawImage() {} }),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 800 }),
    querySelector: () => null, querySelectorAll: () => [],
  };
  Object.defineProperty(el, 'innerHTML', { get() { return ''; }, set() { el.children.length = 0; } });
  return el;
}

/** Create a renderer. render(tree, posOverrides?) -> {nodes, overlaps, segs, layout} */
export function createRenderer({ quiet = true } = {}) {
  const svgRoot = rec('svg');
  const byId = { tree: svgRoot, 'tree-canvas': rec('div') };
  const src = readFileSync(join(here, '..', 'public', 'stammbaum.js'), 'utf8');
  const win = {
    addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false, addListener() {}, removeListener() {} }),
    location: { hash: '' },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    dispatchEvent() {}, requestAnimationFrame: () => 0,
  };
  const sandbox = {
    window: win,
    document: {
      getElementById: (id) => byId[id] || (byId[id] = rec('div')),
      createElementNS: (_ns, tag) => rec(tag),
      createElement: (tag) => rec(tag),
      addEventListener() {}, removeEventListener() {},
      body: rec('body'), documentElement: rec('html'),
      querySelector: () => null, querySelectorAll: () => [],
    },
    console: quiet ? { log() {}, warn() {}, error() {}, info() {}, debug() {} } : console,
    Map, Set,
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
  const ctx = vm.createContext(sandbox);
  vm.runInContext(src, ctx, { filename: 'stammbaum.js' });

  function findEdgeGroup(el) {
    if (el.tag === 'g' && el.attrs.class === 'edges') return el;
    for (const c of el.children) { const r = findEdgeGroup(c); if (r) return r; }
    return null;
  }

  function render(tree, posOverrides = {}) {
    sandbox.__persons = tree.persons;
    sandbox.__edges = tree.edges;
    sandbox.__ov = JSON.parse(JSON.stringify(posOverrides || {}));
    // The module's own `const state` shadows sandbox.state; set the data on it.
    vm.runInContext('state.persons = __persons; state.edges = __edges; state.posOverrides = __ov; state.selected = null;', ctx);
    return redraw();
  }

  /** Draw again from the state as it is (after a call() that changed it). */
  function redraw() {
    vm.runInContext('renderTree()', ctx);
    const layout = vm.runInContext('state.layout', ctx);
    if (!layout) return { nodes: [], overlaps: [], segs: [], glyphs: [], layout: null };
    const edgeG = findEdgeGroup(svgRoot);
    const segs = [];
    const glyphs = [];  // hearts and status marks on marriage lines
    let lineNo = 0;
    for (const el of edgeG ? edgeG.children : []) {
      const cls = el.attrs.class || '';
      if (el.tag === 'text' && /edge-glyph/.test(cls)) glyphs.push({ x: parseFloat(el.attrs.x), y: parseFloat(el.attrs.y), cls });
      const meta = { id: `L${lineNo++}`, cls, dashed: DASHED_CLASS.test(cls) || /stroke-dasharray/.test(el.attrs.style || '') || !!el.attrs['stroke-dasharray'] };
      if (el.tag === 'line') {
        const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(k => parseFloat(el.attrs[k]));
        segs.push({ x1, y1, x2, y2, ...meta });
      } else if (el.tag === 'path' && el.attrs.d) {
        segs.push(...pathToSegments(el.attrs.d, meta).map(s => ({ ...s, cls })));
      }
    }
    return { nodes: layout.nodes, overlaps: layout.overlaps || [], segs, glyphs, layout };
  }

  /** Run a pure top-level function of stammbaum.js inside the sandbox. */
  function call(fnName, ...args) {
    sandbox.__args = JSON.parse(JSON.stringify(args));
    return JSON.parse(JSON.stringify(vm.runInContext(`${fnName}(...__args)`, ctx)));
  }

  return { render, redraw, call };
}

/** Measure one rendered tree. */
export function measure({ nodes, overlaps, segs }) {
  const colin = collinearOverlaps(segs);
  const through = segmentsThroughNodes(segs, nodes);
  const cross = crossings(segs);
  return {
    nodeOverlaps: overlaps.length,
    collinear: colin.length,
    throughNodes: through.length,
    lineOverlaps: colin.length + through.length,
    crossings: cross.length,
    width: Math.round(layoutWidth(nodes)),
    detail: { overlaps, colin, through, cross },
  };
}

/**
 * Deterministic synthetic family tree (same shape rules as the former
 * generator in scripts/fuzz_layout.js; ids come from the seed, not
 * Math.random, so a seed always gives the same tree).
 */
export function makeTree(seed) {
  let s = seed >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0, s / 0x100000000);
  const pick = (lo, hi) => Math.floor(lo + rnd() * (hi - lo + 1));
  const uid = (i, kind) => `${kind}-${seed}-${i}`;

  const persons = [];
  const edges = [];
  function person(given, surname, gender) {
    const id = uid(persons.length, 'p');
    persons.push({ id, given_name: given, surname, gender, birth_date: null, death_date: null, birth_place: null, death_place: null, notes: null, birth_name: null, nicknames: null, portrait_image_id: null });
    return id;
  }
  function marry(a, b, status = 'married') {
    edges.push({ id: uid(edges.length, 'e'), type: 'spouse', from_id: a, to_id: b, status, since: null, until: null });
  }
  function parent(p, c) {
    edges.push({ id: uid(edges.length, 'e'), type: 'parent', from_id: p, to_id: c, status: null });
  }
  function family(depth, surname = 'Fam') {
    if (depth <= 0) return [];
    const hasPartner = rnd() < 0.85;
    const dad = person('P' + persons.length, surname, 'm');
    let mom = null;
    if (hasPartner) {
      mom = person('M' + persons.length, surname, 'f');
      marry(dad, mom);
    }
    if (rnd() < 0.25) {
      const ex = person('X' + persons.length, surname, 'f');
      marry(dad, ex, 'divorced');
    }
    const kidsN = pick(0, depth > 1 ? 3 : 2);
    for (let i = 0; i < kidsN; i++) {
      const kidSurname = rnd() < 0.5 ? surname : surname + 'ovna';
      const [kid] = family(depth - 1, kidSurname);
      if (!kid) continue;
      parent(dad, kid);
      if (mom) parent(mom, kid);
    }
    return [dad, mom].filter(Boolean);
  }
  const roots = pick(1, 3);
  for (let i = 0; i < roots; i++) family(pick(2, 4), 'Fam' + i);
  const leaves = persons.filter(p => !edges.some(e => e.type === 'parent' && e.from_id === p.id));
  if (leaves.length) {
    const extras = pick(0, Math.min(3, leaves.length));
    for (let k = 0; k < extras; k++) {
      const leaf = leaves[pick(0, leaves.length - 1)];
      if (edges.some(e => e.type === 'parent' && e.to_id === leaf.id)) continue;
      const uf = person('UF' + persons.length, 'U' + k, 'm');
      const um = person('UM' + persons.length, 'U' + k, 'f');
      marry(uf, um);
      parent(uf, leaf.id);
      parent(um, leaf.id);
    }
  }
  return { persons, edges };
}
