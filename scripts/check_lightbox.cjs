#!/usr/bin/env node
// Checks the attachment view (lightbox) in a real browser, without a running
// instance and without a PIN: public/ comes from disk, the attachments are
// invented pictures drawn here (no family data).
//
//   NODE_PATH=$(npm root -g) node scripts/check_lightbox.cjs [--out <folder>]
//
// Exit 0 when at 390x844 and 1440x900, for a tall, a wide and a small picture:
// the opened picture lies completely inside the stage and keeps its
// proportions; a click shows it in its real pixel size, the stage scrolls and
// the clicked point stays under the pointer; the next click shows it whole
// again; a picture that is already shown in real size does not react.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const argv = process.argv.slice(2);
const out = argv.indexOf('--out') >= 0 ? argv[argv.indexOf('--out') + 1] : null;
const root = path.join(__dirname, '..');
const pub = path.join(root, 'public');
const tree = fs.readFileSync(path.join(root, 'tests', 'fixtures', 'verflochtene-familien.json'), 'utf8');
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const PICTURES = { 1: [1500, 2400, 'Hochformat'], 2: [3000, 1200, 'Querformat'], 3: [240, 160, 'Klein'] };
const VIEWPORTS = [[390, 844], [1440, 900]];

const picture = ([w, h, label]) => {
  let lines = '';
  for (let y = 100; y < h; y += 100) lines += `<text x="40" y="${y}" font-size="36" fill="#333">${label} Zeile ${y / 100}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<rect width="${w}" height="${h}" fill="#f4e3d7"/><rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="none" stroke="#b33" stroke-width="16"/>${lines}</svg>`;
};

const measure = () => {
  const stage = document.getElementById('lightbox-stage');
  const img = document.getElementById('lightbox-img');
  const s = stage.getBoundingClientRect(), i = img.getBoundingClientRect();
  return {
    stage: { left: s.left, top: s.top, right: s.right, bottom: s.bottom },
    img: { left: i.left, top: i.top, right: i.right, bottom: i.bottom, width: i.width, height: i.height },
    natural: [img.naturalWidth, img.naturalHeight],
    scroll: [stage.scrollLeft, stage.scrollTop, stage.scrollWidth - stage.clientWidth, stage.scrollHeight - stage.clientHeight],
    zoomed: stage.classList.contains('zoomed'), zoomable: stage.classList.contains('zoomable'),
  };
};
const inside = (m) => m.img.left >= m.stage.left - 0.5 && m.img.top >= m.stage.top - 0.5 &&
  m.img.right <= m.stage.right + 0.5 && m.img.bottom <= m.stage.bottom + 0.5;
const near = (a, b, tol = 1.5) => Math.abs(a - b) <= tol;

(async () => {
  const browser = await chromium.launch();
  let failed = 0;
  for (const [width, height] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.hostname !== 'stammbaum.test') return route.abort();
      const pic = /^\/api\/images\/(\d+)$/.exec(u.pathname);
      if (pic) return route.fulfill({ contentType: 'image/svg+xml', body: picture(PICTURES[pic[1]]) });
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
    await page.evaluate((ids) => {
      state.images.set('check', ids.map(id => ({ id, role: 'Urkunde', caption: 'Erfundenes Beispiel ' + id })));
    }, Object.keys(PICTURES).map(Number));

    for (const [idx, id] of Object.keys(PICTURES).entries()) {
      const [nw, nh, label] = PICTURES[id];
      const problems = [];
      await page.evaluate((i) => openLightbox('check', i), idx);
      await page.waitForFunction(() => document.getElementById('lightbox-img').complete && document.getElementById('lightbox-img').naturalWidth > 0);
      await page.waitForTimeout(300);
      const fit = await page.evaluate(measure);
      if (!inside(fit)) problems.push('fitted picture leaves the stage');
      if (!near(fit.img.width / fit.img.height, nw / nh, 0.02)) problems.push('fitted picture is distorted');
      if (out) await page.screenshot({ path: path.join(out, `lightbox-${width}-${label}-ganz.png`) });

      const larger = nw > fit.img.width + 1;
      if (fit.zoomable !== larger) problems.push(`zoomable is ${fit.zoomable}, expected ${larger}`);
      // Click at about 70 % / 60 % of the picture, on a whole pixel as a pointer does.
      const cx = Math.round(fit.img.left + fit.img.width * 0.7), cy = Math.round(fit.img.top + fit.img.height * 0.6);
      const fx = (cx - fit.img.left) / fit.img.width, fy = (cy - fit.img.top) / fit.img.height;
      await page.mouse.click(cx, cy);
      await page.waitForTimeout(100);
      const full = await page.evaluate(measure);
      if (larger) {
        if (!full.zoomed) problems.push('click did not switch to real size');
        if (!near(full.img.width, nw) || !near(full.img.height, nh)) problems.push(`real size is ${full.img.width}x${full.img.height}, expected ${nw}x${nh}`);
        if (full.scroll[2] <= 0 && full.scroll[3] <= 0) problems.push('stage does not scroll in real size');
        // The clicked point stays under the pointer unless the scroll range ends first.
        const px = full.img.left + full.img.width * fx, py = full.img.top + full.img.height * fy;
        const endX = full.scroll[0] <= 0 || full.scroll[0] >= full.scroll[2] - 1;
        const endY = full.scroll[1] <= 0 || full.scroll[1] >= full.scroll[3] - 1;
        if (!endX && !near(px, cx, 2)) problems.push(`clicked point moved sideways by ${Math.round(px - cx)}`);
        if (!endY && !near(py, cy, 2)) problems.push(`clicked point moved vertically by ${Math.round(py - cy)}`);
        // Every corner can be reached by scrolling.
        const corners = await page.evaluate(() => {
          const stage = document.getElementById('lightbox-stage'), img = document.getElementById('lightbox-img');
          stage.scrollTo(0, 0);
          const a = img.getBoundingClientRect(), s = stage.getBoundingClientRect();
          const topLeft = a.left >= s.left - 0.5 && a.top >= s.top - 0.5;
          stage.scrollTo(stage.scrollWidth, stage.scrollHeight);
          const b = img.getBoundingClientRect();
          return topLeft && b.right <= s.right + 0.5 && b.bottom <= s.bottom + 0.5;
        });
        if (!corners) problems.push('a corner cannot be reached by scrolling');
        if (out) await page.screenshot({ path: path.join(out, `lightbox-${width}-${label}-echt.png`) });
        await page.mouse.click(width / 2, height / 2);
        await page.waitForTimeout(100);
        const back = await page.evaluate(measure);
        if (back.zoomed || !inside(back) || !near(back.img.width, fit.img.width)) problems.push('second click did not show the whole picture again');
      } else if (full.zoomed) problems.push('small picture switched to a zoomed view');
      await page.evaluate(() => closeLightbox());
      if (problems.length) failed++;
      console.log(`${width}x${height} ${label} ${nw}x${nh}: shown ${Math.round(fit.img.width)}x${Math.round(fit.img.height)} ${problems.length ? 'FAILED: ' + problems.join('; ') : 'ok'}`);
    }
    if (errors.length) { failed++; console.log('page errors: ' + errors.join(' | ')); }
    await ctx.close();
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
