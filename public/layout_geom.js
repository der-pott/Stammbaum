// Line geometry and layout quality numbers for the family tree.
//
// Plain ES module, no build step and no DOM access: the browser loads it with
// <script type="module"> and Node with import. It works on straight segments
// {x1,y1,x2,y2,id,dashed}; `id` names the line (path element) a segment
// belongs to, so segments of one line never count against each other.
//
// Used by scripts/test_layout_overlaps.js and tests/layout_lines.test.mjs.
// The layout behaviour itself (computeLayout/renderTree in stammbaum.js) is
// not changed by this module.

export const AVATAR_R = 36;          // keep in sync with stammbaum.js
export const LABEL_H = 68;           // name + dates block under the avatar (PARENT_LABEL_H)
export const MIN_OVERLAP = 2;        // px a shared stretch must exceed
const EPS = 0.5;                     // px tolerance for "same coordinate"
const CURVE_STEPS = 12;

/** Parse an SVG path (M L H V Q C, absolute) into straight segments. */
export function pathToSegments(d, meta = {}) {
  const tokens = String(d).match(/[MLHVQCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [];
  const out = [];
  let cmd = '', i = 0, cx = 0, cy = 0, sx = 0, sy = 0;
  const num = () => parseFloat(tokens[i++]);
  const push = (x2, y2) => {
    out.push({ x1: cx, y1: cy, x2, y2, id: meta.id, dashed: !!meta.dashed });
    cx = x2; cy = y2;
  };
  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++].toUpperCase();
    if (cmd === 'Z') { push(sx, sy); continue; }
    if (cmd === 'M') { cx = sx = num(); cy = sy = num(); cmd = 'L'; }
    else if (cmd === 'L') push(num(), num());
    else if (cmd === 'H') push(num(), cy);
    else if (cmd === 'V') push(cx, num());
    else if (cmd === 'Q' || cmd === 'C') {
      const p = [];
      const n = cmd === 'Q' ? 2 : 3;
      for (let k = 0; k < n; k++) p.push([num(), num()]);
      const pts = [[cx, cy], ...p];
      for (let s = 1; s <= CURVE_STEPS; s++) {
        const t = s / CURVE_STEPS;
        push(...bezier(pts, t));
      }
    } else i++;  // unknown token: skip
  }
  return out;
}

function bezier(pts, t) {
  let p = pts;
  while (p.length > 1) p = p.slice(1).map((q, k) => [p[k][0] + (q[0] - p[k][0]) * t, p[k][1] + (q[1] - p[k][1]) * t]);
  return p[0];
}

const isH = s => Math.abs(s.y1 - s.y2) < 1e-9 && Math.abs(s.x1 - s.x2) >= 1e-9;
const isV = s => Math.abs(s.x1 - s.x2) < 1e-9 && Math.abs(s.y1 - s.y2) >= 1e-9;

/**
 * Collinear overlapping solid segments of different lines (axis-parallel).
 * Returns [{a, b, axis:'h'|'v', at, from, to, length}].
 */
export function collinearOverlaps(segs, minOverlap = MIN_OVERLAP) {
  const solid = segs.filter(s => !s.dashed);
  const out = [];
  for (let i = 0; i < solid.length; i++) {
    for (let j = i + 1; j < solid.length; j++) {
      const a = solid[i], b = solid[j];
      if (a.id !== undefined && a.id === b.id) continue;
      let axis = null;
      if (isH(a) && isH(b) && Math.abs(a.y1 - b.y1) <= EPS) axis = 'h';
      else if (isV(a) && isV(b) && Math.abs(a.x1 - b.x1) <= EPS) axis = 'v';
      if (!axis) continue;
      const [a1, a2, b1, b2] = axis === 'h'
        ? [Math.min(a.x1, a.x2), Math.max(a.x1, a.x2), Math.min(b.x1, b.x2), Math.max(b.x1, b.x2)]
        : [Math.min(a.y1, a.y2), Math.max(a.y1, a.y2), Math.min(b.y1, b.y2), Math.max(b.y1, b.y2)];
      const from = Math.max(a1, b1), to = Math.min(a2, b2);
      if (to - from > minOverlap) {
        out.push({ a, b, axis, at: axis === 'h' ? a.y1 : a.x1, from, to, length: to - from });
      }
    }
  }
  return out;
}

/** Boxes of a node: avatar circle and label rectangle (1 px inset). */
export function nodeShapes(n, avatarR = AVATAR_R) {
  return {
    circle: { cx: n.cx ?? n.x + n.w / 2, cy: n.y + avatarR, r: avatarR - 1 },
    rect: { x0: n.x + 1, x1: n.x + n.w - 1, y0: n.y + 2 * avatarR, y1: n.y + 2 * avatarR + LABEL_H - 1 },
  };
}

function segHitsCircle(s, c) {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((c.cx - s.x1) * dx + (c.cy - s.y1) * dy) / len2));
  return Math.hypot(s.x1 + t * dx - c.cx, s.y1 + t * dy - c.cy) < c.r;
}

function segHitsRect(s, r) {
  // Liang-Barsky clip
  let t0 = 0, t1 = 1;
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
  for (const [p, q] of [[-dx, s.x1 - r.x0], [dx, r.x1 - s.x1], [-dy, s.y1 - r.y0], [dy, r.y1 - s.y1]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return t1 - t0 > 0 && (t1 - t0) * Math.hypot(dx, dy) > 0.5;
}

/** Solid segments that run through a node's avatar or label. [{seg, node}] */
export function segmentsThroughNodes(segs, nodes, avatarR = AVATAR_R) {
  const shapes = nodes.map(n => [n, nodeShapes(n, avatarR)]);
  const out = [];
  for (const s of segs) {
    if (s.dashed) continue;
    for (const [node, sh] of shapes) {
      if (segHitsCircle(s, sh.circle) || segHitsRect(s, sh.rect)) out.push({ seg: s, node });
    }
  }
  return out;
}

export const GLYPH_R = 9;             // half the size of a heart on a marriage line

/** Marriage glyphs (hearts, status marks; {x, y} = centre) that sit on a node's avatar or label. [{glyph, node}] */
export function glyphsOnNodes(glyphs, nodes, avatarR = AVATAR_R, glyphR = GLYPH_R) {
  const out = [];
  for (const g of glyphs) {
    for (const node of nodes) {
      const { circle, rect } = nodeShapes(node, avatarR);
      const onAvatar = Math.hypot(g.x - circle.cx, g.y - circle.cy) < circle.r + glyphR;
      const onLabel = g.x > rect.x0 - glyphR && g.x < rect.x1 + glyphR && g.y > rect.y0 - glyphR && g.y < rect.y1 + glyphR;
      if (onAvatar || onLabel) out.push({ glyph: g, node });
    }
  }
  return out;
}

/** Proper crossings (interior of both segments) of different lines. */
export function crossings(segs) {
  const out = [];
  const E = 1e-6;
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      const a = segs[i], b = segs[j];
      if (a.id !== undefined && a.id === b.id) continue;
      const d1x = a.x2 - a.x1, d1y = a.y2 - a.y1, d2x = b.x2 - b.x1, d2y = b.y2 - b.y1;
      const den = d1x * d2y - d1y * d2x;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((b.x1 - a.x1) * d2y - (b.y1 - a.y1) * d2x) / den;
      const u = ((b.x1 - a.x1) * d1y - (b.y1 - a.y1) * d1x) / den;
      if (t > E && t < 1 - E && u > E && u < 1 - E) {
        out.push({ a, b, x: a.x1 + t * d1x, y: a.y1 + t * d1y });
      }
    }
  }
  return out;
}

/** Total width of the layout (leftmost to rightmost node edge). */
export function layoutWidth(nodes) {
  if (!nodes.length) return 0;
  return Math.max(...nodes.map(n => n.x + n.w)) - Math.min(...nodes.map(n => n.x));
}

/** Quality numbers for one drawn tree. */
export function analyzeLines(segs, nodes) {
  return {
    collinear: collinearOverlaps(segs).length,
    throughNodes: segmentsThroughNodes(segs, nodes).length,
    crossings: crossings(segs).length,
    width: layoutWidth(nodes),
  };
}
