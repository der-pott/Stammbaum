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
