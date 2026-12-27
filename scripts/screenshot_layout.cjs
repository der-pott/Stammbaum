#!/usr/bin/env node
// Screenshots of the tree for A-003 K6, without a running instance and
// without a PIN: the browser loads public/ from disk and gets the tree from a
// file (default: tests/fixtures/verflochtene-familien.json, the structure of
// the real tree without names). Shows the DRAWING, not the logged-in live site.
//
//   node scripts/screenshot_layout.cjs [--file tree.json] [--out docs/analyse/bilder]
//
// Needs Playwright (not a dependency of this repo): NODE_PATH=$(npm root -g).
// Exit 0 when at 390x844 the fitted tree lies inside the canvas in height and
// can be moved sideways, and at 390x844 and 1440x900 no solid lines overlap
// or cross and no heart sits on a person; 1 otherwise. Each size is drawn
// three times: in a fresh browser, in a browser that still holds manual
// positions of the former format, and after people were dragged and
// "Auto-Ausrichten" was pressed.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const argv = process.argv.slice(2);
const opt = (name, dflt) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : dflt; };
const root = path.join(__dirname, '..');
const pub = path.join(root, 'public');
const tree = fs.readFileSync(opt('--file', path.join(root, 'tests', 'fixtures', 'verflochtene-familien.json')), 'utf8');
const out = opt('--out', path.join(root, 'docs', 'analyse', 'bilder'));
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const VIEWPORTS = [[390, 844], [1440, 900]];

// Lines, crossings and hearts of the tree as the browser has drawn it.
const drawing = async () => {
  const geom = await import('/layout_geom.js');
  const segs = [];
  const glyphs = [];
  let n = 0;
  for (const el of document.querySelectorAll('#tree g.edges > *')) {
    const cls = el.getAttribute('class') || '';
    const meta = { id: 'L' + n++, dashed: /hypothetical|edge-spouse-remote/.test(cls) };
    if (el.tagName === 'path' && el.getAttribute('d')) segs.push(...geom.pathToSegments(el.getAttribute('d'), meta).map(s => ({ ...s, cls })));
    if (el.tagName === 'line') segs.push({ x1: +el.getAttribute('x1'), y1: +el.getAttribute('y1'), x2: +el.getAttribute('x2'), y2: +el.getAttribute('y2'), cls, ...meta });
    if (el.tagName === 'text' && /edge-glyph/.test(cls)) glyphs.push({ x: +el.getAttribute('x'), y: +el.getAttribute('y') });
  }
  const solid = (s) => !s.dashed && !/edge-slash/.test(s.cls);
  return {
    nodeOverlaps: (state.layout.overlaps || []).length,
    lineOverlaps: geom.collinearOverlaps(segs).length + geom.segmentsThroughNodes(segs, state.layout.nodes).length,
    solidCrossings: geom.crossings(segs).filter(c => solid(c.a) && solid(c.b)).length,
    glyphsOnNodes: geom.glyphsOnNodes(glyphs, state.layout.nodes).length,
    glyphs: glyphs.length,
  };
};
const clean = (d) => d.nodeOverlaps === 0 && d.lineOverlaps === 0 && d.solidCrossings === 0 && d.glyphsOnNodes === 0 && d.glyphs > 0;

(async () => {
  const browser = await chromium.launch();
  let failed = 0;
  for (const [width, height] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: width < 600, isMobile: width < 600 });
    // A browser that used the site before: manual positions in the former
    // format, made on a former layout. They must not reach the drawing.
    await ctx.addInitScript((ids) => {
      const old = {};
      ids.forEach((id, i) => { old[id] = { dx: (i % 2 ? 1 : -1) * (200 + 150 * (i % 5)) }; });
      localStorage.setItem('sb-pos-overrides', JSON.stringify(old));
    }, JSON.parse(tree).persons.filter((_, i) => i % 4 === 0).map(p => p.id));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.hostname !== 'stammbaum.test') return route.abort();
      if (u.pathname === '/api/auth/me') return route.fulfill({ json: { role: 'viewer', authenticated: true } });
      if (u.pathname === '/api/tree') return route.fulfill({ contentType: 'application/json', body: tree });
      if (u.pathname === '/api/persons') return route.fulfill({ contentType: 'application/json', body: JSON.stringify(JSON.parse(tree).persons) });
      if (u.pathname.startsWith('/api/')) return route.fulfill({ json: {} });
      const f = path.join(pub, u.pathname === '/' ? 'index.html' : u.pathname);
      if (!f.startsWith(pub) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ contentType: mime[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    await page.goto('http://stammbaum.test/');
    await page.waitForSelector('#tree g.node');
    await page.evaluate(() => fitTree());
    await page.waitForTimeout(400);
    const m = await page.evaluate(async () => {
      const geom = await import('/layout_geom.js');
      const canvas = document.getElementById('tree-canvas').getBoundingClientRect();
      const boxes = [...document.querySelectorAll('#tree g.node')].map(g => g.getBoundingClientRect());
      const top = Math.min(...boxes.map(b => b.top)), bottom = Math.max(...boxes.map(b => b.bottom));
      const left = Math.min(...boxes.map(b => b.left)), right = Math.max(...boxes.map(b => b.right));
      const before = state.pz.x;
      // The same call a one-finger drag ends in: move the view and redraw.
      state.pz.x -= 120; renderTree();
      const moved = Math.min(...[...document.querySelectorAll('#tree g.node')].map(g => g.getBoundingClientRect().left));
      state.pz.x = before; renderTree();
      return {
        nodes: boxes.length, canvasTop: Math.round(canvas.top), canvasBottom: Math.round(canvas.bottom),
        treeTop: Math.round(top), treeBottom: Math.round(bottom), treeWidth: Math.round(right - left), canvasWidth: Math.round(canvas.width),
        movedBy: Math.round(left - moved), zoom: Number(state.pz.k.toFixed(3)),
      };
    });
    m.formerPositions = await page.evaluate(drawing);
    // People dragged by hand on this layout, kept over a reload ...
    await page.evaluate(() => {
      state.layout.nodes.filter((_, i) => i % 4 === 0).forEach((nd, i) => { state.posOverrides[nd.id] = { dx: (i % 2 ? 1 : -1) * (200 + 150 * (i % 5)) }; });
      savePosOverrides();
    });
    await page.reload();
    await page.waitForSelector('#tree g.node');
    const dragged = await page.evaluate(() => Object.keys(state.posOverrides).length);
    // ... then "Auto-Ausrichten", and its way back.
    await page.click('#btn-auto-align');
    await page.waitForSelector('.toast-action');
    m.afterAutoAlign = await page.evaluate(drawing);
    await page.click('.toast-action');
    const restored = await page.evaluate(() => Object.keys(state.posOverrides).length);
    await page.click('#btn-auto-align');
    await page.waitForTimeout(400);
    m.buttons = dragged > 0 && restored === dragged && await page.evaluate(() => Object.keys(state.posOverrides).length) === 0;
    // K6: on the phone the tree fits in height and moves sideways; at both sizes no line overlap.
    const phone = width < 600;
    const ok = m.nodes > 0 && !errors.length && clean(m.formerPositions) && clean(m.afterAutoAlign) && m.buttons
      && (!phone || (m.treeTop >= m.canvasTop && m.treeBottom <= m.canvasBottom && m.movedBy > 0));
    if (!ok) failed++;
    // Picture: view moved sideways to the middle of the tree (height untouched).
    await page.evaluate(() => {
      const c = document.getElementById('tree-canvas').getBoundingClientRect();
      const b = [...document.querySelectorAll('#tree g.node')].map(g => g.getBoundingClientRect());
      const mid = (Math.min(...b.map(x => x.left)) + Math.max(...b.map(x => x.right))) / 2;
      state.pz.x += c.left + c.width / 2 - mid; renderTree();
    });
    const file = path.join(out, `baum-${width}x${height}.png`);
    await page.screenshot({ path: file });
    console.log(`${width}x${height}: ${ok ? 'ok' : 'FEHLER'} ${JSON.stringify(m)}${errors.length ? ' ' + errors[0] : ''} -> ${path.relative(root, file)}`);
    await ctx.close();
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
