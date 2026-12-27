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
// or cross; 1 otherwise.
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

(async () => {
  const browser = await chromium.launch();
  let failed = 0;
  for (const [width, height] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: width < 600, isMobile: width < 600 });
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
      const segs = [];
      let n = 0;
      for (const el of document.querySelectorAll('#tree g.edges > *')) {
        const cls = el.getAttribute('class') || '';
        const meta = { id: 'L' + n++, dashed: /hypothetical|edge-spouse-remote/.test(cls) };
        if (el.tagName === 'path' && el.getAttribute('d')) segs.push(...geom.pathToSegments(el.getAttribute('d'), meta).map(s => ({ ...s, cls })));
      }
      const solid = (s) => !s.dashed && !/edge-slash/.test(s.cls);
      return {
        nodes: boxes.length, canvasTop: Math.round(canvas.top), canvasBottom: Math.round(canvas.bottom),
        treeTop: Math.round(top), treeBottom: Math.round(bottom), treeWidth: Math.round(right - left), canvasWidth: Math.round(canvas.width),
        movedBy: Math.round(left - moved), zoom: Number(state.pz.k.toFixed(3)),
        lineOverlaps: geom.collinearOverlaps(segs).length + geom.segmentsThroughNodes(segs, state.layout.nodes).length,
        solidCrossings: geom.crossings(segs).filter(c => solid(c.a) && solid(c.b)).length,
      };
    });
    // K6: on the phone the tree fits in height and moves sideways; at both sizes no line overlap.
    const phone = width < 600;
    const ok = m.nodes > 0 && !errors.length && m.lineOverlaps === 0 && m.solidCrossings === 0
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
