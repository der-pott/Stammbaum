// Line-overlap detection and quality numbers (A3.T3). Cases are re-created
// from docs/analyse/layout-ist.md (U1/U3 Pott/Heinicke, U4 Slatosch, U8).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  pathToSegments, collinearOverlaps, segmentsThroughNodes,
  crossings, layoutWidth, analyzeLines,
} from '../public/layout_geom.js';

const seg = (d, id, dashed = false) => pathToSegments(d, { id, dashed });

test('pathToSegments: M/H/V und Q werden zu Segmenten', () => {
  const s = seg('M10,20 V50 H30', 'a');
  assert.equal(s.length, 2);
  assert.deepEqual([s[0].x1, s[0].y1, s[0].x2, s[0].y2], [10, 20, 10, 50]);
  assert.deepEqual([s[1].x1, s[1].y1, s[1].x2, s[1].y2], [10, 50, 30, 50]);
  assert.ok(seg('M0,0 Q50,-30 100,0', 'q').length > 2);
});

test('kollinear: Balken Pott/Heinicke und Elsner auf y=490 (U1/U3)', () => {
  const segs = [
    ...seg('M306,490 H1374', 'pott'),
    ...seg('M502,490 H2828', 'heinicke'),
    ...seg('M1848,490 H4764', 'elsner'),
  ];
  const o = collinearOverlaps(segs);
  assert.equal(o.length, 2);
  const pair = o.find(x => [x.a.id, x.b.id].sort().join() === 'heinicke,pott');
  assert.equal(pair.length, 1374 - 502);
  assert.equal(pair.axis, 'h');
});

test('kollinear: Upstream-Abwuerfe Seed 118 (U5)', () => {
  const o = collinearOverlaps([...seg('M544,154 V246 H328 V338', 'u1'), ...seg('M944,154 V246 H512 V338', 'u2')]);
  assert.equal(o.length, 1);
  assert.equal(o[0].length, 544 - 512);
});

test('kollinear: beruehren sich nur, gleiche Familie, gestrichelt, nicht parallel -> kein Treffer', () => {
  assert.equal(collinearOverlaps([...seg('M0,100 H100', 'a'), ...seg('M100,100 H200', 'b')]).length, 0);
  assert.equal(collinearOverlaps([...seg('M0,100 H100', 'a'), ...seg('M50,100 H150', 'a')]).length, 0);
  assert.equal(collinearOverlaps([...seg('M0,100 H100', 'a'), ...seg('M50,100 H150', 'b', true)]).length, 0);
  assert.equal(collinearOverlaps([...seg('M0,100 H100', 'a'), ...seg('M50,90 H150', 'b')]).length, 0);
  assert.equal(collinearOverlaps([...seg('M0,100 H100', 'a'), ...seg('M50,0 V300', 'b')]).length, 0);
});

const node = (id, cx, y) => ({ id, name: id, x: cx - 64, y, w: 128, h: 150, cx });

test('Linie durch fremden Knoten: Balken ueber Avatar und Beschriftung (U8/U3)', () => {
  const nodes = [node('n1', 200, 100), node('n2', 600, 100)];
  const through = segmentsThroughNodes(seg('M100,136 H300', 'ehe'), nodes);
  assert.equal(through.length, 1);
  assert.equal(through[0].node.id, 'n1');
  const label = segmentsThroughNodes(seg('M100,200 H300', 'bar'), nodes);
  assert.equal(label.length, 1);
});

test('Linie durch Knoten: Linie am Avatarrand, darueber oder daneben ist sauber', () => {
  const nodes = [node('n1', 200, 100), node('n2', 600, 100)];
  assert.equal(segmentsThroughNodes(seg('M236,136 H564', 'ehe'), nodes).length, 0);
  assert.equal(segmentsThroughNodes(seg('M200,20 V98', 'stub'), nodes).length, 0);
  assert.equal(segmentsThroughNodes(seg('M100,300 H300', 'bar'), nodes).length, 0);
});

test('Kreuzungen: Upstream-Abwurf kreuzt fremden Abwurf (U4), T-Stoss zaehlt nicht', () => {
  const up = seg('M3757,154 V246 H3078 V338', 'slatosch');
  const drop = seg('M3278,230 V300', 'rosenbaum');
  assert.equal(crossings([...up, ...drop]).length, 1);
  assert.equal(crossings([...seg('M0,50 H100', 'bar'), ...seg('M50,50 V120', 'kid')]).length, 0);
  assert.equal(crossings([...seg('M0,50 H100', 'a'), ...seg('M50,0 V100', 'a')]).length, 0);
});

test('layoutWidth: Gesamtbreite ueber alle Knoten', () => {
  assert.equal(layoutWidth([node('a', 100, 0), node('b', 1000, 0)]), 1000 - 100 + 128);
  assert.equal(layoutWidth([]), 0);
});

test('analyzeLines: saubere Familie meldet 0, Fehlerfall zaehlt', () => {
  const nodes = [node('p', 300, 0), node('k1', 200, 260), node('k2', 400, 260)];
  const clean = [...seg('M300,150 V190', 'f'), ...seg('M200,190 H400', 'f'), ...seg('M200,190 V258', 'f'), ...seg('M400,190 V258', 'f')];
  assert.deepEqual(analyzeLines(clean, nodes), { collinear: 0, throughNodes: 0, crossings: 0, width: 128 + 200 });
  const bad = [...clean, ...seg('M250,190 H500', 'g')];
  const r = analyzeLines(bad, nodes);
  assert.equal(r.collinear, 1);
});

// ---------------------------------------------------------------------------
// Routing (A3.T4): the real computeLayout()/renderTree() from stammbaum.js,
// run headless. Every case below was red before the routing fix.
import { createRenderer, measure, makeTree } from '../scripts/layout_harness.mjs';

const R = createRenderer();
const P = (id, gender = 'm') => ({ id, given_name: id, surname: 'Test', gender });
const spouse = (a, b, status = 'married') => ({ id: `s-${a}-${b}`, type: 'spouse', from_id: a, to_id: b, status });
const par = (p, c) => ({ id: `p-${p}-${c}`, type: 'parent', from_id: p, to_id: c, status: null });
const clean = (m) => ({ nodes: m.nodeOverlaps, collinear: m.collinear, through: m.throughNodes });
const ZERO = { nodes: 0, collinear: 0, through: 0 };

// Couple A+S with two shared kids, plus a third kid of A alone (U2 Flegel/Goehre).
const halfSiblings = {
  persons: [P('A'), P('S', 'f'), P('K1'), P('K2'), P('K3')],
  edges: [spouse('A', 'S'), par('A', 'K1'), par('S', 'K1'), par('A', 'K2'), par('S', 'K2'), par('A', 'K3')],
};
// Couple A+S with three kids and a second couple B+C in the same row.
const twoCouples = {
  persons: [P('A'), P('S', 'f'), P('K1'), P('K2'), P('K3'), P('B'), P('C', 'f')],
  edges: [spouse('A', 'S'), par('A', 'K1'), par('S', 'K1'), par('A', 'K2'), par('S', 'K2'),
    par('A', 'K3'), par('S', 'K3'), spouse('B', 'C')],
};

test('assignBarLanes: ueberlappende Kinder-Schienen bekommen eigene Spuren (U1/U3)', () => {
  const bars = [
    { x1: 306, x2: 1374, drops: [840], kids: [306, 1030, 1374] },   // Pott
    { x1: 502, x2: 2828, drops: [2828], kids: [502] },              // Heinicke
    { x1: 1848, x2: 4764, drops: [4764], kids: [1848, 2100] },      // Elsner
    { x1: 5000, x2: 5200, drops: [5100], kids: [5000, 5200] },      // frei
  ];
  const lanes = R.call('assignBarLanes', bars);
  assert.equal(lanes.length, 4);
  assert.notEqual(lanes[0], lanes[1]);
  assert.notEqual(lanes[1], lanes[2]);
  assert.equal(lanes[3], 0, 'freie Schiene bleibt auf der Grundspur');
});

test('assignBarLanes: Schienen, die sich nur beruehren, liegen versetzt', () => {
  const lanes = R.call('assignBarLanes', [{ x1: 0, x2: 100, drops: [50], kids: [0, 100] }, { x1: 100, x2: 200, drops: [150], kids: [100, 200] }]);
  assert.notEqual(lanes[0], lanes[1]);
});

test('spouseRoute: Ehelinie laeuft um einen fremden Knoten herum', () => {
  const nodes = [node('a', 200, 100), node('fremd', 400, 100), node('b', 600, 100)];
  const r = R.call('spouseRoute', { cx: 200, y: 100 }, { cx: 600, y: 100 }, [{ x0: 336, x1: 464 }]);
  assert.equal(segmentsThroughNodes(pathToSegments(r.d, { id: 'ehe' }), nodes).length, 0);
  const direct = R.call('spouseRoute', { cx: 200, y: 100 }, { cx: 384, y: 100 }, []);
  assert.equal(direct.d, 'M236,136 H348');
});

test('Routing: Halbgeschwister-Gruppe und Paar-Gruppe ohne kollineare Schienen (U2)', () => {
  assert.deepEqual(clean(measure(R.render(halfSiblings))), ZERO);
});

for (const seed of [1, 118, 257, 259, 280]) {
  test(`Routing: Fuzz-Seed ${seed} ohne Linien- und Knoten-Ueberlappung (U5/U8)`, () => {
    assert.deepEqual(clean(measure(R.render(makeTree(seed)))), ZERO);
  });
}

test('Drag-and-Drop: Kind auf Geschwister gezogen -> keine Knoten-Ueberlappung', () => {
  const m = measure(R.render(twoCouples, { K3: { dx: -300 } }));
  assert.deepEqual(clean(m), ZERO);
});

test('Drag-and-Drop: Ehepartnerin hinter ein fremdes Paar gezogen -> Ehelinie umgeht die Knoten', () => {
  const m = measure(R.render(twoCouples, { S: { dx: 600 } }));
  assert.deepEqual(clean(m), ZERO);
});

test('Drag-and-Drop: Verschiebung bleibt erhalten', () => {
  const before = R.render(twoCouples).nodes.find(n => n.id === 'S').cx;
  const after = R.render(twoCouples, { S: { dx: 600 } }).nodes.find(n => n.id === 'S').cx;
  assert.ok(after - before >= 600, `S sollte >= 600 px nach rechts gehen, ist ${after - before}`);
});

// ---------------------------------------------------------------------------
// Automatic alignment (A3.T5): sibling order by barycenter and tidy-tree
// compaction run inside computeLayout() on every load. Red before A3.T5.
const PY = (id, gender, by) => ({ id, given_name: id, surname: 'Test', gender, birth_date: by });

// K1 marries L1 from the neighbouring family B+C; K1 is the eldest, so the
// birth order puts the couple on the far side of its siblings and the drop
// from B+C to L1 crosses the bar of A+S.
const crossFamilies = {
  persons: [PY('A', 'm', '1890'), PY('S', 'f', '1891'), PY('B', 'm', '1892'), PY('C', 'f', '1893'),
    PY('K1', 'm', '1920'), PY('K2', 'm', '1922'), PY('K3', 'f', '1924'), PY('L1', 'f', '1921'),
    PY('L2', 'm', '1923'), PY('Z', 'm', '1950')],
  edges: [spouse('A', 'S'), spouse('B', 'C'), par('A', 'K1'), par('S', 'K1'), par('A', 'K2'), par('S', 'K2'),
    par('A', 'K3'), par('S', 'K3'), par('B', 'L1'), par('C', 'L1'), par('B', 'L2'), par('C', 'L2'),
    spouse('K1', 'L1'), par('K1', 'Z'), par('L1', 'Z')],
};
// K1 has four children, K2 only one, who has four: the two subtrees are wide
// in different generations and fit into each other (tidy tree).
const staggered = (() => {
  const persons = [PY('A', 'm', '1900'), PY('S', 'f', '1902'), PY('K1', 'm', '1925'), PY('K2', 'm', '1927'), PY('W2', 'f', '1928'), PY('G', 'm', '1950')];
  const edges = [spouse('A', 'S'), par('A', 'K1'), par('S', 'K1'), par('A', 'K2'), par('S', 'K2'), spouse('K2', 'W2'), par('K2', 'G'), par('W2', 'G')];
  for (let i = 0; i < 4; i++) {
    persons.push(PY('E' + i, 'm', '195' + i), PY('U' + i, 'm', '198' + i));
    edges.push(par('K1', 'E' + i), par('G', 'U' + i));
  }
  return { persons, edges };
})();
// Plain copies: the nodes come from the vm realm of the harness.
const positions = (drawn) => JSON.parse(JSON.stringify(drawn.nodes.map(n => [n.id, n.x, n.y]).sort((a, b) => (a[0] < b[0] ? -1 : 1))));

test('Ausrichtung: Geschwister-Reihenfolge nach Schwerpunkt, keine Kreuzung', () => {
  const m = measure(R.render(crossFamilies));
  assert.deepEqual(clean(m), ZERO);
  assert.equal(m.crossings, 0, `Kreuzungen ${m.crossings}, vorher 2`);
});

test('Ausrichtung: Kompaktierung nach Tidy-Tree macht versetzte Teilbaeume schmaler', () => {
  const m = measure(R.render(staggered));
  assert.deepEqual(clean(m), ZERO);
  assert.ok(m.width <= 1100, `Breite ${m.width} px, vorher 1320 px`);
});

test('Ausrichtung: Fuzz-Seeds 1-100 zusammen unter festen Werten fuer Kreuzungen und Breite', () => {
  let crossingsSum = 0, widthSum = 0, bad = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const m = measure(R.render(makeTree(seed)));
    crossingsSum += m.crossings;
    widthSum += m.width;
    bad += m.nodeOverlaps + m.lineOverlaps;
  }
  assert.equal(bad, 0, 'keine Knoten- oder Linien-Ueberlappung');
  assert.ok(crossingsSum <= 20, `Kreuzungen ${crossingsSum}, vorher 24`);
  assert.ok(widthSum <= 88000, `Breite ${widthSum} px, vorher 94779 px`);
});

test('Ausrichtung: zwei Laeufe auf denselben Daten ergeben identische Positionen', () => {
  for (const tree of [crossFamilies, staggered, makeTree(42), makeTree(257)]) {
    const first = positions(R.render(tree));
    const second = positions(createRenderer().render(JSON.parse(JSON.stringify(tree))));
    assert.deepEqual(second, first);
    assert.deepEqual(positions(R.render(tree)), first);
  }
});

test('Ausrichtung: manuell gesetzte Positionen bleiben unveraendert', () => {
  for (const tree of [crossFamilies, staggered]) {
    const auto = new Map(R.render(tree).nodes.map(n => [n.id, n.cx]));
    // Drag the rightmost node further right: nothing is in its way.
    const last = [...R.render(tree).nodes].sort((a, b) => b.cx - a.cx)[0];
    const drawn = R.render(tree, { [last.id]: { dx: 250 } });
    for (const n of drawn.nodes) {
      assert.equal(n.cx, auto.get(n.id) + (n.id === last.id ? 250 : 0), `${n.id} verschoben`);
    }
    // The automatic part must not depend on the stored drags.
    const again = new Map(R.render(tree, { [last.id]: { dx: 250 } }).nodes.map(n => [n.id, n.cx - (n.id === last.id ? 250 : 0)]));
    assert.deepEqual(again, auto);
  }
});
