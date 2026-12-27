// Manual positions belong to the layout they were made on (Max 27.12.2026:
// the live tree showed overlaps the automatic layout does not have). A saved
// offset is a distance from the automatic place of a person; on another
// layout it puts people on top of lines and of each other. So saved positions
// carry the signature of their layout and are dropped when it differs, and
// "Auto-Ausrichten" returns to the automatic layout at any time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRenderer, measure } from '../scripts/layout_harness.mjs';
import { glyphsOnNodes } from '../public/layout_geom.js';

const here = dirname(fileURLToPath(import.meta.url));
const real = JSON.parse(readFileSync(join(here, 'fixtures', 'verflochtene-familien.json'), 'utf8'));
const isLine = (s) => !s.dashed && !/edge-slash/.test(s.cls || '');

test('gespeicherte Positionen gelten nur fuer das Layout, auf dem sie entstanden', () => {
  const R = createRenderer();
  const ov = { p1: { dx: 150 } };
  assert.deepEqual(R.call('posOverridesFor', { sig: 'a', ov }, 'a'), ov);
  assert.deepEqual(R.call('posOverridesFor', { sig: 'a', ov }, 'b'), {}, 'anderes Layout');
  assert.deepEqual(R.call('posOverridesFor', ov, 'a'), {}, 'altes Format ohne Signatur');
  assert.deepEqual(R.call('posOverridesFor', null, 'a'), {});
  assert.deepEqual(R.call('posOverridesFor', 'kaputt', 'a'), {});
});

test('die Signatur haengt an den Daten und am Stand des Layouts', () => {
  const R = createRenderer();
  R.render(real);
  const sig = R.call('layoutSignature');
  assert.match(sig, /^v\d+\./, 'Layout-Stand steht in der Signatur');
  R.render({ persons: real.persons.slice(1), edges: real.edges });
  assert.notEqual(R.call('layoutSignature'), sig);
});

test('Auto-Ausrichten verwirft verschobene Positionen und laesst sich zuruecknehmen', () => {
  const R = createRenderer();
  const clean = R.render(real);
  const before = JSON.stringify(clean.nodes.map(n => [n.id, n.x]));
  const moved = { [real.persons[5].id]: { dx: 400 }, [real.persons[20].id]: { dx: -650 } };
  const dragged = R.render(real, moved);
  assert.notEqual(JSON.stringify(dragged.nodes.map(n => [n.id, n.x])), before);

  const undo = R.call('autoAlign');
  assert.equal(undo, true, 'es gab Positionen, also gibt es ein Zurueck');
  const aligned = R.redraw();
  assert.equal(JSON.stringify(aligned.nodes.map(n => [n.id, n.x])), before, 'wieder das automatische Layout');
  const m = measure(aligned);
  assert.equal(m.nodeOverlaps + m.lineOverlaps, 0);
  assert.equal(m.detail.cross.filter(c => isLine(c.a) && isLine(c.b)).length, 0);

  R.call('undoAutoAlign');
  assert.equal(JSON.stringify(R.redraw().nodes.map(n => [n.id, n.x])), JSON.stringify(dragged.nodes.map(n => [n.id, n.x])));
  assert.equal(R.call('autoAlign'), true);
  assert.equal(R.call('autoAlign'), false, 'ohne verschobene Positionen nichts zurueckzunehmen');
});

test('kein Herz und kein Status-Zeichen liegt auf einer Person', () => {
  const drawn = createRenderer().render(real);
  assert.ok(drawn.glyphs.length >= 15, `Zeichen der Ehelinien erfasst: ${drawn.glyphs.length}`);
  assert.deepEqual(glyphsOnNodes(drawn.glyphs, drawn.nodes).map(h => h.node.id), []);
});

test('glyphsOnNodes erkennt ein Herz auf einem Avatar und auf einem Namen', () => {
  const node = { id: 'n', x: 100, y: 100, w: 120, cx: 160 };
  assert.equal(glyphsOnNodes([{ x: 160, y: 136 }], [node]).length, 1, 'auf dem Avatar');
  assert.equal(glyphsOnNodes([{ x: 160, y: 190 }], [node]).length, 1, 'auf dem Namen');
  assert.equal(glyphsOnNodes([{ x: 230, y: 136 }], [node]).length, 0, 'daneben');
});
