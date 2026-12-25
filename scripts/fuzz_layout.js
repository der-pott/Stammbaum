#!/usr/bin/env node
// Property-based fuzzer for the tree layout. Generates synthetic family trees
// (varying generations, siblings, satellites, ex-partners, upstream couples)
// with a fixed seed each, renders them with the real computeLayout() and
// renderTree() (scripts/layout_harness.mjs) and asserts:
//   - no node bbox overlaps
//   - no solid-line overlaps (collinear segments, line through a node)
// Every tree is checked as laid out and once more after a simulated drag
// (one node moved by a seed-derived dx, as drag-and-drop stores it).
//
// Usage:  node scripts/fuzz_layout.js [N] [FIRST_SEED]   (default N=200, seeds 1..N)

import { createRenderer, measure, makeTree } from './layout_harness.mjs';

const N = parseInt(process.argv[2] || '200', 10);
const FIRST = parseInt(process.argv[3] || '1', 10);
const r = createRenderer();

const sum = { trees: 0, nodes: 0, nodeOverlaps: 0, collinear: 0, throughNodes: 0, crossings: 0, throws: 0 };
const bad = [];
for (let seed = FIRST; seed < FIRST + N; seed++) {
  const tree = makeTree(seed);
  // Drag: pick a person and a dx of +-1..6 grid steps (GRID_X = 50) from the seed.
  const victim = tree.persons[(seed * 7) % tree.persons.length];
  const dx = (((seed * 13) % 12) - 6 || 3) * 50;
  for (const [label, ov] of [['', {}], [` drag ${victim.given_name} dx=${dx}`, { [victim.id]: { dx } }]]) {
    try {
      const m = measure(r.render(tree, ov));
      sum.trees++;
      sum.nodes += tree.persons.length;
      sum.nodeOverlaps += m.nodeOverlaps;
      sum.collinear += m.collinear;
      sum.throughNodes += m.throughNodes;
      sum.crossings += m.crossings;
      if (m.nodeOverlaps || m.lineOverlaps) bad.push(`seed=${seed}${label}: ${m.nodeOverlaps} Knoten, ${m.collinear} kollinear, ${m.throughNodes} durch Knoten`);
    } catch (err) {
      sum.throws++;
      bad.push(`seed=${seed}${label}: throw ${err.message}`);
    }
  }
}

console.log(`Seeds ${FIRST}..${FIRST + N - 1}: ${sum.trees} Baeume (mit Drag), ${sum.nodes} Knoten`);
console.log(`Knoten-Ueberlappungen: ${sum.nodeOverlaps}`);
console.log(`Linien-Ueberlappungen: ${sum.collinear + sum.throughNodes} (${sum.collinear} kollinear, ${sum.throughNodes} durch Knoten)`);
console.log(`Kreuzungen (nur Guete): ${sum.crossings}`);
console.log(`Fehler: ${sum.throws}`);
for (const b of bad.slice(0, 20)) console.error('  ' + b);
process.exit(bad.length ? 1 : 0);
