// Solid lines never cross (Max 27.12.2026): "Es gibt keinen Grund, warum sich
// solid Lines ueberschneiden sollten." computeLayout() picks the order of
// families, siblings and spouses so that no solid parent line crosses another.
//
// tests/fixtures/verflochtene-familien.json is the structure of the real tree
// (64 persons, 6 generations) without names or dates: ids keep their sort
// order, birth years only their rank.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRenderer, measure, makeTree } from '../scripts/layout_harness.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const real = JSON.parse(readFileSync(join(here, 'fixtures', 'verflochtene-familien.json'), 'utf8'));
const R = createRenderer();

// Solid against solid. The two short divorce slashes are a glyph on a spouse
// line, not a line of their own.
const isLine = (s) => !s.dashed && !/edge-slash/.test(s.cls || '');
const solidCrossings = (m) => m.detail.cross.filter(c => isLine(c.a) && isLine(c.b)).length;
const positions = (drawn) => JSON.parse(JSON.stringify(drawn.nodes.map(n => [n.id, n.x, n.y]).sort((a, b) => (a[0] < b[0] ? -1 : 1))));
const P = (id, gender, by) => ({ id, given_name: id, surname: 'Test', gender, birth_date: by });
const spouse = (a, b, status = 'married') => ({ id: `s-${a}-${b}`, type: 'spouse', from_id: a, to_id: b, status, since: null, until: null });
const par = (p, c) => ({ id: `p-${p}-${c}`, type: 'parent', from_id: p, to_id: c, status: null });
const kids = (parents, children) => children.flatMap(c => parents.map(p => par(p, c)));

function check(tree, label) {
  const m = measure(R.render(tree));
  assert.equal(m.nodeOverlaps, 0, `${label}: Knoten-Ueberlappungen`);
  assert.equal(m.lineOverlaps, 0, `${label}: Linien-Ueberlappungen`);
  assert.equal(solidCrossings(m), 0, `${label}: Kreuzungen durchgezogener Linien`);
  return m;
}

test('echte Baumstruktur: keine durchgezogene Linie kreuzt eine andere', () => {
  const m = check(real, 'verflochtene Familien');
  // What is left runs along one dashed marriage arc: a wife whose two husbands
  // both have their parents in the tree cannot stand next to both of them and
  // next to her siblings without a solid crossing, so the childless marriage
  // is drawn as the dashed arc.
  assert.ok(m.detail.cross.every(c => c.a.dashed || c.b.dashed), 'jede uebrige Kreuzung hat eine gestrichelte Linie');
  assert.ok(m.crossings <= 4, `Kreuzungen mit gestrichelten Linien ${m.crossings}, vorher 9 Kreuzungen gesamt`);
  // 4332 px before 29.12.2026; 103 px wider since the room below parents of a
  // child that married into another branch stays free (tests/layout_away_child.test.mjs).
  assert.ok(m.width <= 4435, `Breite ${m.width} px, Grenze 4435 px`);
});

test('Schwiegereltern beider Ehepartner stehen in der Reihenfolge ihrer Kinder', () => {
  // O and E are a couple; each brings only their parents. Both couples do not
  // fit above their child, the second one used to go to the far end of the row.
  const tree = {
    persons: [P('PO1', 'm', '1850'), P('PO2', 'f', '1852'), P('PE1', 'm', '1851'), P('PE2', 'f', '1853'),
      P('O', 'm', '1883'), P('E', 'f', '1888'), P('K1', 'm', '1912'), P('K2', 'm', '1914')],
    edges: [spouse('PO1', 'PO2'), spouse('PE1', 'PE2'), spouse('O', 'E'),
      ...kids(['PO1', 'PO2'], ['O']), ...kids(['PE1', 'PE2'], ['E']), ...kids(['O', 'E'], ['K1', 'K2'])],
  };
  check(tree, 'Schwiegereltern');
});

test('Kind aus anderer Verbindung steht auf der Seite seines Elternteils', () => {
  // H and W have K1, K2; H alone has B. B married M, who brings his parents.
  const tree = {
    persons: [P('H', 'm', '1923'), P('W', 'f', '1925'), P('K1', 'f', '1950'), P('K2', 'm', '1952'), P('B', 'f', '1948'),
      P('M', 'm', '1947'), P('R1', 'm', '1920'), P('R2', 'f', '1921'), P('C1', 'f', '1975'), P('C2', 'f', '1977')],
    edges: [spouse('H', 'W'), spouse('B', 'M'), spouse('R1', 'R2'), ...kids(['H', 'W'], ['K1', 'K2']), par('H', 'B'),
      ...kids(['R1', 'R2'], ['M']), ...kids(['B', 'M'], ['C1', 'C2'])],
  };
  check(tree, 'Kind aus anderer Verbindung');
});

test('zwei Toechter heiraten in verschiedene Familien ein', () => {
  // U has G and W. G married E (child I). W married H, whose parents X+Y are
  // in the tree and who has siblings.
  const tree = {
    persons: [P('U', 'f', '1890'), P('G', 'f', '1920'), P('W', 'f', '1922'), P('E', 'm', '1918'), P('I', 'f', '1950'),
      P('X', 'm', '1885'), P('Y', 'f', '1887'), P('H', 'm', '1919'), P('H2', 'm', '1921'), P('H3', 'f', '1923'),
      P('N1', 'm', '1948'), P('N2', 'f', '1951')],
    edges: [par('U', 'G'), par('U', 'W'), spouse('G', 'E'), ...kids(['G', 'E'], ['I']), spouse('X', 'Y'),
      ...kids(['X', 'Y'], ['H', 'H2', 'H3']), spouse('W', 'H'), ...kids(['W', 'H'], ['N1', 'N2'])],
  };
  check(tree, 'zwei Toechter');
});

test('zwei Ehemaenner mit eigenen Eltern, Ehefrau mit Geschwistern', () => {
  // A has parents and siblings; first husband V (child C) and second husband
  // L (no children) both bring their parents.
  const tree = {
    persons: [P('RA', 'm', '1860'), P('RM', 'f', '1862'), P('A', 'f', '1890'), P('A2', 'm', '1886'), P('A3', 'f', '1888'),
      P('HD', 'f', '1855'), P('HF', 'm', '1853'), P('V', 'm', '1885'), P('V2', 'm', '1887'),
      P('SJ', 'm', '1856'), P('SK', 'f', '1858'), P('L', 'm', '1886'), P('C', 'f', '1918')],
    edges: [spouse('RA', 'RM'), ...kids(['RA', 'RM'], ['A', 'A2', 'A3']), spouse('HF', 'HD'), ...kids(['HF', 'HD'], ['V', 'V2']),
      spouse('SJ', 'SK'), ...kids(['SJ', 'SK'], ['L']), spouse('V', 'A', null), spouse('L', 'A'), ...kids(['V', 'A'], ['C'])],
  };
  check(tree, 'zwei Ehemaenner');
});

test('Fuzz-Seeds 1-300: keine durchgezogene Kreuzung, keine Ueberlappung, nicht breiter', () => {
  let solid = 0, bad = 0, all = 0, width = 0;
  const hit = [];
  for (let seed = 1; seed <= 300; seed++) {
    const m = measure(R.render(makeTree(seed)));
    const s = solidCrossings(m);
    if (s) hit.push(`${seed}:${s}`);
    solid += s; all += m.crossings; width += m.width;
    bad += m.nodeOverlaps + m.lineOverlaps;
  }
  assert.equal(bad, 0, 'keine Knoten- oder Linien-Ueberlappung');
  assert.equal(solid, 0, `durchgezogene Kreuzungen ${solid} (vorher 12 in 7 Baeumen): ${hit.join(' ')}`);
  assert.ok(all <= 84, `Kreuzungen gesamt ${all}, vorher 84`);
  assert.ok(width <= 332631, `Breite gesamt ${width} px, vorher 332631 px`);
});

test('die Suche ist begrenzt und laeuft je Datenstand nur einmal', () => {
  const fresh = createRenderer();
  fresh.render(real);
  const first = fresh.call('layoutSearchStats');
  assert.ok(first.evals > 0, 'die echte Struktur braucht die Suche');
  assert.ok(first.evals <= first.budget, `Auswertungen ${first.evals}, Grenze ${first.budget}`);
  assert.ok(first.budget <= 600, `Grenze ${first.budget}`);
  fresh.render(real);
  fresh.render(real, { p010: { dx: 40 } });
  const again = fresh.call('layoutSearchStats');
  assert.equal(again.searches, first.searches, 'gleiche Daten: keine neue Suche, auch nicht nach einem Drag');
  // A tree without crossings costs no search at all.
  const plain = createRenderer();
  plain.render(makeTree(1));
  assert.equal(plain.call('layoutSearchStats').evals, 0);
});

test('gleiche Daten ergeben in jedem Lauf dieselben Positionen', () => {
  for (const tree of [real, makeTree(254), makeTree(122)]) {
    const first = positions(R.render(tree));
    assert.deepEqual(positions(createRenderer().render(JSON.parse(JSON.stringify(tree)))), first);
    assert.deepEqual(positions(R.render(tree)), first);
  }
});

test('Reihenfolge haengt nicht von gespeicherten Verschiebungen ab', () => {
  const auto = new Map(R.render(real).nodes.map(n => [n.id, n.cx]));
  const drawn = R.render(real, { p010: { dx: 40 } });
  for (const n of drawn.nodes) assert.equal(n.cx, auto.get(n.id) + (n.id === 'p010' ? 40 : 0), `${n.id} verschoben`);
});
