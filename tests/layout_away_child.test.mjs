// A child that married into another branch stands next to its spouse, far
// from its parents. The row below the parents is then empty, but the long bar
// to that child runs through it. The neighbouring branch must not slide under
// these parents (Max 29.12.2026: the whole branch belongs further out, not
// squeezed under the other family).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRenderer, measure } from '../scripts/layout_harness.mjs';

const R = createRenderer();
const P = (id, gender, by) => ({ id, given_name: id, surname: 'Test', gender, birth_date: by });
const spouse = (a, b) => ({ id: `s-${a}-${b}`, type: 'spouse', from_id: a, to_id: b, status: 'married', since: null, until: null });
const par = (p, c) => ({ id: `p-${p}-${c}`, type: 'parent', from_id: p, to_id: c, status: null });
const kids = (parents, children) => children.flatMap(c => parents.map(p => par(p, c)));
const isLine = (s) => !s.dashed && !/edge-slash/.test(s.cls || '');

// Two sisters S1 and S2 (father F). S1's only child C married into the family
// of A (son of O1 and O2), has a child D with him and stands there. S2 has three children with spouses.
function tree() {
  return {
    persons: [P('O1', 'm', '1880'), P('O2', 'f', '1885'), P('A', 'm', '1950'), P('A2', 'm', '1952'),
      P('F', 'm', '1890'), P('S1', 'f', '1920'), P('H1', 'm', '1918'), P('S2', 'f', '1922'), P('H2', 'm', '1921'),
      P('C', 'f', '1951'), P('D', 'm', '1981'),
      P('K1', 'f', '1950'), P('K1p', 'm', '1949'), P('K2', 'm', '1953'), P('K2p', 'f', '1954'), P('K3', 'f', '1956'), P('K3p', 'm', '1955')],
    edges: [spouse('O1', 'O2'), spouse('S1', 'H1'), spouse('S2', 'H2'), spouse('A', 'C'),
      spouse('K1', 'K1p'), spouse('K2', 'K2p'), spouse('K3', 'K3p'),
      ...kids(['O1', 'O2'], ['A', 'A2']), ...kids(['F'], ['S1', 'S2']), ...kids(['S1', 'H1'], ['C']), ...kids(['A', 'C'], ['D']),
      ...kids(['S2', 'H2'], ['K1', 'K2', 'K3'])],
  };
}

test('Nachbarzweig rutscht nicht unter Eltern, deren Kind woanders eingeheiratet hat', () => {
  const drawn = R.render(tree());
  const m = measure(drawn);
  assert.equal(m.nodeOverlaps, 0, 'Knoten-Ueberlappungen');
  assert.equal(m.lineOverlaps, 0, 'Linien-Ueberlappungen');
  assert.equal(m.detail.cross.filter(c => isLine(c.a) && isLine(c.b)).length, 0, 'Kreuzungen durchgezogener Linien');
  const n = Object.fromEntries(drawn.nodes.map(x => [x.id, x]));
  const [l, r] = [Math.min(n.S1.x, n.H1.x), Math.max(n.S1.x + n.S1.w, n.H1.x + n.H1.w)];
  assert.ok(Math.abs(n.C.cx - n.A.cx) < 250 && (n.C.x + n.C.w <= l || n.C.x >= r), 'C steht bei ihrem Ehepartner, nicht unter ihren Eltern');
  for (const id of ['K1', 'K1p', 'K2', 'K2p', 'K3', 'K3p']) {
    const k = n[id];
    assert.ok(k.x >= r || k.x + k.w <= l, `${id} (x ${Math.round(k.x)}) steht nicht unter S1 und H1 (${Math.round(l)} bis ${Math.round(r)})`);
  }
});
