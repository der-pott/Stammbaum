// Stammbaum frontend — Vanilla ES2024, no build step.
// Family archive style: paper + ink + time axis.

const api = {
  async list() { return j(await fetch('/api/persons')); },
  async get(id) { return j(await fetch(`/api/persons/${id}`)); },
  async create(data) { return j(await fetch('/api/persons', postJson(data))); },
  async update(id, data) { return j(await fetch(`/api/persons/${id}`, patchJson(data))); },
  async remove(id) { return j(await fetch(`/api/persons/${id}`, { method: 'DELETE' })); },
  async tree() { return j(await fetch('/api/tree')); },
  async createEdge(data) { return j(await fetch('/api/edges', postJson(data))); },
  async updateEdge(id, data) { return j(await fetch(`/api/edges/${id}`, patchJson(data))); },
  async removeEdge(id) { return j(await fetch(`/api/edges/${id}`, { method: 'DELETE' })); },
  async research(person_id) { return j(await fetch('/api/ai/research', postJson({ person_id }))); },
  async latestResearch(person_id) {
    const r = await fetch(`/api/ai/runs/${person_id}/latest`);
    if (r.status === 404) return null;
    return j(r);
  },
  async importGedcom(file) {
    return j(await fetch('/api/import/gedcom', {
      method: 'POST',
      headers: { 'content-type': 'application/x-gedcom' },
      body: file,
    }));
  },
  async me() {
    const r = await fetch('/api/auth/me');
    if (r.status === 401) return null;
    if (!r.ok) throw new Error('auth-check fehlgeschlagen');
    return r.json();
  },
  async login(role, pin) { return j(await fetch('/api/auth/login', postJson({ role, pin }))); },
  async logout() { return j(await fetch('/api/auth/logout', { method: 'POST' })); },
  async personDetail(id) { return j(await fetch(`/api/persons/${id}`)); },
  async uploadImage(file, caption) {
    const qs = caption ? ('?caption=' + encodeURIComponent(caption)) : '';
    return j(await fetch('/api/images' + qs, {
      method: 'POST',
      headers: { 'content-type': file.type || 'application/octet-stream' },
      body: file,
    }));
  },
  async linkImage(person_id, image_id, role) {
    return j(await fetch('/api/person-images', postJson({ person_id, image_id, role })));
  },
  async unlinkImage(person_id, image_id) {
    return j(await fetch('/api/person-images', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ person_id, image_id }),
    }));
  },
  async setPortrait(person_id, image_id) {
    return j(await fetch(`/api/persons/${person_id}/portrait`, postJson({ image_id })));
  },
  async cropPortrait(person_id, image_id, x, y, size, rotate) {
    return j(await fetch(`/api/persons/${person_id}/portrait/crop`, postJson({ image_id, x, y, size, rotate: rotate || 0 })));
  },
  async bio(person_id) {
    const r = await fetch(`/api/persons/${person_id}/biography`);
    if (r.status === 404) return null;
    return j(r);
  },
  async makeBio(person_id) {
    return j(await fetch(`/api/persons/${person_id}/biography`, { method: 'POST' }));
  },
  async aiReview(person_id) {
    return j(await fetch(`/api/persons/${person_id}/ai-review`, { method: 'POST' }));
  },
  async aiReviewApply(review_id, accepted) {
    return j(await fetch(`/api/ai-reviews/${review_id}/apply`, postJson({ accepted })));
  },
  async aiResearch(person_id, body) { return j(await fetch(`/api/persons/${person_id}/ai-research`, postJson(body || {}))); },
  async getAiResearch(review_id) { return j(await fetch(`/api/ai-reviews/${review_id}`)); },
  async listSub(person_id, kind) {
    return j(await fetch(`/api/persons/${person_id}/${kind}`));
  },
  async createSub(person_id, kind, data) {
    return j(await fetch(`/api/persons/${person_id}/${kind}`, postJson(data)));
  },
  async updateSub(person_id, kind, id, data) {
    return j(await fetch(`/api/persons/${person_id}/${kind}/${id}`, patchJson(data)));
  },
  async deleteSub(person_id, kind, id) {
    return j(await fetch(`/api/persons/${person_id}/${kind}/${id}`, { method: 'DELETE' }));
  },
  async scrape(person_id, sources) {
    return j(await fetch(`/api/persons/${person_id}/research/scrape`, postJson({ sources: sources || null })));
  },
  async scrapeSource(person_id, key) {
    return j(await fetch(`/api/persons/${person_id}/research/scrape-source/${key}`, postJson({ use_cache: false })));
  },
  async scrapeJob(job_id) {
    return j(await fetch(`/api/research/jobs/${job_id}`));
  },
  async listHits(person_id) {
    return j(await fetch(`/api/persons/${person_id}/research/hits`));
  },
  async importResearchImage(hit_id, role, setAsPortrait) {
    return j(await fetch(`/api/research/hits/${hit_id}/import-image`, postJson({ role, set_as_portrait: !!setAsPortrait })));
  },
  async applyHit(hit_id, action) {
    return j(await fetch(`/api/research/hits/${hit_id}/apply`, postJson({ action })));
  },
  async researchSources() { return j(await fetch('/api/research/sources')); },
  async researchAddUrl(person_id, url) {
    return j(await fetch(`/api/persons/${person_id}/research/add-url`, postJson({ url })));
  },
  async listOpenReviews(person_id) {
    return j(await fetch(`/api/persons/${person_id}/ai-reviews`));
  },
  async getReview(review_id) {
    return j(await fetch(`/api/ai-reviews/${review_id}`));
  },
  async researchConsensus(person_id) {
    return j(await fetch(`/api/persons/${person_id}/research/consensus`));
  },
  async anniversaries(days = 30) { return j(await fetch(`/api/dashboard/anniversaries?days=${days}`)); },
  async stats() { return j(await fetch('/api/dashboard/stats')); },
  async undoStack() { return j(await fetch('/api/undo/stack')); },
  async undo() { return j(await fetch('/api/undo', { method: 'POST' })); },
  async redo() { return j(await fetch('/api/redo', { method: 'POST' })); },
};
function postJson(data) { return { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }; }
function patchJson(data) { return { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }; }
async function j(r) {
  if (r.status === 401) { state.role = null; applyRole(); openLoginDialog(); throw new Error('Login erforderlich'); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.statusText);
  return r.json();
}

const state = {
  persons: [], edges: [], selected: null, filter: '', role: null,
  images: new Map(),
  pz: { x: 0, y: 0, k: 1 },
  dragging: null,
  layout: null,
  latestRunCache: new Map(),
  focusLineage: localStorage.getItem('sb-focus-lineage') === '1',
  editMode: false,
  posOverrides: {},  // filled by loadPosOverrides() once the tree is loaded
};
const GRID_X = 50;  // horizontal snap grid for manual layout tweaks

// Manual positions ({personId: {dx}}) are offsets from the automatic place of
// a person, so they only make sense on the layout they were dragged on. They
// are stored with that layout's signature and dropped when the data or the
// placement rules changed; applied to another layout they put people on top
// of lines and of each other. The former key 'sb-pos-overrides' had no
// signature and is no longer read.
const POS_KEY = 'sb-pos-overrides-v2';
function posOverridesFor(saved, sig) {
  if (!saved || typeof saved !== 'object' || saved.sig !== sig) return {};
  return saved.ov && typeof saved.ov === 'object' ? saved.ov : {};
}
function loadPosOverrides() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); } catch (e) {}
  state.posOverrides = posOverridesFor(saved, layoutSignature());
}
function savePosOverrides() {
  try { localStorage.setItem(POS_KEY, JSON.stringify({ sig: layoutSignature(), ov: state.posOverrides || {} })); } catch(e) {}
}

// "Auto-Ausrichten": back to the automatic layout. Drops the manual positions
// and the remembered order, so the tree is placed from scratch. Returns
// whether there were manual positions; undoAutoAlign() puts those back.
let autoAlignUndo = null;
function autoAlign() {
  const prev = state.posOverrides || {};
  const had = Object.keys(prev).length > 0;
  autoAlignUndo = had ? prev : null;
  state.posOverrides = {};
  savePosOverrides();
  try { localStorage.removeItem(LAYOUT_ORDER_KEY); } catch (e) {}
  layoutSearch.sig = null;
  return had;
}
function undoAutoAlign() {
  if (!autoAlignUndo) return false;
  state.posOverrides = autoAlignUndo;
  autoAlignUndo = null;
  savePosOverrides();
  return true;
}

// Compute set of person IDs in the lineage of a focus person:
// ancestors (recursive parents), descendants (recursive children),
// and the direct partners of persons in that path. Returns Set<string>.
function lineageIdsOf(focusId) {
  const result = new Set();
  if (!focusId) return result;
  const parentsOf = new Map();   // id -> [parentIds]
  const childrenOf = new Map();  // id -> [childIds]
  const spousesOf = new Map();   // id -> [spouseIds]
  for (const p of state.persons) { parentsOf.set(p.id, []); childrenOf.set(p.id, []); spousesOf.set(p.id, []); }
  for (const e of state.edges) {
    if (e.type === 'parent') {
      childrenOf.get(e.from_id)?.push(e.to_id);
      parentsOf.get(e.to_id)?.push(e.from_id);
    } else if (e.type === 'spouse') {
      spousesOf.get(e.from_id)?.push(e.to_id);
      spousesOf.get(e.to_id)?.push(e.from_id);
    }
  }
  // BFS ancestors
  const upQ = [focusId];
  while (upQ.length) {
    const id = upQ.shift();
    if (result.has(id)) continue;
    result.add(id);
    for (const p of (parentsOf.get(id) || [])) upQ.push(p);
  }
  // BFS descendants
  const downQ = [focusId];
  const seenDown = new Set();
  while (downQ.length) {
    const id = downQ.shift();
    if (seenDown.has(id)) continue;
    seenDown.add(id);
    result.add(id);
    for (const c of (childrenOf.get(id) || [])) downQ.push(c);
  }
  // Add direct partners of every lineage member
  const lineageSoFar = [...result];
  for (const id of lineageSoFar) {
    for (const s of (spousesOf.get(id) || [])) result.add(s);
  }
  return result;
}

/* --- URL routing ---------------------------------------------------- */
function parseHash() {
  const m = location.hash.match(/^#person\/([a-f0-9-]+)/i);
  return m ? m[1] : null;
}
function setHash(id) {
  const want = id ? `#person/${id}` : '';
  if (location.hash !== want) history.replaceState(null, '', want || location.pathname);
}
window.addEventListener('hashchange', () => {
  const id = parseHash();
  if (id !== state.selected) { state.selected = id; render(); }
});

/* --- Theme ---------------------------------------------------------- */
function initTheme() {
  const saved = localStorage.getItem('sb-theme');
  if (saved) document.documentElement.dataset.theme = saved;
}
function toggleTheme() {
  const cur = document.documentElement.dataset.theme;
  const next = cur === 'dark' ? 'light' : cur === 'light' ? '' : 'dark';
  if (next) document.documentElement.dataset.theme = next;
  else delete document.documentElement.dataset.theme;
  localStorage.setItem('sb-theme', next);
}

/* --- Data load ------------------------------------------------------ */
async function reload() {
  const t = await api.tree();
  const firstLoad = !state.persons.length;
  state.persons = t.persons;
  state.edges = t.edges;
  loadPosOverrides();
  const h = parseHash();
  if (h && state.persons.some(p => p.id === h)) state.selected = h;
  if (firstLoad && document.fonts && document.fonts.ready) {
    try { await document.fonts.load('600 13px "Instrument Sans"'); } catch(_) {}
    try { await document.fonts.ready; } catch(_) {}
  }
  render();
  if (firstLoad) requestAnimationFrame(fitTree);
}

/* --- Auth ----------------------------------------------------------- */
function applyRole() {
  const loggedIn = !!state.role;
  document.getElementById('app-main').hidden = !loggedIn;
  const badge = document.getElementById('role-badge');
  badge.hidden = !loggedIn;
  badge.textContent = state.role ? (state.role === 'editor' ? 'Editor' : 'Betrachter') : '';
  document.getElementById('btn-logout').hidden = !loggedIn;
  document.getElementById('fab-list').hidden = !loggedIn;
  // Anniversaries + Stats sichtbar für alle angemeldeten (auch viewer)
  const anv = document.getElementById('btn-anniversaries');
  if (anv) anv.hidden = !loggedIn;
  const st = document.getElementById('btn-stats');
  if (st) st.hidden = !loggedIn;
  const canEdit = state.role === 'editor';
  for (const el of document.querySelectorAll('[data-editor]')) el.hidden = !canEdit;
  const editBtn = document.getElementById('btn-edit-layout');
  if (editBtn) editBtn.hidden = !canEdit;
  if (loggedIn) startAnniversariesPolling();
}

function openLoginDialog() {
  const dlg = document.getElementById('login-dialog');
  const form = document.getElementById('login-form');
  const err = document.getElementById('login-error');
  err.hidden = true;
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    err.hidden = true;
    const data = Object.fromEntries(new FormData(form));
    try {
      const r = await api.login(data.role, data.pin);
      state.role = r.role;
      applyRole();
      dlg.close();
      await reload();
    } catch (e) {
      err.textContent = e.message || 'Fehler beim Anmelden';
      err.hidden = false;
    }
  };
  if (!dlg.open) dlg.showModal();
}

async function logout() {
  try { await api.logout(); } catch (_) {}
  state.role = null; state.persons = []; state.edges = []; state.selected = null;
  setHash(null);
  applyRole();
  openLoginDialog();
}

/* --- Helpers -------------------------------------------------------- */
function nameOf(p) {
  const parts = [p.title, p.given_name, p.surname].filter(Boolean);
  return parts.join(' ') || '(ohne Namen)';
}
function primaryNameOf(p) {
  const nick = (p.nicknames || '').split(',')[0]?.trim();
  const title = p.title || '';
  if (nick && nick !== p.given_name) return [title, nick, p.surname].filter(Boolean).join(' ');
  return nameOf(p);
}
function fullNameOf(p) { return nameOf(p); }
function hasAltName(p) {
  const nick = (p.nicknames || '').split(',')[0]?.trim();
  return nick && nick !== p.given_name;
}
function initialsOf(p) {
  const first = (p.given_name || '').split(/[\s-]+/)[0] || '';
  const last  = (p.surname || '').split(/[\s-]+/)[0] || '';
  return (first.slice(0, 1) + last.slice(0, 1)).toUpperCase() || '·';
}
function year(s) { return (s || '').match(/\b(1[6-9]\d{2}|20\d{2}|21\d{2})\b/)?.[1] || null; }
function fmtLifeShort(p) {
  const b = year(p.birth_date), d = year(p.death_date);
  if (b && d) return `${b}–${d}`;
  if (b) return `*${b}`;
  if (d) return `✝${d}`;
  return '';
}
function fmtPlace(p) {
  return [p.birth_place, p.death_place].filter(Boolean)[0] || '';
}

/* --- German date I/O ------------------------------------------------ */
// Normalise "21071983" / "210783" / "21-07-1983" / "21/7/83" into "21.07.1983".
// Already-German ("21.07.1983") passes through. Free text ("Sommer 1983",
// "ca. 1941", "um 1900") is left untouched.
function parseGermanDate(raw) {
  if (!raw) return raw;
  const s = String(raw).trim();
  if (!s) return s;
  if (/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
  const digitsOnly = /^\d+$/.test(s);
  if (digitsOnly && s.length === 8) {
    return `${s.slice(0, 2)}.${s.slice(2, 4)}.${s.slice(4, 8)}`;
  }
  if (digitsOnly && s.length === 6) {
    const dd = s.slice(0, 2), mm = s.slice(2, 4), yy = parseInt(s.slice(4, 6), 10);
    const thisYY = new Date().getFullYear() % 100;
    const yyyy = yy <= thisYY ? 2000 + yy : 1900 + yy;
    return `${dd}.${mm}.${yyyy}`;
  }
  const m = s.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{2,4})$/);
  if (m) {
    const dd = m[1].padStart(2, '0');
    const mm = m[2].padStart(2, '0');
    let yyyy = m[3];
    if (yyyy.length === 2) {
      const yy = parseInt(yyyy, 10);
      yyyy = String(yy <= new Date().getFullYear() % 100 ? 2000 + yy : 1900 + yy);
    }
    return `${dd}.${mm}.${yyyy}`;
  }
  return raw;
}

// For display: ISO "1941-07-21" → "21.07.1941"; already-German passes through;
// free text passes through.
function fmtDateDisplay(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return `${iso[3]}.${iso[2]}.${iso[1]}`;
  return s;
}

// For storage: German "21.07.1983" → ISO "1983-07-21". Keeps DB sortable chronologically.
// Also accepts "21071983" / "210783" / "21-07-83" via parseGermanDate first, then normalizes.
// Free text (unknown shape) is passed through unchanged.
function toIsoDate(raw) {
  if (!raw) return raw;
  const german = parseGermanDate(raw);
  const m = String(german).match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  const iso = String(german).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return german;
  return german; // free text
}

// Legacy name retained for callers; now defers to fmtDateDisplay.
function fmtDate(raw) { return fmtDateDisplay(raw); }

// --- Date Precision helpers --------------------------------------------
// Detect precision + extract a canonical date string from freetext input.
// Returns {date, precision} where precision in EXACT|MONTH|YEAR|APPROXIMATE|RANGE|UNKNOWN.
function detectDatePrecision(raw) {
  if (!raw) return { date: raw, precision: 'EXACT' };
  const s = String(raw).trim();
  if (!s) return { date: s, precision: 'EXACT' };
  // "ca. 1920", "um 1920", "etwa 1920" → APPROXIMATE
  const approxMatch = s.match(/^(?:ca\.?|um|etwa|around|about)\s*(.+)$/i);
  if (approxMatch) {
    const inner = parseGermanDate(approxMatch[1].trim());
    return { date: inner, precision: 'APPROXIMATE' };
  }
  // "1920-1925" or "1920–1925" → RANGE
  if (/^\d{4}\s*[-–]\s*\d{4}$/.test(s)) {
    return { date: s.replace(/\s+/g, ''), precision: 'RANGE' };
  }
  // "Sommer 1920" / "Winter 1920" → YEAR
  if (/^(Frühling|Sommer|Herbst|Winter)\s+\d{4}$/i.test(s)) {
    return { date: s, precision: 'YEAR' };
  }
  // "unbekannt" / "unknown" / "?" → UNKNOWN
  if (/^(unbekannt|unknown|\?|k\.a\.)$/i.test(s)) {
    return { date: null, precision: 'UNKNOWN' };
  }
  // Just year (4 digits) → YEAR
  if (/^\d{4}$/.test(s)) {
    return { date: s, precision: 'YEAR' };
  }
  // Month-year "MM.JJJJ" / "MM/JJJJ" → MONTH
  if (/^\d{1,2}[.\/]\d{4}$/.test(s)) {
    return { date: s.replace('/','.'), precision: 'MONTH' };
  }
  // Default: try full date parsing, EXACT
  return { date: parseGermanDate(s), precision: 'EXACT' };
}

// Render a date with its precision prefix: "ca. 1920", "~ 1920", etc.
function fmtDateWithPrecision(raw, precision) {
  if (!raw) {
    if (precision === 'UNKNOWN') return 'unbekannt';
    return '';
  }
  const display = fmtDateDisplay(raw);
  switch (precision) {
    case 'APPROXIMATE': return 'ca. ' + display;
    case 'YEAR':        return display;
    case 'MONTH':       return display;
    case 'RANGE':       return display;
    case 'UNKNOWN':     return 'unbekannt';
    case 'EXACT':
    default:            return display;
  }
}

// Wire blur-handlers on date-shaped inputs inside a form or dialog.
function wireDateInputs(root) {
  if (!root) return;
  root.querySelectorAll('input').forEach(inp => {
    const name = inp.getAttribute('name') || '';
    if (!/date|^date$|^year$|since|until|start|end/i.test(name)) return;
    const t = (inp.getAttribute('type') || 'text').toLowerCase();
    if (t !== 'text' && t !== '') return;
    inp.setAttribute('placeholder', 'TT.MM.JJJJ');
    inp.setAttribute('inputmode', 'numeric');
    inp.addEventListener('blur', () => {
      const parsed = parseGermanDate(inp.value);
      if (parsed !== inp.value) inp.value = parsed;
    });
  });
}
function escapeHtml(s) { return (s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(c));
  }
  return el;
}

/* --- Render --------------------------------------------------------- */
function render() {
  renderList();
  renderTree();
  renderDetail();
  setHash(state.selected);
}

function renderList() {
  const ul = document.getElementById('person-list');
  const f = state.filter.toLowerCase();
  const fPhonetic = f.length >= 3 ? colognePhonetic(f) : '';
  const items = state.persons
    .map(p => ({ p, hay: `${nameOf(p)} ${p.nicknames || ''} ${p.birth_place || ''} ${p.death_place || ''} ${year(p.birth_date) || ''}`.toLowerCase() }))
    .filter(({ p, hay }) => {
      if (!f) return true;
      if (hay.includes(f)) return true;
      // Phonetic fallback: match first-given or surname Cologne-equal.
      if (!fPhonetic) return false;
      const first = (p.given_name || '').split(/\s+/)[0];
      return colognePhonetic(first) === fPhonetic
          || colognePhonetic(p.surname || '') === fPhonetic
          || colognePhonetic(p.birth_name || '') === fPhonetic;
    })
    .sort((a, b) => {
      const ay = year(a.p.birth_date) || '9999';
      const by = year(b.p.birth_date) || '9999';
      return ay.localeCompare(by);
    });
  ul.replaceChildren(...items.map(({ p }) => {
    const li = h('li', { 'data-id': p.id, role: 'option', tabindex: '0' },
      h('div', { class: 'avatar' }, initialsOf(p)),
      h('div', {},
        h('div', { class: 'name' }, primaryNameOf(p)),
        h('div', { class: 'meta' }, [
          hasAltName(p) ? fullNameOf(p) : null,
          fmtLifeShort(p),
          fmtPlace(p),
        ].filter(Boolean).join(' · ')),
      ),
      h('span', { class: 'gen-tag' }, year(p.birth_date) || '—'),
    );
    if (state.selected === p.id) li.classList.add('active');
    li.onclick = () => select(p.id);
    li.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(p.id); } };
    return li;
  }));

  document.getElementById('list-meta').textContent =
    `${items.length} ${items.length === 1 ? 'Person' : 'Personen'}` +
    (items.length !== state.persons.length ? ` von ${state.persons.length}` : '');
}

function select(id) {
  state.selected = id;
  render();
  if (window.matchMedia('(max-width: 820px)').matches) {
    // Make sure the two drawers don't overlap: close any open drawer first.
    document.querySelector('.pane-list')?.classList.remove('open');
    openDrawer('detail');
  }
}

/* --- Tree layout: timeline-based ------------------------------------ */
// Node dimensions for the dynasty-chart layout: round avatar + name/dates underneath.
const NODE_W = 128;    // card width (avatar centered)
const AVATAR_R = 36;   // circular portrait radius
const NODE_H = 150;    // avatar + name + dates (base; wrapped names may extend further)
const SIBLING_GAP = 32;
const COUPLE_GAP = 56;  // ❤-filled gap between spouses
const FAMILY_GAP = 56;  // between adjacent sibling groups
const ROW_H = 260;      // vertical gap between generations (room for 2–3 wrapped name lines)
const NAME_WRAP_W = NODE_W + 24;   // max width per node name block
const NAME_LINE_H = 15;             // px per wrapped name line (font-size 14 + leading)

// Text-metrics cache for SVG wrap.
// Font MUST match CSS .node-name (Fraunces 14/500) — Canvas misst sonst zu schmal.
const NODE_NAME_FONT = '500 14px Fraunces, "Iowan Old Style", "Hoefler Text", Georgia, serif';
const _measureCanvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(400, 50)
  : (typeof document !== 'undefined' ? document.createElement('canvas') : null);
const _measureCtx = _measureCanvas?.getContext ? _measureCanvas.getContext('2d') : null;
function measureText(str, font = NODE_NAME_FONT) {
  if (!_measureCtx) return (str || '').length * 8;
  _measureCtx.font = font;
  return _measureCtx.measureText(str || '').width;
}

// Simple word-wrap using the text-metrics cache.
// Falls back to hard character-split for a single word longer than maxWidth.
function wrapText(str, maxWidth, font = NODE_NAME_FONT) {
  if (!str) return [''];
  const words = String(str).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (measureText(test, font) <= maxWidth) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      if (measureText(w, font) > maxWidth) {
        let piece = '';
        for (const ch of w) {
          if (measureText(piece + ch, font) > maxWidth) {
            if (piece) lines.push(piece);
            piece = ch;
          } else {
            piece += ch;
          }
        }
        cur = piece;
      } else {
        cur = w;
      }
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

// Returns the RENDERED width of a person's wrapped name block.
// Floor: NODE_W (circle visual). Ceiling: NAME_WRAP_W (wrap cap).
function labelWidthOf(person) {
  const name = primaryNameOf(person);
  const lines = wrapText(name, NAME_WRAP_W);
  let w = 0;
  for (const l of lines) {
    const lw = measureText(l);
    if (lw > w) w = lw;
  }
  // Add a small horizontal safety pad (+8) for sub-pixel kerning / webfont jitter.
  return Math.max(NODE_W, Math.min(NAME_WRAP_W, Math.ceil(w) + 8));
}

// Layout invariants (must hold after every computeLayout() run):
//
//   1. Non-Overlap. No two node bboxes (circle + name/date label block)
//      intersect. Enforced by (a) reserving each child's FULL subtree width
//      — not just its own slot width — when allocating sibling slots in a
//      row, and (b) the collision guard at the end which surfaces regressions
//      via console + UI badge.
//
//   2. Child-Centered. Each child slot's anchor cx lies inside the sibling
//      group centered on the parent-couple's midpoint. A per-slot `shift`
//      moves the whole kids row so the group center meets the parents'
//      target cx.
//
//   3. Monotone Y. gen(node_N).y < gen(node_N+1).y (we use a fixed ROW_H).
//
//   4. Family Clustering. Siblings sit next to each other, separated only
//      by SIBLING_GAP. Different root families get FAMILY_GAP between them.
//
//   5. Upstream couples (parent-couple inserted directly above a single
//      child via marital-anchor rule) must fit at child.cx without colliding
//      with existing gen N-1 nodes. If they don't, we try a modest lateral
//      shift (≤ COUPLE_W_EFF) and otherwise fall back to a dashed
//      cross-tree arc. The spouse line between the two parents stays SOLID
//      in that fallback (their relationship is explicit).
//
// A regression test in `scripts/test_layout_overlaps.js` loads the live tree
// and asserts invariant 1 holds for the real data.
// Order search (Max 27.12.2026: solid lines never cross).
//
// computeLayoutCore() places the tree for one ORDER: the sequence of the root
// families, of the siblings below one couple, the side a spouse stands on and
// which partner of a couple anchors the slot. Its defaults (birth order,
// current partner on the right) are kept wherever they give no crossing.
// When the default order makes parent lines cross, computeLayout() tries
// single changes of exactly the families involved and keeps the one that
// removes most crossings, until none is left or LAYOUT_SEARCH_BUDGET layouts
// were tried. Fixed sequence of candidates, no randomness: the same data give
// the same tree. The result is remembered per data state (in memory and in
// localStorage), so a redraw or a drag never searches again.
const LAYOUT_SEARCH_BUDGET = 400;
const LAYOUT_ORDER_KEY = 'sb-layout-order-v1';
// Raise with every change to the placement or the order search: the signature
// changes with it, so no browser keeps an order or manual positions that were
// made for the former placement.
const LAYOUT_VERSION = 3;
const layoutSearch = { sig: null, tw: null, evals: 0, searches: 0 };

function layoutSearchStats() {
  return { evals: layoutSearch.evals, searches: layoutSearch.searches, budget: LAYOUT_SEARCH_BUDGET };
}

// Everything the order and the node widths depend on.
function layoutSignature() {
  const ps = state.persons.map(p => [p.id, p.given_name, p.surname, p.birth_name, p.nicknames, p.birth_date, p.death_date].join('~'));
  const es = state.edges.map(e => [e.type, e.from_id, e.to_id, e.status, e.since].join('~'));
  const text = ps.join('|') + '#' + es.join('|');
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `v${LAYOUT_VERSION}.${state.persons.length}.${state.edges.length}.${text.length}.${h}`;
}

function computeLayout() {
  if (!state.persons.length) return null;
  const sig = layoutSignature();
  if (layoutSearch.sig !== sig) {
    let tw = null;
    try {
      const saved = JSON.parse(localStorage.getItem(LAYOUT_ORDER_KEY) || 'null');
      if (saved && saved.sig === sig) tw = saved.tw;
    } catch (e) {}
    if (!tw) {
      tw = searchLayoutOrder();
      try { localStorage.setItem(LAYOUT_ORDER_KEY, JSON.stringify({ sig, tw })); } catch (e) {}
    }
    layoutSearch.sig = sig;
    layoutSearch.tw = tw;
  }
  return computeLayoutCore(layoutSearch.tw);
}

// Crossings of the parent lines of one layout: horizontal bar against the
// vertical trunk or child drop of another family. A crossing with a dashed
// (hypothetical) drop is counted separately.
function barCrossings(jobs) {
  const hs = [], vs = [];
  jobs.forEach((j, i) => {
    const y = j.barY;
    if (j.kind === 'upstream') {
      const kx = Math.round(j.kidsNodes[0].cx);
      vs.push({ i, x: j.px, y1: j.dropStartY, y2: y, dashed: false });
      hs.push({ i, y, x1: Math.min(j.px, kx), x2: Math.max(j.px, kx) });
      vs.push({ i, x: kx, y1: y, y2: j.kidsNodes[0].y - 2, dashed: false });
      return;
    }
    if (y > j.dropStartY) vs.push({ i, x: j.px, y1: j.dropStartY, y2: y, dashed: false });
    if (j.x2 > j.x1) hs.push({ i, y, x1: j.x1, x2: j.x2 });
    for (const kid of j.kidsNodes) vs.push({ i, x: Math.round(kid.cx), y1: y, y2: kid.y - 2, dashed: j.dashedKids.has(kid.id) });
  });
  let solid = 0, dashed = 0;
  const pairs = [];
  for (const h of hs) {
    for (const v of vs) {
      if (h.i === v.i) continue;
      if (v.x > h.x1 && v.x < h.x2 && h.y > v.y1 && h.y < v.y2) {
        if (v.dashed) dashed++; else solid++;
        pairs.push([h.i, v.i]);
      }
    }
  }
  return { solid, dashed, pairs };
}

function searchLayoutOrder() {
  const memo = {};
  const score = (tw) => {
    const L = computeLayoutCore(tw, true, memo);
    if (!L) return null;
    const jobs = familyBarJobs(L).jobs;
    const c = barCrossings(jobs);
    return { tw, L, jobs, pairs: c.pairs, key: [L.overlaps.length, c.solid, c.dashed], width: L.totalW };
  };
  const less = (a, b) => {  // a strictly better than b
    for (let i = 0; i < 3; i++) if (a.key[i] !== b.key[i]) return a.key[i] < b.key[i];
    return false;
  };
  const sameKey = (a, b) => a.key.join() === b.key.join();
  let cur = score({});
  // The search runs for crossings of solid lines only. A crossing with a
  // dashed (hypothetical) drop decides between orders that are equal otherwise.
  const open = (r) => r.key[0] + r.key[1] > 0;
  if (!cur || !open(cur)) return {};
  layoutSearch.searches++;
  const budgetAll = layoutSearch.evals + LAYOUT_SEARCH_BUDGET;
  const budgetEnd = budgetAll - 40;  // the rest is for the way back to the defaults
  const moved = (list, id, to) => {
    const out = list.filter(x => x !== id);
    out.splice(to, 0, id);
    return out;
  };
  const apply = (base, m) => {
    const L = base.L, tw = base.tw;
    const n = {
      roots: [...(tw.roots || L.rootAnchors)], kids: { ...(tw.kids || {}) },
      satFlip: { ...(tw.satFlip || {}) }, anchorSwap: { ...(tw.anchorSwap || {}) },
    };
    if (m.t === 'flip') { if (n.satFlip[m.id]) delete n.satFlip[m.id]; else n.satFlip[m.id] = true; }
    else if (m.t === 'swap') { if (n.anchorSwap[m.key]) delete n.anchorSwap[m.key]; else n.anchorSwap[m.key] = true; }
    else if (m.t === 'root') n.roots = moved(n.roots, m.id, m.to);
    else if (m.t === 'kid') n.kids[m.a] = moved([...L.childSlotsOfAnchor.get(m.a)], m.id, m.to);
    return n;
  };
  // Single changes around the families whose lines cross.
  const candidates = (base) => {
    const L = base.L;
    const parentSlotOf = new Map();
    for (const [a, ks] of L.childSlotsOfAnchor) for (const k of ks) if (!parentSlotOf.has(k)) parentSlotOf.set(k, a);
    const slotOf = (id) => (L.slotByAnchor.has(id) ? id : L.satelliteOf.get(id));
    const direct = new Set(), chain = new Set();
    for (const pair of base.pairs) {
      for (const i of pair) {
        for (const id of base.jobs[i].persons) {
          let s = slotOf(id);
          if (s) direct.add(s);
          for (let guard = 0; s && !chain.has(s) && guard < 50; guard++) { chain.add(s); s = parentSlotOf.get(s); }
        }
      }
    }
    const out = [], far = [], seen = new Set();
    const add = (m, list = out) => { const k = JSON.stringify(m); if (!seen.has(k)) { seen.add(k); list.push(m); } };
    const rootsInvolved = L.rootAnchors.filter(r => chain.has(r));
    for (const s of chain) {
      const slot = L.slotByAnchor.get(s);
      if (!slot) continue;
      for (const sat of slot.satellites) add({ t: 'flip', id: sat });
      if (direct.has(s)) {
        for (const sat of slot.satellites) {
          if ((L.parentOf.get(sat) || []).length) add({ t: 'swap', key: s < sat ? `${s}|${sat}` : `${sat}|${s}` });
        }
      }
      const pa = parentSlotOf.get(s);
      if (pa) {
        const list = L.childSlotsOfAnchor.get(pa);
        for (let j = 0; j < list.length; j++) if (list[j] !== s) add({ t: 'kid', a: pa, id: s, to: j });
      } else {
        // A root family moves next to another family of the crossing first;
        // every other place in the row only when nothing near helps.
        const roots = L.rootAnchors, at = roots.indexOf(s);
        const near = new Set();
        for (const r of rootsInvolved) {
          if (r === s) continue;
          const j = roots.indexOf(r);
          near.add(j < at ? j : j - 1);
          near.add(j < at ? j + 1 : j);
        }
        for (let j = 0; j < roots.length; j++) if (j !== at) add({ t: 'root', id: s, to: j }, near.has(j) ? out : far);
      }
    }
    return { near: out, far };
  };
  // Step 1, rounds: try every single change around the crossing families
  // (near ones first), keep the one that removes most crossings.
  const better = (a, b) => less(a, b) || (sameKey(a, b) && a.width < b.width);
  const start = cur;
  for (let round = 0; round < 40 && open(cur) && layoutSearch.evals < budgetEnd; round++) {
    const tried = [];
    const cands = candidates(cur);
    for (const tier of [cands.near, cands.far]) {
      for (const m of tier) {
        if (layoutSearch.evals >= budgetEnd) break;
        layoutSearch.evals++;
        const r = score(apply(cur, m));
        if (r) tried.push(r);
      }
      if (tried.some(r => less(r, cur))) break;
    }
    tried.sort((a, b) => (better(a, b) ? -1 : better(b, a) ? 1 : 0));
    if (!tried.length || !less(tried[0], cur)) break;
    cur = tried[0];
  }
  // Step 2, walk: when no single change helps any more, change one thing at
  // a time and keep it if the count does not rise (most orders that differ
  // in one place are equally good; a second change then removes the
  // crossing). The picks come from a fixed-seed generator: same data, same
  // walk, same tree.
  let seed = 1;
  const pick = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * n); };
  let best = cur;
  while (open(best) && layoutSearch.evals < budgetEnd) {
    const c = candidates(cur);
    const list = c.far.length && (!c.near.length || pick(5) === 0) ? c.far : c.near;
    if (!list.length) break;
    layoutSearch.evals++;
    const r = score(apply(cur, list[pick(list.length)]));
    if (!r || less(cur, r)) continue;
    cur = r;
    if (less(cur, best)) best = cur;
  }
  cur = best;
  // Back to the defaults wherever that costs nothing: undo every single
  // change the walk made if the lines stay as free of crossings without it.
  const undo = (tw) => {
    const out = [];
    for (const id of Object.keys(tw.satFlip || {})) out.push(() => { const n = { ...tw, satFlip: { ...tw.satFlip } }; delete n.satFlip[id]; return n; });
    for (const k of Object.keys(tw.anchorSwap || {})) out.push(() => { const n = { ...tw, anchorSwap: { ...tw.anchorSwap } }; delete n.anchorSwap[k]; return n; });
    for (const a of Object.keys(tw.kids || {})) out.push(() => { const n = { ...tw, kids: { ...tw.kids } }; delete n.kids[a]; return n; });
    return out;
  };
  if (less(cur, start)) {
    for (let again = true; again;) {
      again = false;
      for (const make of undo(cur.tw)) {
        if (layoutSearch.evals >= budgetAll) break;
        layoutSearch.evals++;
        const r = score(make());
        if (r && !less(cur, r)) { cur = r; again = true; break; }
      }
    }
  } else {
    cur = start;
  }
  const t = cur.tw;
  return { roots: t.roots, kids: t.kids, satFlip: t.satFlip, anchorSwap: t.anchorSwap };
}

// tw: order chosen by the search ({} = defaults). plain: without the stored
// drags. memo: results that do not depend on the order (generations, label
// widths), shared between the layouts of one search.
function computeLayoutCore(tw = {}, plain = false, memo = {}) {
  if (!state.persons.length) return null;

  // Build directed relationship maps.
  const parentOf = new Map();   // child -> [parentId]
  const childOf = new Map();    // parent -> [childId]
  const spouseOf = new Map();   // id -> Set(spouseId)
  const spouseEdges = new Map(); // "a|b"(sorted) -> edge object
  for (const p of state.persons) {
    parentOf.set(p.id, []);
    childOf.set(p.id, []);
    spouseOf.set(p.id, new Set());
  }
  for (const e of state.edges) {
    // An edge to a person who is not in the tree (deleted) is no relation:
    // a phantom third parent kept a couple from standing above its child.
    if (!parentOf.has(e.from_id) || !parentOf.has(e.to_id)) continue;
    if (e.type === 'parent') {
      parentOf.get(e.to_id)?.push(e.from_id);
      childOf.get(e.from_id)?.push(e.to_id);
    } else if (e.type === 'spouse') {
      spouseOf.get(e.from_id)?.add(e.to_id);
      spouseOf.get(e.to_id)?.add(e.from_id);
      const k = e.from_id < e.to_id ? `${e.from_id}|${e.to_id}` : `${e.to_id}|${e.from_id}`;
      spouseEdges.set(k, e);
    }
  }

  // Implied spouse edges — two persons share ≥1 child but have no explicit
  // spouse-edge in the DB. Add a virtual edge with status='implied' so they
  // become eligible for the mutual-primary couple rule and render as a
  // (dashed) couple. UI treats them as a soft suggestion.
  const impliedSpouseEdges = new Set();  // "a|b" keys of implied edges
  for (const p of state.persons) {
    const kids = childOf.get(p.id) || [];
    for (const k of kids) {
      const otherParents = (parentOf.get(k) || []).filter(x => x !== p.id);
      for (const o of otherParents) {
        if (p.id === o) continue;
        if (spouseOf.get(p.id)?.has(o)) continue;  // already has explicit spouse edge
        const key = p.id < o ? `${p.id}|${o}` : `${o}|${p.id}`;
        if (spouseEdges.has(key)) continue;
        if (impliedSpouseEdges.has(key)) continue;
        impliedSpouseEdges.add(key);
        spouseOf.get(p.id)?.add(o);
        spouseOf.get(o)?.add(p.id);
        spouseEdges.set(key, {
          type: 'spouse',
          from_id: p.id,
          to_id: o,
          status: 'implied',
          since: null, until: null,
          _implied: true,
        });
      }
    }
  }

  const personById = new Map(state.persons.map(p => [p.id, p]));

  // --- generation assignment (depth from oldest ancestor) --------------
  const gen = memo.gen || new Map();
  const genKnown = !!memo.gen;
  memo.gen = gen;
  for (const p of state.persons) {
    if (!genKnown && !parentOf.get(p.id).length) gen.set(p.id, 0);
  }
  let changed = !genKnown, safety = 0;
  function bump(id, g) {
    const cur = gen.get(id);
    if (cur == null || g > cur) { gen.set(id, g); changed = true; }
  }
  while (changed && safety++ < 100) {
    changed = false;
    // Parent-prop: push children DOWN by at-least-one-below max(parents).
    for (const p of state.persons) {
      const pars = parentOf.get(p.id);
      if (!pars.length) continue;
      const parGens = pars.filter(pid => gen.has(pid)).map(pid => gen.get(pid));
      if (!parGens.length) continue;
      bump(p.id, Math.max(...parGens) + 1);
    }
    // Align spouses to max of their current gens (upward only).
    for (const [a, bs] of spouseOf) {
      for (const b of bs) {
        const ga = gen.get(a), gb = gen.get(b);
        if (ga == null && gb == null) continue;
        const target = Math.max(ga ?? -Infinity, gb ?? -Infinity);
        if (target !== -Infinity) {
          bump(a, target);
          bump(b, target);
        }
      }
    }
    // Pull PARENTS up when a child's gen has grown (via spouse-alignment)
    // so that parent.gen stays at child.gen - 1. Without this, a child
    // whose spouse is deeper in another line gets pushed down two rows
    // from its parents → parent-edges render as cross-tree remote arcs
    // instead of inline T-drops. All family lines rendered equally.
    for (const p of state.persons) {
      const cg = gen.get(p.id);
      if (cg == null) continue;
      const pars = parentOf.get(p.id);
      if (!pars.length) continue;
      for (const pid of pars) bump(pid, cg - 1);
    }
  }
  for (const p of state.persons) if (!gen.has(p.id)) gen.set(p.id, 0);

  const labelW = memo.labelW || new Map();
  if (!memo.labelW) for (const p of state.persons) labelW.set(p.id, labelWidthOf(p));
  memo.labelW = labelW;
  const widthOf = (id) => labelW.get(id) || NODE_W;

  // --- SLOTS ----------------------------------------------------------
  // A SLOT is one position in a generation row. It consists of an anchor
  // person (child of parents, or root) and 0..N satellites (current/ex
  // spouses who are rendered next to the anchor).
  //
  // Rules:
  //  - Every person has at most ONE slot:
  //    * Anchor of their own slot if (has parents) OR (no parents but no
  //      spouse-anchor claims them).
  //    * Satellite in the slot of their spouse if (no parents) AND they are
  //      married/partnered to someone who gets their own slot.
  //  - A person with parents is ALWAYS their own anchor (never a satellite).
  //    Cross-tree spouse edges (two anchors married to each other) are drawn
  //    as a dashed arc.

  const MARRIAGE_GAP = 56;   // anchor <-> satellite gap (same as COUPLE_GAP)
  const SATELLITE_GAP = 44;  // satellite <-> satellite gap

  function childrenShared(a, b) {
    const ca = new Set(childOf.get(a) || []);
    const cb = childOf.get(b) || [];
    let n = 0;
    for (const c of cb) if (ca.has(c)) n++;
    return n;
  }
  function sharedChildrenList(a, b) {
    const ca = new Set(childOf.get(a) || []);
    return (childOf.get(b) || []).filter(c => ca.has(c));
  }

  // --- MARITAL ANCHOR vs BIRTH ANCHOR ---------------------------------
  // Rule: when two persons are married/partnered AND share ≥1 child, that
  // marital couple takes precedence over either spouse's birth family. One
  // of the pair is drawn as the slot anchor; the other as its primary
  // satellite — even if the primary satellite has their own parents in the
  // DB. The satellite's birth parents become a dashed birth-arc.

  // Primary partner (per person) = spouse with earliest shared-child birth-year.
  const earliestKidYearFor = (kids) => {
    let min = Infinity;
    for (const k of kids) {
      const y = parseInt(year(personById.get(k)?.birth_date) || '', 10);
      if (!isNaN(y) && y < min) min = y;
    }
    return min;
  };
  const primaryPartnerOf = new Map();
  for (const p of state.persons) {
    const list = [];
    for (const q of (spouseOf.get(p.id) || [])) {
      const kids = sharedChildrenList(p.id, q);
      if (kids.length) list.push({ q, min: earliestKidYearFor(kids) });
    }
    if (list.length) {
      list.sort((a, b) => a.min - b.min);
      primaryPartnerOf.set(p.id, list[0].q);
    }
  }

  // Mutual primary couples (both prefer each other).
  // Fair Anchor-Pick: KEIN Gender-Bias. Priorität: wer eigene Birth-Parents in
  // DB hat (= Anker-Verankerung in dessen Linie), sonst älterer Partner, sonst
  // lexikographische ID. Alle Sippen werden gleichberechtigt behandelt.
  // True when the person's parents are a couple without own parents and
  // without other children (same conditions as an upstream couple below).
  const bringsOnlyParents = (id) => {
    const pars = parentOf.get(id) || [];
    if (pars.length !== 2) return false;
    const [x, y] = pars;
    if ((parentOf.get(x) || []).length || (parentOf.get(y) || []).length) return false;
    if (!spouseEdges.has(x < y ? `${x}|${y}` : `${y}|${x}`)) return false;
    return !(childOf.get(x) || []).some(c => c !== id) && !(childOf.get(y) || []).some(c => c !== id);
  };
  const pickCoupleAnchor = (a, b) => {
    const first = pickCoupleAnchor0(a, b);
    return tw.anchorSwap && tw.anchorSwap[a < b ? `${a}|${b}` : `${b}|${a}`] ? (first === a ? b : a) : first;
  };
  const pickCoupleAnchor0 = (a, b) => {
    const pa = personById.get(a), pb = personById.get(b);
    const parentsA = (parentOf.get(a) || []).length;
    const parentsB = (parentOf.get(b) || []).length;
    if (parentsA > 0 && parentsB === 0) return a;
    if (parentsB > 0 && parentsA === 0) return b;
    // One partner brings only their parents (an upstream couple, placed freely
    // above their child), the other has a birth family with its own row: the
    // latter anchors the slot and stays among their siblings.
    const onlyA = bringsOnlyParents(a), onlyB = bringsOnlyParents(b);
    if (onlyA !== onlyB) return onlyA ? b : a;
    const yA = year(pa?.birth_date), yB = year(pb?.birth_date);
    if (yA && yB && yA !== yB) return yA.localeCompare(yB) < 0 ? a : b;
    return a < b ? a : b;
  };
  const forcedSatelliteOf = new Map();  // satId -> anchorId  (overrides birth-anchor rule)
  const seenCouple = new Set();
  for (const [p, other] of primaryPartnerOf) {
    if (primaryPartnerOf.get(other) !== p) continue;
    const key = p < other ? `${p}|${other}` : `${other}|${p}`;
    if (seenCouple.has(key)) continue;
    seenCouple.add(key);
    const anchor = pickCoupleAnchor(p, other);
    const sat = anchor === p ? other : p;
    forcedSatelliteOf.set(sat, anchor);
  }

  // isAnchor: persons who get their own slot.
  // A person with parents is their own anchor UNLESS a mutual primary couple
  // has designated them the satellite side (then they ride in the anchor's slot
  // and their birth parents become a dashed birth-arc).
  const isAnchor = new Set();
  for (const p of state.persons) {
    if (forcedSatelliteOf.has(p.id)) continue;
    if ((parentOf.get(p.id) || []).length > 0) isAnchor.add(p.id);
  }

  // satelliteOf: persons who sit next to an anchor in that anchor's slot.
  const satelliteOf = new Map();   // satelliteId -> anchorId
  // (a) forced sats from mutual primary couples.
  for (const [sat, anchor] of forcedSatelliteOf) {
    satelliteOf.set(sat, anchor);
  }
  // (b) parent-less persons married to an anchor become its satellite.
  for (const p of state.persons) {
    if (isAnchor.has(p.id)) continue;
    if (satelliteOf.has(p.id)) continue;
    const partners = [...(spouseOf.get(p.id) || [])];
    const anchorPartners = partners.filter(x => isAnchor.has(x));
    if (anchorPartners.length) {
      anchorPartners.sort((a, b) => {
        const ca = childrenShared(a, p.id);
        const cb = childrenShared(b, p.id);
        if (ca !== cb) return cb - ca;
        return a.localeCompare(b);
      });
      satelliteOf.set(p.id, anchorPartners[0]);
    }
  }

  // Persons without parents who were NOT taken as satellites are their own anchors.
  for (const p of state.persons) {
    if (isAnchor.has(p.id)) continue;
    if (satelliteOf.has(p.id)) continue;
    isAnchor.add(p.id);
  }

  // --- UPSTREAM COUPLES ------------------------------------------------
  // Detect self-contained parent-couples that should sit DIRECTLY ABOVE their
  // only child instead of being drawn as separate root anchors with
  // cross-tree dashed arcs. Conditions for a couple (A, B) of a child C:
  //   - Both A and B have no own parents in the DB
  //   - A and B have a spouse-edge between them
  //   - A and B share C AND have no other children
  //   - C exists in the layout (is anchor or satellite)
  // These couples are removed from the normal anchor placement; after all
  // normal slots are laid out, they are positioned directly above C with
  // solid spouse ❤ and solid T-drop to C.
  const upstreamCouples = new Map();   // childId -> {anchorId, satId, edgeKey}
  const upstreamParentIds = new Set(); // ids of persons that are parents in an upstream couple
  for (const p of state.persons) {
    if (upstreamParentIds.has(p.id)) continue;
    const kids = childOf.get(p.id) || [];
    if (kids.length !== 1) continue;
    const childId = kids[0];
    const childPars = parentOf.get(childId) || [];
    if (childPars.length !== 2) continue;
    const [a, b] = childPars;
    if (a !== p.id && b !== p.id) continue;
    const other = a === p.id ? b : a;
    if (upstreamParentIds.has(other)) continue;
    // Both parents must have no own parents.
    if ((parentOf.get(a) || []).length > 0) continue;
    if ((parentOf.get(b) || []).length > 0) continue;
    // Both must share spouse-edge.
    const spKey = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (!spouseEdges.has(spKey)) continue;
    // Both must have only this child.
    if ((childOf.get(a) || []).some(c => c !== childId)) continue;
    if ((childOf.get(b) || []).some(c => c !== childId)) continue;
    // Pick anchor by same rule as mutual-primary couples.
    const anchorId = pickCoupleAnchor(a, b);
    const satId = anchorId === a ? b : a;
    upstreamCouples.set(childId, { anchorId, satId, edgeKey: spKey });
    upstreamParentIds.add(a);
    upstreamParentIds.add(b);
    // Remove from normal anchor set so they don't take root space.
    isAnchor.delete(a);
    isAnchor.delete(b);
    satelliteOf.delete(a);
    satelliteOf.delete(b);
  }

  // Build slots keyed by anchor.
  //
  // Satellite order: current/active relationships CLOSEST to anchor, ended
  // ones (divorced, widowed) further out. Within the same group, newer
  // relationships sit closer to the anchor than older ones.
  //
  // One exception: when a mutual-primary couple exists AND is still active
  // (status != divorced/widowed), that primary partner stays closest. If the
  // primary is divorced/widowed, status weight wins — a current partner
  // takes the inner slot.
  function statusWeight(status) {
    // Lower = closer to anchor (= more active). 'implied' = inferred-from-shared-child,
    // treated as current/active so the pair sits side-by-side on the right.
    switch (status) {
      case 'married':
      case 'partner':
      case 'engaged':
      case 'implied':
      case null:
      case undefined:
      case '':
        return 0;
      case 'widowed':  return 1;
      case 'divorced': return 2;
      default:         return 1;
    }
  }
  // Satellite ordering + bidirectional placement.
  //
  // Each sat sits on one of two sides:
  //  - right side: current / active relationships (status weight 0: married,
  //    partner, engaged, no status) — "current partner closest" first
  //  - left side: ended relationships (divorced, widowed) — "most-recent ex
  //    closest" first
  //
  // Within each side, order strictly by `edge.since` DESC — newest closest to
  // anchor, oldest furthest out. This keeps the Max–Vanessa–Max–Julia pattern
  // visually clean because current partner and bio co-parent (if divorced)
  // sit on opposite sides of the anchor, so the drop line to the shared
  // child has an unobstructed vertical path.
  const slotByAnchor = new Map();
  for (const a of isAnchor) {
    const allSats = [];
    for (const [sid, aid] of satelliteOf) if (aid === a) allSats.push(sid);
    const rightSats = [];
    const leftSats = [];
    for (const sid of allSats) {
      const key = a < sid ? `${a}|${sid}` : `${sid}|${a}`;
      const edge = spouseEdges.get(key);
      const w = statusWeight(edge?.status);
      // Status decides the side; the search may turn single spouses (tw.satFlip).
      if ((w === 0) !== !!(tw.satFlip && tw.satFlip[sid])) rightSats.push(sid);
      else leftSats.push(sid);
    }
    const sorter = (x, y) => {
      const kx = a < x ? `${a}|${x}` : `${x}|${a}`;
      const ky = a < y ? `${a}|${y}` : `${y}|${a}`;
      const ex = spouseEdges.get(kx);
      const ey = spouseEdges.get(ky);
      // Newer `since` first (inner).
      const sx = ex?.since || '';
      const sy = ey?.since || '';
      if (sx !== sy) return sy.localeCompare(sx);
      const bx = year(personById.get(x)?.birth_date) || '9999';
      const by = year(personById.get(y)?.birth_date) || '9999';
      return bx.localeCompare(by);
    };
    rightSats.sort(sorter);  // index 0 = innermost on right
    leftSats.sort(sorter);   // index 0 = innermost on left
    const totalSats = rightSats.length + leftSats.length;
    const aW = widthOf(a);
    let width = aW;
    for (const sid of allSats) width += widthOf(sid) + MARRIAGE_GAP;
    // Offset of anchor center from slot left edge (so sibling placement can
    // position the child-anchor cx correctly even with left-sats present).
    const anchorOffset = leftSats.reduce((s, sid) => s + widthOf(sid) + MARRIAGE_GAP, 0) + aW / 2;
    slotByAnchor.set(a, {
      anchorId: a,
      satellites: [...leftSats, ...rightSats],  // kept for legacy iteration
      leftSats, rightSats, anchorOffset, width,
    });
  }

  // --- children-of-slot ---
  // For each slot, which other slots are its children?
  // A slot S is a child of slot P iff S.anchor's parents include P.anchor
  // AND the OTHER parent is P.anchor OR a satellite of P.anchor OR not in
  // any slot (orphan parent).
  // Simplification: a child slot C with parents [pA, pB] belongs under:
  //   - the slot of pA if pA is an anchor
  //   - else the slot of pB if pB is an anchor
  //   - If pA and pB are both satellites of DIFFERENT anchors, parent slot
  //     is one of them (whichever's anchor is also parent of C — but anchor
  //     may not be a parent... edge case; take pA's owning anchor's slot).
  const childSlotsOfAnchor = new Map();  // anchorId -> [childAnchorId]
  for (const a of isAnchor) childSlotsOfAnchor.set(a, []);
  for (const c of isAnchor) {
    const pars = parentOf.get(c) || [];
    if (!pars.length) continue;
    // Prefer a parent that IS an anchor:
    let parentAnchor = pars.find(x => isAnchor.has(x));
    if (!parentAnchor) {
      // Both parents are satellites: resolve to the anchor they belong to.
      for (const par of pars) {
        if (satelliteOf.has(par)) { parentAnchor = satelliteOf.get(par); break; }
      }
    }
    if (!parentAnchor) continue;
    childSlotsOfAnchor.get(parentAnchor).push(c);
  }

  // Children who stand in their spouse's slot elsewhere in the tree: their
  // parents' slot still sends a solid bar to them (familyBarJobs). Same
  // resolution of the parent slot as there.
  const awayKidsOfAnchor = new Map();  // anchorId -> [childId]
  for (const kid of satelliteOf.keys()) {
    const pars = parentOf.get(kid) || [];
    let parentAnchor = pars.find(x => isAnchor.has(x));
    if (!parentAnchor) {
      for (const par of pars) {
        if (satelliteOf.has(par)) { parentAnchor = satelliteOf.get(par); break; }
      }
    }
    if (!parentAnchor || parentAnchor === satelliteOf.get(kid)) continue;
    if (!awayKidsOfAnchor.has(parentAnchor)) awayKidsOfAnchor.set(parentAnchor, []);
    awayKidsOfAnchor.get(parentAnchor).push(kid);
  }

  // Order sibling slots by birth-year of their anchor.
  for (const [a, kids] of childSlotsOfAnchor) {
    kids.sort((x, y) => {
      const bx = year(personById.get(x)?.birth_date) || '9999';
      const by = year(personById.get(y)?.birth_date) || '9999';
      return bx.localeCompare(by);
    });
  }

  // --- recursive subtree width ----------------------------------------
  // Width of a slot's subtree = max(slot own width, total child slots width)
  const subtreeWidth = new Map();
  function computeSubtreeWidth(a, visited = new Set()) {
    if (visited.has(a)) return slotByAnchor.get(a).width;
    visited.add(a);
    const slot = slotByAnchor.get(a);
    const kids = childSlotsOfAnchor.get(a) || [];
    if (!kids.length) {
      subtreeWidth.set(a, slot.width);
      return slot.width;
    }
    let kidsW = 0;
    for (let i = 0; i < kids.length; i++) {
      kidsW += computeSubtreeWidth(kids[i], visited);
      if (i < kids.length - 1) kidsW += FAMILY_GAP;
    }
    const w = Math.max(slot.width, kidsW);
    subtreeWidth.set(a, w);
    return w;
  }

  // Root anchors = anchors whose parent isn't itself an anchor (no proper parent slot).
  const rootAnchors = [];
  for (const a of isAnchor) {
    const pars = parentOf.get(a) || [];
    const anchorParent = pars.find(x => isAnchor.has(x));
    if (!anchorParent) rootAnchors.push(a);
  }
  // Order roots by birth-year.
  rootAnchors.sort((x, y) => {
    const bx = year(personById.get(x)?.birth_date) || '9999';
    const by = year(personById.get(y)?.birth_date) || '9999';
    return bx.localeCompare(by);
  });

  for (const r of rootAnchors) computeSubtreeWidth(r);
  // Orphan anchors not reached by root walk:
  for (const a of isAnchor) if (!subtreeWidth.has(a)) computeSubtreeWidth(a);

  // --- Barycentric root reordering -----------------------------------
  // Grundregel: minimize edge length per level. Cross-tree arcs (parent or
  // spouse edges connecting different root subtrees) stretch across the
  // canvas when roots sit in arbitrary birth-year order. Reorder roots so
  // linked roots end up adjacent — same iterative barycenter pass that
  // Sugiyama layouts use for layer crossing reduction.
  function collectSubtreeIds(root) {
    const out = new Set();
    const stack = [root];
    while (stack.length) {
      const a = stack.pop();
      if (out.has(a)) continue;
      out.add(a);
      const slot = slotByAnchor.get(a);
      if (slot) {
        for (const s of (slot.leftSats || [])) out.add(s);
        for (const s of (slot.rightSats || [])) out.add(s);
      }
      const kids = childSlotsOfAnchor.get(a) || [];
      for (const k of kids) stack.push(k);
    }
    return out;
  }
  if (tw.roots) {
    // Order chosen by the search (searchLayoutOrder); unknown roots keep their place at the end.
    const at = new Map(tw.roots.map((r, i) => [r, i]));
    const before = new Map(rootAnchors.map((r, i) => [r, i]));
    rootAnchors.sort((x, y) => (at.has(x) ? at.get(x) : 1e6 + before.get(x)) - (at.has(y) ? at.get(y) : 1e6 + before.get(y)));
  } else if (rootAnchors.length > 1) {
    const rootOfNode = new Map();
    for (const r of rootAnchors) {
      for (const n of collectSubtreeIds(r)) rootOfNode.set(n, r);
    }
    // Build weighted root-link graph: each cross-tree edge adds a link.
    const rootLinks = new Map();
    for (const r of rootAnchors) rootLinks.set(r, new Map());
    const addLink = (r1, r2) => {
      if (!r1 || !r2 || r1 === r2) return;
      rootLinks.get(r1).set(r2, (rootLinks.get(r1).get(r2) || 0) + 1);
      rootLinks.get(r2).set(r1, (rootLinks.get(r2).get(r1) || 0) + 1);
    };
    for (const e of state.edges) {
      if (e.type !== 'parent' && e.type !== 'spouse') continue;
      addLink(rootOfNode.get(e.from_id), rootOfNode.get(e.to_id));
    }
    // Also consider implied spouse edges we synthesized earlier.
    for (const [key, edge] of spouseEdges) {
      if (!edge._implied) continue;
      addLink(rootOfNode.get(edge.from_id), rootOfNode.get(edge.to_id));
    }
    // Iterative barycenter sort based on estimated x-centers (not indices,
    // because subtree widths vary dramatically — using indices gives wrong
    // barycenters when a Big subtree sits next to a small one). Birth year
    // as tiebreak.
    const byear = (r) => year(personById.get(r)?.birth_date) || '9999';
    const estimateCenters = (order) => {
      const xs = new Map();
      let cx = 0;
      for (const r of order) {
        const w = subtreeWidth.get(r) || widthOf(r);
        xs.set(r, cx + w / 2);
        cx += w + 56;  // approx FAMILY_GAP
      }
      return xs;
    };
    for (let iter = 0; iter < 10; iter++) {
      const xs = estimateCenters(rootAnchors);
      const bary = new Map();
      for (const r of rootAnchors) {
        const linked = rootLinks.get(r);
        if (!linked.size) { bary.set(r, xs.get(r)); continue; }
        let sum = 0, wsum = 0;
        for (const [other, w] of linked) {
          sum += xs.get(other) * w;
          wsum += w;
        }
        bary.set(r, sum / wsum);
      }
      const newOrder = [...rootAnchors].sort((a, b) => {
        const d = bary.get(a) - bary.get(b);
        if (Math.abs(d) > 1e-9) return d;
        return byear(a).localeCompare(byear(b));
      });
      let changed = false;
      for (let i = 0; i < newOrder.length; i++) {
        if (newOrder[i] !== rootAnchors[i]) { changed = true; break; }
      }
      if (!changed) break;
      rootAnchors.length = 0;
      rootAnchors.push(...newOrder);
    }
    // Greedy adjacent-swap pass: minimize sum of cross-tree edge lengths.
    // Barycenter on a self-referential single layer can oscillate; a local
    // greedy swap on the barycenter result converges to a local minimum.
    const totalCrossLength = (order) => {
      const xs = estimateCenters(order);
      let total = 0;
      for (const r of order) {
        const linked = rootLinks.get(r) || new Map();
        for (const [other, w] of linked) {
          const xa = xs.get(r), xb = xs.get(other);
          if (xa == null || xb == null) continue;
          total += Math.abs(xa - xb) * w;
        }
      }
      return total / 2;
    };
    let bestLen = totalCrossLength(rootAnchors);
    let improved = true, swapCount = 0;
    // Pass A: adjacent swap — fast, local minima.
    while (improved && swapCount < 200) {
      improved = false;
      for (let i = 0; i < rootAnchors.length - 1; i++) {
        const tmp = rootAnchors[i];
        rootAnchors[i] = rootAnchors[i + 1];
        rootAnchors[i + 1] = tmp;
        const newLen = totalCrossLength(rootAnchors);
        if (newLen + 0.5 < bestLen) {
          bestLen = newLen;
          improved = true;
          swapCount++;
        } else {
          rootAnchors[i + 1] = rootAnchors[i];
          rootAnchors[i] = tmp;
        }
      }
    }
    // Pass B: single-root re-insertion — escapes local minima where moving
    // a root across many positions pays off but no adjacent step does.
    let insertImproved = true, insertCount = 0;
    while (insertImproved && insertCount < 100) {
      insertImproved = false;
      for (let i = 0; i < rootAnchors.length; i++) {
        const r = rootAnchors[i];
        const current = rootAnchors.slice();
        current.splice(i, 1);
        let bestJ = i, bestInsertLen = bestLen;
        for (let j = 0; j <= current.length; j++) {
          if (j === i) continue;
          const cand = current.slice();
          cand.splice(j, 0, r);
          const l = totalCrossLength(cand);
          if (l + 0.5 < bestInsertLen) {
            bestInsertLen = l;
            bestJ = j;
          }
        }
        if (bestJ !== i) {
          rootAnchors.length = 0;
          const final = current.slice();
          final.splice(bestJ, 0, r);
          rootAnchors.push(...final);
          bestLen = bestInsertLen;
          insertImproved = true;
          insertCount++;
        }
      }
    }
    // Pass C: another adjacent-swap sweep after re-insertion fine-tuning.
    improved = true;
    while (improved && swapCount < 400) {
      improved = false;
      for (let i = 0; i < rootAnchors.length - 1; i++) {
        const tmp = rootAnchors[i];
        rootAnchors[i] = rootAnchors[i + 1];
        rootAnchors[i + 1] = tmp;
        const newLen = totalCrossLength(rootAnchors);
        if (newLen + 0.5 < bestLen) {
          bestLen = newLen;
          improved = true;
          swapCount++;
        } else {
          rootAnchors[i + 1] = rootAnchors[i];
          rootAnchors[i] = tmp;
        }
      }
    }
    // Expose for debugging / live inspection.
    try {
      window.__treeRootOrder = rootAnchors.map(r => personById.get(r)?.given_name + ' ' + personById.get(r)?.surname);
      window.__treeRootSwaps = swapCount;
      window.__treeCrossLen = bestLen;
    } catch(e){}
  }

  // --- Barycentric sibling order (A3.T5) ------------------------------
  // Birth order stays the rule, except for siblings whose slot is tied to
  // another root subtree (a spouse's birth parents, a cross-tree spouse or
  // parent): they move to the side where that subtree sits, so the line to
  // it does not cross the bar of their own siblings. Key per sibling = mean
  // direction (-1 left, +1 right) of its links in root order; a stable sort
  // keeps birth order among equal keys, so the result is deterministic.
  if (rootAnchors.length > 1) {
    const rootIdx = new Map();
    rootAnchors.forEach((r, i) => { for (const n of collectSubtreeIds(r)) if (!rootIdx.has(n)) rootIdx.set(n, i); });
    for (const [a, kids] of childSlotsOfAnchor) {
      if (kids.length < 2 || !rootIdx.has(a)) continue;
      const own = rootIdx.get(a);
      const keyOf = (c) => {
        const inside = collectSubtreeIds(c);
        const slot = slotByAnchor.get(c);
        let sum = 0, n = 0;
        for (const pid of [c, ...(slot ? slot.satellites : [])]) {
          const linked = [...(parentOf.get(pid) || []), ...(spouseOf.get(pid) || [])];
          for (const o of linked) {
            if (inside.has(o) || !rootIdx.has(o)) continue;
            const ri = rootIdx.get(o);
            if (ri === own) continue;
            sum += ri < own ? -1 : 1; n++;
          }
        }
        return n ? sum / n : 0;
      };
      const keys = new Map(kids.map((c, i) => [c, [keyOf(c), i]]));
      kids.sort((x, y) => keys.get(x)[0] - keys.get(y)[0] || keys.get(x)[1] - keys.get(y)[1]);
    }
  }

  // --- Children follow the trunk of their parents ---------------------
  // One slot can hold several families: the anchor with a partner on the
  // left, the anchor alone (or with a partner who stands elsewhere), the
  // anchor with a partner on the right. Their trunks leave the slot in that
  // order from left to right, so their children stand in the same order;
  // otherwise the two bars are bound to cross. Within one family the order
  // from above stays.
  for (const [a, kids] of childSlotsOfAnchor) {
    if (kids.length < 2) continue;
    const slot = slotByAnchor.get(a);
    if (!slot || !slot.satellites.length) continue;
    const place = (id) => {
      if (id === a) return 0;
      const l = slot.leftSats.indexOf(id), r = slot.rightSats.indexOf(id);
      return l >= 0 ? -(l + 1) : r >= 0 ? r + 1 : null;
    };
    const rank = (c) => {
      const at = (parentOf.get(c) || []).map(place).filter(x => x !== null);
      return at.length ? at.reduce((x, y) => x + y, 0) / at.length : 0;
    };
    const keys = new Map(kids.map((c, i) => [c, [rank(c), i]]));
    kids.sort((x, y) => keys.get(x)[0] - keys.get(y)[0] || keys.get(x)[1] - keys.get(y)[1]);
  }

  if (tw.kids) for (const [a, kids] of childSlotsOfAnchor) {
    const want = tw.kids[a];
    if (!want) continue;
    const before = new Map(kids.map((k, i) => [k, i]));
    const at = (k) => (want.indexOf(k) >= 0 ? want.indexOf(k) : 1e6 + before.get(k));
    kids.sort((x, y) => at(x) - at(y));
  }
  // --- place slots top-down -------------------------------------------
  // Each slot has: anchorX, satelliteXs (one per satellite), y
  const slotPos = new Map();   // anchorId -> {anchorCx, satCx: Map<satId, cx>, y, slotLeftX, width}

  const marginL = 80, marginT = 80, marginB = 60, marginR = 80;
  const UPSTREAM_PAD = 32;   // clearance of an upstream couple to other nodes in its row

  function placeSlotAt(a, slotLeftX, y) {
    const slot = slotByAnchor.get(a);
    const satCx = new Map();
    // Left sats placed outer→inner, left to right.
    const leftOuterToInner = [...slot.leftSats].reverse();
    let cursor = slotLeftX;
    for (const sid of leftOuterToInner) {
      const sW = widthOf(sid);
      satCx.set(sid, cursor + sW / 2);
      cursor += sW + MARRIAGE_GAP;
    }
    const aW_slot = widthOf(a);
    const anchorCx = cursor + aW_slot / 2;
    cursor += aW_slot + MARRIAGE_GAP;
    for (const sid of slot.rightSats) {
      const sW = widthOf(sid);
      satCx.set(sid, cursor + sW / 2);
      cursor += sW + MARRIAGE_GAP;
    }
    slotPos.set(a, { anchorCx, satCx, y, slotLeftX, width: slot.width });
  }

  function shiftSubtree(a, dx, visited = new Set()) {
    if (visited.has(a)) return;
    visited.add(a);
    const pos = slotPos.get(a);
    if (!pos) return;
    pos.anchorCx += dx;
    for (const [k, v] of pos.satCx) pos.satCx.set(k, v + dx);
    pos.slotLeftX += dx;
    const kids = childSlotsOfAnchor.get(a) || [];
    for (const c of kids) shiftSubtree(c, dx, visited);
  }

  function layoutSlot(a, slotLeftX, y, visited = new Set()) {
    if (visited.has(a)) return;
    visited.add(a);
    placeSlotAt(a, slotLeftX, y);
    const slot = slotByAnchor.get(a);
    const sPos = slotPos.get(a);

    const kids = childSlotsOfAnchor.get(a) || [];
    if (!kids.length) return;

    // Place child slots sequentially left-to-right. Each child reserves its
    // FULL SUBTREE WIDTH, not just its own slot width — otherwise a wide
    // child subtree (e.g. a child with many grandchildren) overlaps the next
    // sibling's slot. The child's own slot is centered inside the subtree
    // reservation so its anchor cx lands at `childLeft + subtreeW/2 + offset`.
    const childLefts = [];
    const childSlotLefts = [];     // left edge of the SLOT itself (centered in subtree)
    const childAnchorCxs = [];
    let cursor = 0;
    for (const c of kids) {
      const cSlot = slotByAnchor.get(c);
      const cSubW = subtreeWidth.get(c) || cSlot.width;
      childLefts.push(cursor);
      const cSlotLeft = cursor + (cSubW - cSlot.width) / 2;
      childSlotLefts.push(cSlotLeft);
      childAnchorCxs.push(cSlotLeft + cSlot.anchorOffset);
      cursor += cSubW + SIBLING_GAP;
    }

    // Drop target: center of (anchor, bio co-parent) if co-parent sits in
    // this slot's satellites; else fall back to anchor center.
    const kidsByCoparent = new Map();
    for (const c of kids) {
      const pars = parentOf.get(c) || [];
      const other = pars.find(x => x !== a) || null;
      if (!kidsByCoparent.has(other)) kidsByCoparent.set(other, []);
      kidsByCoparent.get(other).push(c);
    }
    let dominant = null, bestCount = -1;
    for (const [cop, list] of kidsByCoparent) {
      if (list.length > bestCount) { bestCount = list.length; dominant = cop; }
    }
    let targetCx;
    if (dominant && sPos.satCx.has(dominant)) {
      targetCx = (sPos.anchorCx + sPos.satCx.get(dominant)) / 2;
    } else {
      targetCx = sPos.anchorCx;
    }

    const anchorMid = (childAnchorCxs[0] + childAnchorCxs[childAnchorCxs.length - 1]) / 2;
    const shift = targetCx - anchorMid;

    for (let i = 0; i < kids.length; i++) {
      const cy = marginT + (gen.get(kids[i]) ?? 0) * ROW_H;
      // Hand the SLOT-left (not the subtree-left) to the child layout, since
      // the child's placeSlotAt reasons about its own slot box.
      layoutSlot(kids[i], childSlotLefts[i] + shift, cy, visited);
    }
  }

  // Place roots left-to-right.
  let cursor = marginL;
  const topLevel = [];   // roots and unreached anchors in placement order
  for (const r of rootAnchors) {
    const w = subtreeWidth.get(r) || widthOf(r);
    const slotW = slotByAnchor.get(r).width;
    const slotLeftX = cursor + (w - slotW) / 2;  // center the slot inside its subtree
    layoutSlot(r, slotLeftX, marginT + (gen.get(r) ?? 0) * ROW_H);
    topLevel.push(r);
    cursor += w + FAMILY_GAP;
  }

  function dropTargetCx(a) {
    // Same rule as layoutSlot: midpoint of anchor and dominant co-parent.
    const sPos = slotPos.get(a);
    const counts = new Map();
    for (const c of childSlotsOfAnchor.get(a) || []) {
      const other = (parentOf.get(c) || []).find(x => x !== a) || null;
      counts.set(other, (counts.get(other) || 0) + 1);
    }
    let dominant = null, best = -1;
    for (const [cop, n] of counts) if (n > best) { best = n; dominant = cop; }
    return dominant && sPos.satCx.has(dominant) ? (sPos.anchorCx + sPos.satCx.get(dominant)) / 2 : sPos.anchorCx;
  }
  function slotContour(a) {
    const pos = slotPos.get(a);
    const ct = new Map([[pos.y, [pos.slotLeftX, pos.slotLeftX + pos.width]]]);
    // Upstream couples above anchor or satellites of this slot.
    const ups = [];
    for (const id of [a, ...pos.satCx.keys()]) {
      const uc = upstreamCouples.get(id);
      if (!uc || !personById.get(uc.anchorId) || !personById.get(uc.satId)) continue;
      const cx = id === a ? pos.anchorCx : pos.satCx.get(id);
      ups.push({ cx, w: widthOf(uc.anchorId) + widthOf(uc.satId) + MARRIAGE_GAP });
    }
    if (ups.length) {
      const total = ups.reduce((s, u) => s + u.w, 0) + (ups.length - 1) * (2 * UPSTREAM_PAD + 1);
      const mid = ups.reduce((s, u) => s + u.cx, 0) / ups.length;
      ct.set(pos.y - ROW_H, [mid - total / 2 - 1, mid + total / 2 + 1]);
    }
    // A child that married into another branch leaves the row below this
    // slot empty, and its bar runs sideways through that gap. Keep the room
    // below the slot: without it the neighbouring branch slides under these
    // parents and its sibling bar runs right beside the long bar.
    for (const kid of awayKidsOfAnchor.get(a) || []) {
      const ky = marginT + (gen.get(kid) ?? 0) * ROW_H;
      if (ky > pos.y) mergeContour(ct, new Map([[ky, [pos.slotLeftX, pos.slotLeftX + pos.width]]]));
    }
    return ct;
  }
  function mergeContour(into, ct, dx = 0) {
    for (const [y, [l, r]] of ct) {
      const cur = into.get(y);
      into.set(y, cur ? [Math.min(cur[0], l + dx), Math.max(cur[1], r + dx)] : [l + dx, r + dx]);
    }
    return into;
  }
  // Smallest horizontal distance from `left` to `right` over shared rows.
  function contourGap(left, right) {
    let gap = Infinity;
    for (const [y, [l]] of right) {
      const o = left.get(y);
      if (o) gap = Math.min(gap, l - o[1]);
    }
    return gap;
  }
  // Placement order, not list order: x of the slot, id as tiebreak.
  const byLeftX = (ids) => ids.sort((p, q) => slotPos.get(p).slotLeftX - slotPos.get(q).slotLeftX || (p < q ? -1 : 1));
  // Packs the subtrees in `ids` left to right (each already compacted).
  // Returns the merged contour.
  function packRow(ids, contours, gap) {
    const acc = new Map();
    for (let i = 0; i < ids.length; i++) {
      let dx = 0;
      if (i > 0) {
        const g = contourGap(acc, contours.get(ids[i]));
        if (g !== Infinity) dx = gap - g;
      }
      if (dx) shiftSubtree(ids[i], dx);
      mergeContour(acc, contours.get(ids[i]), dx);
    }
    return acc;
  }
  function compactSubtree(a, visited) {
    visited.add(a);
    const kids = byLeftX((childSlotsOfAnchor.get(a) || []).filter(k => slotPos.has(k) && !visited.has(k)));
    const own = slotContour(a);
    if (!kids.length) return own;
    const contours = new Map(kids.map(k => [k, compactSubtree(k, visited)]));
    const acc = packRow(kids, contours, SIBLING_GAP);
    const mid = (slotPos.get(kids[0]).anchorCx + slotPos.get(kids[kids.length - 1]).anchorCx) / 2;
    const dx = dropTargetCx(a) - mid;
    for (const k of kids) shiftSubtree(k, dx);
    return mergeContour(own, acc, dx);
  }
  function compactLayout(order) {
    const visited = new Set();
    // An anchor whose only parents are satellites is a root AND a child slot;
    // it belongs to its parents' subtree, not to the root row.
    const isChildSlot = new Set();
    for (const kids of childSlotsOfAnchor.values()) for (const k of kids) isChildSlot.add(k);
    const tops = [...order.filter(a => !isChildSlot.has(a)), ...order.filter(a => isChildSlot.has(a))];
    const contours = new Map();
    for (const a of tops) if (slotPos.has(a) && !visited.has(a)) contours.set(a, compactSubtree(a, visited));
    const ids = byLeftX([...contours.keys()]);
    const acc = packRow(ids, contours, FAMILY_GAP);
    let right = marginL;
    for (const [, [, r]] of acc) right = Math.max(right, r);
    return right;
  }
  // Orphan anchors not placed (not reached from roots):
  for (const a of isAnchor) {
    if (slotPos.has(a)) continue;
    const slot = slotByAnchor.get(a);
    layoutSlot(a, cursor, marginT + (gen.get(a) ?? 0) * ROW_H);
    topLevel.push(a);
    cursor += slot.width + FAMILY_GAP;
  }

  // --- Tidy-tree compaction (A3.T5) -----------------------------------
  // layoutSlot reserves the FULL subtree width per child, so subtrees that
  // are wide in different generations stand apart. Reingold-Tilford style:
  // bottom-up, every subtree gets a contour (per row the leftmost and
  // rightmost x) and slides towards its left neighbour until the contours
  // keep the gap; then the children are re-centred under their parent.
  // Room for upstream couples (placed later, above their child) is part of
  // the contour. Deterministic: order and data only, no randomness.
  cursor = compactLayout(topLevel) + FAMILY_GAP;

  // --- derive node positions from slot placement ----------------------
  const nodes = [];
  const posById = new Map();
  function makeNode(personId, x, y) {
    const p = personById.get(personId);
    if (!p) return null;
    const pW = widthOf(personId);
    const n = { id: personId, person: p, x, y, w: pW, h: NODE_H, cx: x + pW / 2, cy: y + AVATAR_R };
    nodes.push(n); posById.set(personId, n); return n;
  }

  for (const [a, pos] of slotPos) {
    makeNode(a, Math.round(pos.anchorCx - widthOf(a) / 2), pos.y);
    for (const [sid, cx] of pos.satCx) {
      makeNode(sid, Math.round(cx - widthOf(sid) / 2), pos.y);
    }
  }

  // Any person not placed (true orphan — not anchor, not satellite, no
  // spouse-anchor) is tucked past the right edge of all regular slots on
  // their own y row (one row per gen). The orphan cursor is reset per-row
  // and starts safely past the maximum x used by regular nodes in that row.
  // Prevents orphans from drifting into populated subtree rows.
  const maxXByY = new Map();
  for (const n of nodes) {
    const prev = maxXByY.get(n.y) || 0;
    if (n.x + n.w > prev) maxXByY.set(n.y, n.x + n.w);
  }
  const orphanCursorByY = new Map();
  for (const p of state.persons) {
    if (posById.has(p.id)) continue;
    if (upstreamParentIds.has(p.id)) continue;   // upstream parents are placed later above their child
    const g = gen.get(p.id) ?? 0;
    const y = marginT + g * ROW_H;
    const base = (maxXByY.get(y) || cursor) + FAMILY_GAP;
    const x = orphanCursorByY.get(y) ?? base;
    makeNode(p.id, x, y);
    const next = x + widthOf(p.id) + FAMILY_GAP;
    orphanCursorByY.set(y, next);
    // keep the row-max in sync so later orphans on the same row stack
    maxXByY.set(y, Math.max(maxXByY.get(y) || 0, x + widthOf(p.id)));
  }

  // --- edges ----------------------------------------------------------
  const links = [];
  for (const e of state.edges) {
    const a = posById.get(e.from_id), b = posById.get(e.to_id);
    if (!a || !b) continue;
    links.push({ e, a, b });
  }

  // --- bounds + normalize ---------------------------------------------
  const minX = Math.min(...nodes.map(n => n.x));
  const maxX = Math.max(...nodes.map(n => n.x + n.w));
  const maxY = Math.max(...nodes.map(n => n.y + n.h));
  const shift = marginL - minX;
  for (const n of nodes) { n.x += shift; n.cx += shift; }
  for (const [, pos] of slotPos) {
    pos.anchorCx += shift;
    for (const [k, v] of pos.satCx) pos.satCx.set(k, v + shift);
    pos.slotLeftX += shift;
  }

  // --- UPSTREAM COUPLE PLACEMENT --------------------------------------
  // Position upstream parent-couples directly above their child (anchor on
  // left of ❤, satellite on right). y = child.y - ROW_H. The ideal x is the
  // child's cx. However if two neighboring upstream couples (e.g. above two
  // sides of a marital couple like OP+EP) would overlap, OR if an upstream
  // couple would collide with an already-placed node in the same y row, we
  // shift the upstream couple laterally. The T-drop in the renderer already
  // bends to the child's actual cx (M mx V barY H child.cx V childTopY), so
  // a horizontal shift is cosmetic — the child-to-parent line stays correct.
  //
  // Collision-aware placement:
  //  - Try ideal cx (= child.cx) on the gen row directly above.
  //  - If that collides with an already-placed node in the same y row (either
  //    a regular slot node or another upstream couple), try shifting left or
  //    right along the row.
  //  - If no safe lateral shift exists within one COUPLE_W_EFF of the ideal
  //    cx, SKIP the upstream placement entirely and restore the pair to the
  //    normal anchor pipeline — they fall through to the orphan pass and get
  //    the usual cross-tree dashed birth-arc. This is the safe fallback that
  //    guarantees no node overlap even in dense trees.
  const upstreamNodes = [];
  const toPlace = [];
  for (const [childId, uc] of upstreamCouples) {
    const childNode = posById.get(childId);
    if (!childNode) continue;
    if (!personById.get(uc.anchorId) || !personById.get(uc.satId)) continue;
    toPlace.push({ uc, childId, childNode, idealCx: childNode.cx, y: childNode.y - ROW_H });
  }
  toPlace.sort((a, b) => a.idealCx - b.idealCx || a.childId.localeCompare(b.childId));
  const rangesByY = new Map();  // cleared whenever a couple is placed
  function occupiedRanges(y) {
    if (rangesByY.has(y)) return rangesByY.get(y);
    const ranges = [];
    for (const n of nodes) {
      if (Math.abs(n.y - y) < NODE_H * 0.75) {
        ranges.push({ left: n.x - UPSTREAM_PAD, right: n.x + n.w + UPSTREAM_PAD });
      }
    }
    ranges.sort((a, b) => a.left - b.left);
    rangesByY.set(y, ranges);
    return ranges;
  }
  function hasOverlap(cx, y, halfW_t) {
    const x1 = cx - halfW_t, x2 = cx + halfW_t;
    for (const r of occupiedRanges(y)) {
      if (!(x2 <= r.left || r.right <= x1)) return true;
    }
    return false;
  }
  // Also remember spouse edgeKeys of all "wanted" upstream couples (even the
  // ones we end up skipping). The renderer uses this set to keep the spouse
  // line between those two parents SOLID instead of the usual dashed
  // cross-tree arc — their relationship is explicit, not inferred.
  const wantedUpstreamSpouseKeys = new Set(toPlace.map(t => t.uc.edgeKey));
  const skippedUpstream = new Set();
  for (const t of toPlace) {
    const halfW_t = (widthOf(t.uc.anchorId) + widthOf(t.uc.satId) + MARRIAGE_GAP) / 2;
    let cx = t.idealCx;
    if (hasOverlap(cx, t.y, halfW_t)) {
      // Lateral shift along the row to find the nearest free position.
      // Nearest beats "within halfW_t*2" because the alternative is orphan
      // placement at far-right (dist = several thousand px), which forces
      // the parent-arc to span the whole canvas. T-drop bends to child.cx
      // either way, so a 1500px shift is cosmetic but preserves the "min
      // line length" principle.
      const ranges = occupiedRanges(t.y);
      let best = null;
      // Candidates: just outside every occupied range + a hard-left and
      // hard-right of the row.
      const cands = [];
      for (const r of ranges) {
        cands.push(r.left - halfW_t);
        cands.push(r.right + halfW_t);
      }
      // Also consider positions far outside existing ranges.
      if (ranges.length) {
        cands.push(ranges[0].left - halfW_t - FAMILY_GAP);
        cands.push(ranges[ranges.length - 1].right + halfW_t + FAMILY_GAP);
      }
      for (const cand of cands) {
        if (!hasOverlap(cand, t.y, halfW_t)) {
          const dist = Math.abs(cand - t.idealCx);
          if (best === null || dist < best.dist) best = { cx: cand, dist };
        }
      }
      if (!best) {
        skippedUpstream.add(t.childId);
        continue;
      }
      cx = best.cx;
    }
    const aW = widthOf(t.uc.anchorId), sW = widthOf(t.uc.satId);
    const anchorCx = cx - (MARRIAGE_GAP + sW) / 2;
    const satCx    = cx + (MARRIAGE_GAP + aW) / 2;
    const anchorNode = makeNode(t.uc.anchorId, Math.round(anchorCx - aW / 2), t.y);
    const satNode    = makeNode(t.uc.satId,    Math.round(satCx    - sW / 2), t.y);
    rangesByY.clear();
    upstreamNodes.push({ ...t.uc, childId: t.childId, anchorNode, satNode, childNode: t.childNode });
  }
  // Reinstate skipped parents so they get rendered via the normal path
  // (orphan slot + dashed arcs). upstreamCouples / upstreamParentIds already
  // mutated isAnchor earlier; we undo that selectively here.
  if (skippedUpstream.size) {
    for (const childId of skippedUpstream) {
      const uc = upstreamCouples.get(childId);
      if (!uc) continue;
      upstreamCouples.delete(childId);
      // Add parents back as root anchors so the orphan pass picks them up.
      isAnchor.add(uc.anchorId);
      isAnchor.add(uc.satId);
      upstreamParentIds.delete(uc.anchorId);
      upstreamParentIds.delete(uc.satId);
    }
    // Place reinstated parents via a mini orphan pass.
    for (const childId of skippedUpstream) {
      const uc = upstreamCouples.get(childId);  // deleted above, so this is null
      void uc;
    }
    // Second-pass orphan placement for anyone still missing from nodes
    // (uses the per-row cursor from the main orphan pass).
    for (const p of state.persons) {
      if (posById.has(p.id)) continue;
      if (upstreamParentIds.has(p.id)) continue;
      const g = gen.get(p.id) ?? 0;
      const y = marginT + g * ROW_H;
      const base = (maxXByY.get(y) || cursor) + FAMILY_GAP;
      const x = orphanCursorByY.get(y) ?? base;
      makeNode(p.id, x, y);
      const next = x + widthOf(p.id) + FAMILY_GAP;
      orphanCursorByY.set(y, next);
      maxXByY.set(y, Math.max(maxXByY.get(y) || 0, x + widthOf(p.id)));
    }
  }

  const upstreamSpouseKeys = new Set(upstreamNodes.map(u => u.edgeKey));
  const upstreamParentEdgeKeys = new Set();
  for (const u of upstreamNodes) {
    upstreamParentEdgeKeys.add(`${u.anchorId}|${u.childId}`);
    upstreamParentEdgeKeys.add(`${u.satId}|${u.childId}`);
  }

  // --- bounds + normalize ---------------------------------------------
  // (re-run after upstream couples added nodes above the normal top row)
  const allX = nodes.map(n => n.x);
  const allY = nodes.map(n => n.y);
  const minX2 = Math.min(...allX);
  const minY2 = Math.min(...allY);
  const maxX2 = Math.max(...nodes.map(n => n.x + n.w));
  const maxY2 = Math.max(...nodes.map(n => n.y + n.h));
  // Shift up if upstream couples are above marginT
  const topShift = (minY2 < marginT) ? (marginT - minY2) : 0;
  if (topShift > 0) {
    for (const n of nodes) {
      n.y += topShift;
      n.cy += topShift;
    }
    for (const [, pos] of slotPos) {
      pos.y += topShift;
    }
  }
  // Same to the left: an upstream couple may sit left of the first slot.
  const leftShift = (minX2 < marginL) ? (marginL - minX2) : 0;
  if (leftShift > 0) {
    for (const n of nodes) { n.x += leftShift; n.cx += leftShift; }
    for (const [, pos] of slotPos) {
      pos.anchorCx += leftShift;
      for (const [k, v] of pos.satCx) pos.satCx.set(k, v + leftShift);
      pos.slotLeftX += leftShift;
    }
  }
  const finalMaxY = Math.max(...nodes.map(n => n.y + n.h));

  // Label-footprint constants — reused by resolver + guard.
  const LABEL_LINES_EST = 3;
  const LINE_H = 18;
  const MIN_GAP_X = 20;

  // --- Overlap resolver -----------------------------------------------
  // Rules place subtrees cleanly most of the time, but corner cases
  // (cross-tree marital anchors, deep forced-satellite subtrees, dense
  // generations) can still leave bbox collisions. This resolver performs
  // bounded horizontal spreading AFTER the primary layout:
  //   1. Per generation row: sweep left→right, enforce MIN_GAP_X.
  //   2. Cross-row: detect label-into-next-row collisions and nudge the
  //      lower-row node sideways out of the upper label's x-range.
  // We only move horizontally — vertical is semantic (generations).
  function nodesCollide(a, b) {
    const aBottom = a.y + a.h + LABEL_LINES_EST * LINE_H;
    const bBottom = b.y + b.h + LABEL_LINES_EST * LINE_H;
    const aRight = a.x + a.w, bRight = b.x + b.w;
    if (a.x >= bRight || b.x >= aRight) return false;
    if (a.y >= bBottom || b.y >= aBottom) return false;
    return true;
  }
  const yTol = 20;
  function groupRows(ns) {
    const rows = new Map();
    for (const n of ns) {
      const key = Math.round(n.y / yTol);
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key).push(n);
    }
    return rows;
  }
  function shiftNode(n, dx) {
    n.x += dx; n.cx += dx;
  }
  const MAX_ITER = 25;
  for (let iter = 0; iter < MAX_ITER; iter++) {
    let changed = false;
    // Phase 1: per-row horizontal sweep
    const rows = groupRows(nodes);
    for (const row of rows.values()) {
      row.sort((a, b) => a.x - b.x);
      for (let i = 1; i < row.length; i++) {
        const prev = row[i - 1], cur = row[i];
        const minX = prev.x + prev.w + MIN_GAP_X;
        if (cur.x < minX) {
          const dx = minX - cur.x;
          for (let k = i; k < row.length; k++) shiftNode(row[k], dx);
          changed = true;
        }
      }
    }
    // Phase 2: cross-row label collisions. For each pair where a.label
    // bottom overlaps b vertically AND their x-ranges overlap, push the
    // LOWER node (b, which is in the deeper row) horizontally away from
    // the upper label's x-center. If they share the same row, phase 1 handles it.
    const pairsToFix = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        if (nodesCollide(nodes[i], nodes[j])) {
          const [upper, lower] = nodes[i].y <= nodes[j].y ? [nodes[i], nodes[j]] : [nodes[j], nodes[i]];
          if (Math.abs(upper.y - lower.y) < yTol) continue; // same row
          pairsToFix.push({ upper, lower });
        }
      }
    }
    for (const { upper, lower } of pairsToFix) {
      // Decide push direction: whichever side moves the lower node further
      // from the upper label's horizontal extent needs less displacement.
      const pushRight = (upper.x + upper.w + MIN_GAP_X) - lower.x;
      const pushLeft  = (upper.x - MIN_GAP_X) - (lower.x + lower.w);
      let dx = 0;
      if (pushRight > 0 && (pushLeft >= 0 || pushRight < -pushLeft)) dx = pushRight;
      else if (pushLeft < 0) dx = pushLeft;
      if (dx === 0) continue;
      shiftNode(lower, dx);
      changed = true;
    }
    if (!changed) break;
  }

  // Re-sync slotPos from node positions: anchor and sat x-centers
  // changed, parent-connector routing depends on them.
  for (const [anchorId, pos] of slotPos) {
    const anchorNode = posById.get(anchorId);
    if (!anchorNode) continue;
    const dx = anchorNode.cx - pos.anchorCx;
    pos.anchorCx = anchorNode.cx;
    pos.slotLeftX = (pos.slotLeftX ?? pos.anchorCx) + dx;
    for (const [satId] of pos.satCx) {
      const satNode = posById.get(satId);
      if (satNode) pos.satCx.set(satId, satNode.cx);
    }
  }

  // --- Manual position overrides (user drag-&-drop) -------------------
  // state.posOverrides is {personId: {dx}}. Applied AFTER layout so edges
  // read updated node.cx values. Updates both node AND slotPos entries so
  // sibling-bars and spouse-arcs follow.
  if (!plain && state.posOverrides && Object.keys(state.posOverrides).length) {
    for (const [pid, ov] of Object.entries(state.posOverrides)) {
      const dx = Number(ov?.dx) || 0;
      if (!dx) continue;
      const n = posById.get(pid);
      if (!n) continue;
      n.x += dx;
      n.cx += dx;
      // If anchor, shift slotPos anchorCx + its satellites' cx.
      if (slotPos.has(pid)) {
        const sp = slotPos.get(pid);
        sp.anchorCx += dx;
        sp.slotLeftX += dx;
        // (satellites stay put — only this anchor moved)
      }
      // If satellite in some anchor's slot, update that slot's satCx entry.
      for (const [, sp] of slotPos) {
        if (sp.satCx.has(pid)) sp.satCx.set(pid, sp.satCx.get(pid) + dx);
      }
    }
    // A drag must not create node overlaps: one left→right sweep per row
    // (resolver phase 1) makes the neighbours give way, then slotPos follows
    // the nodes so bars and spouse lines are routed from the new positions.
    for (const row of groupRows(nodes).values()) {
      row.sort((a, b) => a.x - b.x);
      for (let i = 1; i < row.length; i++) {
        const minX = row[i - 1].x + row[i - 1].w + MIN_GAP_X;
        if (row[i].x < minX) shiftNode(row[i], minX - row[i].x);
      }
    }
    for (const [anchorId, pos] of slotPos) {
      const anchorNode = posById.get(anchorId);
      if (!anchorNode) continue;
      pos.slotLeftX = (pos.slotLeftX ?? pos.anchorCx) + (anchorNode.cx - pos.anchorCx);
      pos.anchorCx = anchorNode.cx;
      for (const [satId] of pos.satCx) {
        const satNode = posById.get(satId);
        if (satNode) pos.satCx.set(satId, satNode.cx);
      }
    }
  }

  // Recompute total width from new maxX
  const newMaxX2 = Math.max(...nodes.map(n => n.x + n.w));
  const totalW = Math.max(maxX2, newMaxX2) + marginR;
  const totalH = finalMaxY + marginB;

  // --- Overlap guard (post-resolver sanity check) ---------------------
  const overlaps = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (nodesCollide(nodes[i], nodes[j])) {
        overlaps.push({ a: nodes[i].id, b: nodes[j].id, aName: primaryNameOf(nodes[i].person), bName: primaryNameOf(nodes[j].person) });
      }
    }
  }
  if (overlaps.length) {
    console.warn(`[layout] ${overlaps.length} residual overlap(s) after resolver:`, overlaps.slice(0, 10));
  }

  return {
    nodes, links, posById,
    slotByAnchor, slotPos, childSlotsOfAnchor, satelliteOf, spouseEdges,
    rootAnchors,
    forcedSatelliteOf, parentOf, primaryPartnerOf, isAnchor,
    upstreamNodes, upstreamSpouseKeys, upstreamParentEdgeKeys,
    wantedUpstreamSpouseKeys,
    overlaps,
    totalW, totalH,
    marginL, marginT,
  };
}

function fitTree(opts = {}) {
  state.layout = computeLayout();
  if (!state.layout) return;
  const canvas = document.getElementById('tree-canvas');
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  if (!cw || !ch) { requestAnimationFrame(() => fitTree(opts)); return; }
  const isMobile = window.innerWidth < 820;
  const topPad = isMobile ? 24 : 90;
  const sidePad = isMobile ? 16 : 24;
  const bottomPad = isMobile ? 90 : 24;
  const sx = (cw - sidePad * 2) / state.layout.totalW;
  const sy = (ch - topPad - bottomPad) / state.layout.totalH;
  // Default fit: aim for readable zoom; allow pan. "all" variant shows entire tree.
  const target = Math.min(sx, sy, 1) * 0.95;
  if (opts.all) {
    state.pz.k = Math.max(0.1, target);
  } else if (isMobile) {
    // Mobile default: scale so the full HEIGHT fits (no clamp), user pans horizontally.
    state.pz.k = Math.min(1, sy * 0.95);
  } else {
    state.pz.k = Math.max(target, 0.65);
  }
  // Center. On mobile, prefer centering on the "newest" (rightmost) generations where the current family lives.
  if (isMobile && !opts.all) {
    const viewW = state.layout.totalW * state.pz.k;
    state.pz.x = cw - viewW - sidePad; // flush-right so Maximilian / latest generation visible first
  } else {
    state.pz.x = sidePad + (cw - sidePad * 2 - state.layout.totalW * state.pz.k) / 2;
  }
  state.pz.y = topPad + (ch - topPad - bottomPad - state.layout.totalH * state.pz.k) / 2;
  renderTree();
}

// Parent lines of one layout as "bar jobs": per family the trunk x (px), the
// horizontal bar (x1..x2) and the children, with the lane (barY) assigned per
// generation gap. Pure: reads the layout and state.edges only, so the order
// search can count crossings without drawing.
const BAR_CHILD_STUB = 18;
const BAR_PARENT_LABEL_H = 18 + 2 * NAME_LINE_H + 14 + 6;
const BAR_LANE_STEP = 10;
function familyBarJobs(layout) {
  const { posById, slotByAnchor, slotPos, childSlotsOfAnchor } = layout;
  const parentsOf = new Map();
  const solidParent = new Set();
  for (const e of state.edges) {
    if (e.type !== 'parent') continue;
    if (!parentsOf.has(e.to_id)) parentsOf.set(e.to_id, []);
    parentsOf.get(e.to_id).push(e.from_id);
    if (e.status !== 'hypothetical') solidParent.add(e.to_id);
  }
  const parentOfInLayout = (id) => parentsOf.get(id) || [];
  const CHILD_STUB = BAR_CHILD_STUB, PARENT_LABEL_H = BAR_PARENT_LABEL_H;

  // Groups of children per slot and parent set. The trunk leaves the slot
  // between the parents that stand in it: anchor and partner -> their
  // midpoint, one of them alone -> below that person. (A child of a
  // satellite alone used to hang on the couple's trunk.)
  const dropGroups = new Map();
  const addKid = (slotAnchorId, kidId) => {
    const pars = parentOfInLayout(kidId);
    const other = pars.find(x => x !== slotAnchorId);
    const key = `${slotAnchorId}|${[...pars].sort().join(',')}`;
    if (!dropGroups.has(key)) dropGroups.set(key, { anchorId: slotAnchorId, coparentId: other || null, parentIds: pars, kids: [] });
    if (!dropGroups.get(key).kids.includes(kidId)) dropGroups.get(key).kids.push(kidId);
  };
  for (const anchorId of slotByAnchor.keys()) {
    for (const c of childSlotsOfAnchor.get(anchorId) || []) addKid(anchorId, c);
  }
  // Forced-satellite children (riding in a spouse's slot) get the same inline
  // T-drop from their birth parents as every other child, regardless of which
  // spouse's slot they were placed in.
  const satOfMap = layout.satelliteOf || new Map();
  const anchorSet = layout.isAnchor || new Set();
  for (const satId of satOfMap.keys()) {
    const pars = parentOfInLayout(satId);
    if (!pars.length) continue;
    let parentAnchorId = pars.find(x => anchorSet.has(x));
    if (!parentAnchorId) {
      for (const par of pars) {
        if (satOfMap.has(par)) { parentAnchorId = satOfMap.get(par); break; }
      }
    }
    if (!parentAnchorId) continue;
    addKid(parentAnchorId, satId);
  }

  // One bar per drop group.
  const jobs = [];
  for (const g of dropGroups.values()) {
    const kidsNodes = g.kids.map(id => posById.get(id)).filter(Boolean);
    if (!kidsNodes.length) continue;
    const anchorNode = posById.get(g.anchorId);
    if (!anchorNode) continue;
    const parentY = anchorNode.y + AVATAR_R * 2;
    const slot = slotByAnchor.get(g.anchorId);
    const sPos = slotPos.get(g.anchorId);
    let parentCx = anchorNode.cx;
    if (slot && sPos) {
      const xs = g.parentIds.map(id => (id === g.anchorId ? sPos.anchorCx : sPos.satCx.get(id))).filter(x => x != null);
      if (xs.length) parentCx = xs.slice(0, 2).reduce((x, y) => x + y, 0) / Math.min(xs.length, 2);
    }
    const px = Math.round(parentCx);
    const kidXs = kidsNodes.map(k => Math.round(k.cx));
    jobs.push({
      kind: 'family', rowY: anchorNode.y, parentY, px, kidsNodes,
      persons: [g.anchorId, ...g.parentIds, ...g.kids],
      // dashed child drops: all incoming parent edges of the child are hypothetical
      dashedKids: new Set(kidsNodes.filter(k => parentsOf.has(k.id) && !solidParent.has(k.id)).map(k => k.id)),
      // Bar sitzt unterhalb des Parent-Label-Blocks und knapp uebers Kind.
      dropStartY: parentY + PARENT_LABEL_H,
      ceilY: Math.min(...kidsNodes.map(k => k.y)) - CHILD_STUB,
      x1: Math.min(px, ...kidXs), x2: Math.max(px, ...kidXs), drops: [px], kids: kidXs,
    });
  }
  // Upstream couples: solid T-drop from the couple midpoint down to the child;
  // its horizontal part gets a lane like every family bar (U4/U5).
  for (const u of layout.upstreamNodes || []) {
    const anchorNode = u.anchorNode, satNode = u.satNode, childNode = u.childNode;
    if (!anchorNode || !satNode || !childNode) continue;
    const parentY = anchorNode.y + AVATAR_R * 2;
    const px = Math.round((anchorNode.cx + satNode.cx) / 2);
    const cx = Math.round(childNode.cx);
    jobs.push({
      kind: 'upstream', upstream: u, rowY: anchorNode.y, parentY, px, kidsNodes: [childNode],
      persons: [u.anchorId, u.satId, u.childId], dashedKids: new Set(),
      dropStartY: parentY + 2,
      ceilY: childNode.y - CHILD_STUB,
      x1: Math.min(px, cx), x2: Math.max(px, cx), drops: [px], kids: [cx],
    });
  }

  // Lanes per generation gap: all bars below one parent row share the band
  // between the name blocks and the child stubs, each on its own track.
  const barsByRow = new Map();
  for (const j of jobs) {
    const k = Math.round(j.rowY);
    if (!barsByRow.has(k)) barsByRow.set(k, []);
    barsByRow.get(k).push(j);
  }
  for (const row of barsByRow.values()) {
    const lanes = assignBarLanes(row);
    const nLanes = Math.max(...lanes) + 1;
    for (let i = 0; i < row.length; i++) {
      const j = row[i];
      const floorY = j.parentY + PARENT_LABEL_H;
      const base = floorY + 10;
      const room = Math.max(0, j.ceilY - base);
      const step = nLanes > 1 ? Math.min(BAR_LANE_STEP, room / (nLanes - 1)) : 0;
      j.barY = Math.round(Math.max(floorY, Math.min(j.ceilY, base + lanes[i] * step)));
    }
  }
  return { jobs, dropGroups };
}

// --- Edge routing helpers (pure, no DOM; tested in tests/layout_lines.test.mjs)
// Lane assignment for the horizontal child bars of one generation gap
// (A3.T4, causes U1-U5 in docs/analyse/layout-ist.md). Each bar is
// {x1, x2, drops:[x of parent drop lines], kids:[x of child verticals]}.
// Bars whose x-ranges overlap or nearly touch (pad) never share a lane, so no
// two families draw collinear segments. Among the free lanes each bar takes
// the one with the fewest crossings against the bars already placed (a drop of
// the lower bar crossing the upper bar, a kid line of the upper bar crossing
// the lower bar; equal x of those two is collinear and costs most).
// Returns the lane index per bar (0 = topmost, the former single barY).
function assignBarLanes(bars, { pad = 12 } = {}) {
  const n = bars.length;
  const lanes = new Array(n).fill(0);
  const conflicts = (a, b) => a.x1 - pad < b.x2 && b.x1 - pad < a.x2;
  const inside = (x, bar) => x > bar.x1 && x < bar.x2;
  // Crossings when `upper` lies above `lower`: the trunk of the lower one
  // passes the upper bar, a child drop of the upper one passes the lower bar.
  const cost = (upper, lower) => {
    let c = 0;
    for (const x of lower.drops) if (inside(x, upper)) c++;
    for (const x of upper.kids) if (inside(x, lower)) c++;
    for (const x of upper.kids) for (const d of lower.drops) if (Math.abs(x - d) < 1) c += 100;
    return c;
  };
  const adj = bars.map((a, i) => bars.map((b, j) => i !== j && conflicts(a, b)));
  const pair = bars.map((a, i) => bars.map((b, j) => (adj[i][j] ? cost(a, b) : 0)));  // pair[upper][lower]
  const total = (order) => {
    let c = 0;
    for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) c += pair[order[i]][order[j]];
    return c;
  };
  // Bars whose x-ranges touch form one group; each group gets its own
  // top-to-bottom order.
  const seen = new Array(n).fill(false);
  const byLength = (a, b) => (bars[b].x2 - bars[b].x1) - (bars[a].x2 - bars[a].x1) || bars[a].x1 - bars[b].x1 || a - b;
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    const group = [];
    const stack = [s];
    seen[s] = true;
    while (stack.length) {
      const i = stack.pop();
      group.push(i);
      for (let j = 0; j < n; j++) if (adj[i][j] && !seen[j]) { seen[j] = true; stack.push(j); }
    }
    group.sort(byLength);
    // Longest bar first; every further bar goes where it adds the fewest
    // crossings (above, between or below the placed ones; the lowest place
    // on a tie, as before).
    let order = [];
    for (const i of group) {
      let best = null, bestCost = Infinity;
      for (let at = order.length; at >= 0; at--) {
        const cand = [...order.slice(0, at), i, ...order.slice(at)];
        const c = total(cand);
        if (c < bestCost) { best = cand; bestCost = c; }
      }
      order = best;
    }
    // Small groups: check every order (at most 120); larger ones: swap
    // neighbours while that helps.
    let bestCost = total(order);
    if (bestCost > 0 && order.length <= 5) {
      const permute = (rest, head) => {
        if (!rest.length) {
          const c = total(head);
          if (c < bestCost) { bestCost = c; order = head; }
          return;
        }
        for (let k = 0; k < rest.length && bestCost > 0; k++) permute([...rest.slice(0, k), ...rest.slice(k + 1)], [...head, rest[k]]);
      };
      permute([...order], []);
    } else if (bestCost > 0) {
      for (let improved = true, guard = 0; improved && guard < 50; guard++) {
        improved = false;
        for (let k = 0; k + 1 < order.length; k++) {
          const cand = [...order];
          [cand[k], cand[k + 1]] = [cand[k + 1], cand[k]];
          const c = total(cand);
          if (c < bestCost) { bestCost = c; order = cand; improved = true; }
        }
      }
    }
    // Lane = one below the lowest conflicting bar above; bars that do not
    // touch share a lane.
    const placed = [];
    for (const i of order) {
      let lane = 0;
      for (const j of placed) if (adj[i][j]) lane = Math.max(lane, lanes[j] + 1);
      lanes[i] = lane;
      placed.push(i);
    }
  }
  return lanes;
}

// Spouse line between two nodes of one row (left.cx < right.cx; y = node top).
// Runs from avatar edge to avatar edge. When a foreign node lies between the
// two (possible after drag-and-drop), the line leaves both avatars at the top
// and runs above the row instead of through the foreign avatar.
// obstacles: [{x0, x1}] avatar extents of the other nodes in the row.
// Returns {d, mx, my, detour}.
function spouseRoute(left, right, obstacles = [], lane = 0, r = AVATAR_R) {
  const y = left.y + r;
  const xL = left.cx + r, xR = right.cx - r;
  const blocked = obstacles.some(o => o.x1 > xL && o.x0 < xR);
  if (!blocked) return { d: `M${xL},${y} H${xR}`, mx: (xL + xR) / 2, my: y, detour: false };
  const top = Math.min(left.y, right.y) - 6 - 4 * Math.min(lane, 2);
  // Leave the avatar on its rim, offset towards the partner, so the detour
  // never shares the child line that ends on top of the avatar centre.
  const off = 14, rim = Math.ceil(r - Math.sqrt(r * r - off * off));
  const xa = left.cx + off, xb = right.cx - off;
  return {
    d: `M${xa},${left.y + rim} V${top} H${xb} V${right.y + rim}`,
    mx: (left.cx + right.cx) / 2, my: top, detour: true,
  };
}

function renderTree() {
  const svg = document.getElementById('tree');
  state.layout = computeLayout();
  svg.innerHTML = '';

  if (!state.layout) {
    const t = textEl(0, 0, 'Noch keine Personen angelegt.', { anchor: 'middle', cls: 'tree-empty-text' });
    svg.appendChild(t);
    return;
  }

  const { nodes, links, posById, totalW, totalH, marginT, spouseEdges, overlaps } = state.layout;

  // Focus Lineage Mode: compute set of in-focus ids once per render.
  const focusActive = state.focusLineage && state.selected;
  const lineageSet = focusActive ? lineageIdsOf(state.selected) : null;

  // Toggle class on canvas for CSS dim fallback
  const canvasEl = document.getElementById('tree-canvas');
  if (canvasEl) {
    canvasEl.classList.toggle('focus-mode', !!focusActive);
  }

  // Surface collision count in the tree chrome so regressions are visible
  // without opening the console.
  const warnEl = document.getElementById('layout-warn');
  if (warnEl) {
    if (overlaps && overlaps.length) {
      warnEl.hidden = false;
      warnEl.textContent = `⚠ ${overlaps.length} Layout-Konflikt${overlaps.length === 1 ? '' : 'e'}`;
      warnEl.title = overlaps.slice(0, 5).map(o => `${o.aName} ↔ ${o.bName}`).join('\n');
    } else {
      warnEl.hidden = true;
    }
  }

  const canvas = document.getElementById('tree-canvas');
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  svg.setAttribute('viewBox', `0 0 ${cw} ${ch}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  // clipPaths for round portraits — coordinates are in each node-group's LOCAL
  // space (same space the <image> sits in), not world space.
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  for (const n of nodes) {
    const cp = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
    cp.setAttribute('id', 'clip-' + n.id);
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', n.w / 2);
    c.setAttribute('cy', AVATAR_R);
    c.setAttribute('r', AVATAR_R);
    cp.appendChild(c);
    defs.appendChild(cp);
  }
  svg.appendChild(defs);

  const root = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  root.setAttribute('transform', `translate(${state.pz.x} ${state.pz.y}) scale(${state.pz.k})`);
  svg.appendChild(root);

  // ------------ EDGES (drawn under nodes) --------------------------------
  const edgeG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  edgeG.setAttribute('class', 'edges');

  // Index spouse edges for status lookup.
  const spouseEdgeMap = new Map();
  for (const e of state.edges) {
    if (e.type !== 'spouse') continue;
    const k = e.from_id < e.to_id ? `${e.from_id}|${e.to_id}` : `${e.to_id}|${e.from_id}`;
    spouseEdgeMap.set(k, e);
  }

  function marriageGlyph(status) {
    // Returns { symbol, cls, label } for the given marriage status.
    switch (status) {
      case 'divorced': return { symbol: '',  cls: 'edge-glyph divorced', label: 'geschieden' };
      case 'widowed':  return { symbol: '❤', cls: 'edge-glyph widowed',  label: 'verwitwet'  };
      case 'engaged':  return { symbol: '❤', cls: 'edge-glyph engaged',  label: 'verlobt'    };
      case 'partner':  return { symbol: '❤', cls: 'edge-glyph partner',  label: 'Partner'    };
      case 'implied':  return { symbol: '❤', cls: 'edge-glyph implied',  label: 'vermutet'   };
      case 'married':
      default:         return { symbol: '❤', cls: 'edge-glyph married',  label: null         };
    }
  }

  function drawDivorceSlashes(parent, cx, cy, yOffset = 0) {
    // Two parallel diagonal slash marks. yOffset lifts them above the line
    // so they don't crowd the "GESCHIEDEN" label underneath.
    const SLASH_LEN = 10;
    const SLASH_SPACING = 6;
    const y = cy + yOffset;
    for (const dx of [-SLASH_SPACING / 2, SLASH_SPACING / 2]) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      s.setAttribute('x1', cx + dx - SLASH_LEN / 2);
      s.setAttribute('y1', y + SLASH_LEN / 2);
      s.setAttribute('x2', cx + dx + SLASH_LEN / 2);
      s.setAttribute('y2', y - SLASH_LEN / 2);
      s.setAttribute('class', 'edge-slash');
      parent.appendChild(s);
    }
  }

  // 1. Satellite spouse edges — within each slot, horizontal line from anchor
  //    through its satellites. Each (anchor, satellite_i) segment gets the
  //    status glyph of that specific relationship.
  const { slotByAnchor, slotPos, childSlotsOfAnchor, satelliteOf } = state.layout;
  const drawnCouples = new Set();
  // Spouse lines go edge to edge; around foreign avatars of the same row.
  const detoursByRow = new Map();
  function routeSpouse(a, b) {
    const [left, right] = a.cx <= b.cx ? [a, b] : [b, a];
    const obstacles = nodes
      .filter(n => n !== left && n !== right && Math.abs(n.y - left.y) < 20)
      .map(n => ({ x0: n.cx - AVATAR_R, x1: n.cx + AVATAR_R }));
    const rowKey = Math.round(left.y);
    const prior = (detoursByRow.get(rowKey) || []).filter(([x0, x1]) => x0 < right.cx && left.cx < x1).length;
    const route = spouseRoute(left, right, obstacles, prior);
    if (route.detour) {
      if (!detoursByRow.has(rowKey)) detoursByRow.set(rowKey, []);
      detoursByRow.get(rowKey).push([left.cx, right.cx]);
    }
    return route;
  }
  function drawSpouseSegment(leftNode, rightNode, edge) {
    if (!leftNode || !rightNode || !edge) return;
    const key = edge.from_id < edge.to_id ? `${edge.from_id}|${edge.to_id}` : `${edge.to_id}|${edge.from_id}`;
    drawnCouples.add(key);
    // Normalize: slot layout may have put sat on one side, but a manual
    // drag can push the sat past its anchor. Pick whichever is currently
    // left-of-right so the line and glyph still render.
    if (leftNode.cx > rightNode.cx) {
      const tmp = leftNode; leftNode = rightNode; rightNode = tmp;
    }
    const status = edge.status || 'married';
    const glyph = marriageGlyph(status);
    const xL = leftNode.cx + AVATAR_R;
    const xR = rightNode.cx - AVATAR_R;
    if (xR <= xL) return;
    const route = routeSpouse(leftNode, rightNode);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', route.d);
    line.setAttribute('fill', 'none');
    line.setAttribute('class', `edge-spouse status-${status}`);
    edgeG.appendChild(line);
    const mx = route.mx, y = route.my;
    if (status === 'divorced') {
      // Lift slashes above the line; label sits well below.
      drawDivorceSlashes(edgeG, mx, y, -10);
    } else if (glyph.symbol) {
      const sym = textEl(mx, y, glyph.symbol, { anchor: 'middle', cls: glyph.cls });
      edgeG.appendChild(sym);
    }
    if (glyph.label) {
      const lbl = textEl(mx, y + 20, glyph.label, { anchor: 'middle', cls: `edge-label status-${status}` });
      edgeG.appendChild(lbl);
    }
  }
  for (const [anchorId, slot] of slotByAnchor) {
    const anchorNode = posById.get(anchorId);
    if (!anchorNode) continue;
    // Right side: anchor → innermost right sat → next right sat → …
    {
      let prev = anchorNode;
      for (const satId of slot.rightSats) {
        const satNode = posById.get(satId);
        if (!satNode) continue;
        const k = anchorId < satId ? `${anchorId}|${satId}` : `${satId}|${anchorId}`;
        const edge = spouseEdgeMap.get(k) || state.layout.spouseEdges.get(k);
        drawSpouseSegment(prev, satNode, edge);
        prev = satNode;
      }
    }
    // Left side: anchor → innermost left sat → next left sat → …
    // Here "innermost left sat" is to the LEFT of the anchor. drawSpouseSegment
    // expects leftNode, rightNode args — so pass sat first then anchor.
    {
      let prev = anchorNode;
      for (const satId of slot.leftSats) {
        const satNode = posById.get(satId);
        if (!satNode) continue;
        const k = anchorId < satId ? `${anchorId}|${satId}` : `${satId}|${anchorId}`;
        const edge = spouseEdgeMap.get(k) || state.layout.spouseEdges.get(k);
        drawSpouseSegment(satNode, prev, edge);
        prev = satNode;
      }
    }
  }

  // Draw spouse edges that are NOT in any slot (cross-tree ties between two
  // anchors) — fallback dashed arc. BUT: when the pair is a *wanted* upstream
  // couple that we couldn't place inline (both parentless, married, single
  // shared child), draw the spouse line as SOLID — their relationship is
  // explicit, not an inferred cross-tree tie.
  const upstreamSpouseKeys = state.layout?.upstreamSpouseKeys || new Set();
  const wantedUpstreamSpouseKeys = state.layout?.wantedUpstreamSpouseKeys || new Set();
  for (const e of state.edges) {
    if (e.type !== 'spouse') continue;
    const key = e.from_id < e.to_id ? `${e.from_id}|${e.to_id}` : `${e.to_id}|${e.from_id}`;
    if (drawnCouples.has(key)) continue;
    if (upstreamSpouseKeys.has(key)) continue;  // drawn by upstream-couple logic
    const na = posById.get(e.from_id), nb = posById.get(e.to_id);
    if (!na || !nb) continue;
    const status = e.status || 'married';
    const glyph = marriageGlyph(status);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    // Arc starts and ends on top of the avatars (not in their centre, U6) and
    // bows above the row, so it does not run through avatars or names.
    const y1 = na.y, y2 = nb.y;
    const mx = (na.cx + nb.cx) / 2;
    const qy = Math.min(y1, y2) - 40;
    const my = (y1 + 2 * qy + y2) / 4;  // apex of the curve, for glyph + label
    path.setAttribute('d', `M${na.cx},${y1} Q${mx},${qy} ${nb.cx},${y2}`);
    const solid = wantedUpstreamSpouseKeys.has(key);
    path.setAttribute('class', solid ? `edge-spouse status-${status}` : `edge-spouse-remote status-${status}`);
    if (solid) path.setAttribute('fill', 'none');
    edgeG.appendChild(path);
    if (status === 'divorced') {
      drawDivorceSlashes(edgeG, mx, my, -10);
    } else if (glyph.symbol) {
      const sym = textEl(mx, my, glyph.symbol, { anchor: 'middle', cls: glyph.cls });
      edgeG.appendChild(sym);
    }
    if (glyph.label) {
      const lbl = textEl(mx, my + 20, glyph.label, { anchor: 'middle', cls: `edge-label status-${status}` });
      edgeG.appendChild(lbl);
    }
  }

  // 2. Parent/child drop-lines — group kids by (anchor, co-parent) pair.
  //    Drop line comes from midpoint between anchor and the co-parent
  //    (when co-parent is a satellite in the anchor's slot) or from anchor alone.
  const PARENT_STUB = 18;
  const CHILD_STUB = 18;
  // Vertikal-Puffer unterhalb des Parent-Namenblocks damit die horizontale
  // Sibling-Bar NICHT durch Namen-/Datum-Labels fremder Nodes laufen kann.
  // = AVATAR unten + name-gap (18) + 2 Zeilen Name (2*NAME_LINE_H) + dates (14) + Puffer.
  const PARENT_LABEL_H = 18 + 2 * NAME_LINE_H + 14 + 6;

  // Bars of all families, lanes assigned (shared with the order search).
  const { jobs: barJobs, dropGroups } = familyBarJobs(state.layout);
  function parentOfInLayout(childId) {
    return state.edges.filter(e => e.type === 'parent' && e.to_id === childId).map(e => e.from_id);
  }

  // Parent edges not drawn above (satellite → own child, or cross-tree):
  // dashed arc. Dedupe: when a child has two remote parents that sit in a
  // slot together (anchor + sat), draw ONE arc from couple midpoint instead
  // of two separate arcs.
  const drawnParent = new Set();
  for (const g of dropGroups.values()) {
    for (const c of g.kids) {
      drawnParent.add(`${g.anchorId}|${c}`);
      for (const pid of g.parentIds) drawnParent.add(`${pid}|${c}`);
    }
  }
  // Group remote parent-edges per child.
  const upstreamParentEdgeKeys = state.layout?.upstreamParentEdgeKeys || new Set();
  const remoteByChild = new Map();  // childId → [parentId]
  for (const e of state.edges) {
    if (e.type !== 'parent') continue;
    if (drawnParent.has(`${e.from_id}|${e.to_id}`)) continue;
    if (upstreamParentEdgeKeys.has(`${e.from_id}|${e.to_id}`)) continue;  // drawn by upstream-couple logic
    const na = posById.get(e.from_id), nb = posById.get(e.to_id);
    if (!na || !nb) continue;
    if (!remoteByChild.has(e.to_id)) remoteByChild.set(e.to_id, []);
    remoteByChild.get(e.to_id).push(e.from_id);
  }
  function drawRemoteArc(fromCx, fromY, nb) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const sx = Math.round(fromCx), sy = Math.round(fromY);
    const ex = Math.round(nb.cx), ey = Math.round(nb.y);
    path.setAttribute('d', `M${sx},${sy} C${sx},${sy + 100} ${ex},${ey - 100} ${ex},${ey}`);
    path.setAttribute('class', 'edge-parent-remote');
    edgeG.appendChild(path);
  }
  for (const [childId, parentIds] of remoteByChild) {
    const nb = posById.get(childId);
    if (!nb) continue;
    // Try to find a slot containing two of these parents (one as anchor, one
    // in satCx). Draw one arc from the (anchor, sat) midpoint.
    let consolidated = false;
    for (const pA of parentIds) {
      const sPos = slotPos.get(pA);
      if (!sPos) continue;
      for (const pB of parentIds) {
        if (pA === pB) continue;
        if (!sPos.satCx.has(pB)) continue;
        const midCx = (sPos.anchorCx + sPos.satCx.get(pB)) / 2;
        const fromY = sPos.y + AVATAR_R * 2 + PARENT_LABEL_H;  // below the name block (U7)
        drawRemoteArc(midCx, fromY, nb);
        consolidated = true;
        break;
      }
      if (consolidated) break;
    }
    if (consolidated) continue;
    // Fallback: individual arc per parent.
    for (const pId of parentIds) {
      const na = posById.get(pId);
      if (!na) continue;
      drawRemoteArc(na.cx, na.y + AVATAR_R * 2 + PARENT_LABEL_H, nb);
    }
  }

  // Upstream couples: solid spouse ribbon between the two parents + solid T-drop
  // to the child. These replace what would otherwise be a dashed cross-tree arc.
  const upstreamNodes = state.layout?.upstreamNodes || [];
  for (const u of upstreamNodes) {
    const anchorNode = u.anchorNode, satNode = u.satNode, childNode = u.childNode;
    if (!anchorNode || !satNode || !childNode) continue;
    const spEdge = spouseEdges.get(u.edgeKey);
    const status = spEdge?.status || 'married';
    const glyph = marriageGlyph(status);

    // Spouse line between the two parents, avatar edge to avatar edge (U8).
    const route = routeSpouse(anchorNode, satNode);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', route.d);
    line.setAttribute('fill', 'none');
    line.setAttribute('class', `edge-spouse status-${status}`);
    edgeG.appendChild(line);
    const mx = route.mx, lineY = route.my;
    if (status === 'divorced') {
      drawDivorceSlashes(edgeG, mx, lineY, 0);
    } else if (glyph.symbol) {
      const sym = textEl(mx, lineY, glyph.symbol, { anchor: 'middle', cls: glyph.cls });
      edgeG.appendChild(sym);
    }
    if (glyph.label) {
      const lbl = textEl(mx, lineY + 20, glyph.label, { anchor: 'middle', cls: `edge-label status-${status}` });
      edgeG.appendChild(lbl);
    }

    // The solid T-drop to the child is one of barJobs. With a foreign node
    // between the two (after a drag) the drop starts below the name blocks
    // instead of between the avatars.
    if (route.detour) {
      const job = barJobs.find(j => j.upstream === u);
      if (job) job.dropStartY = job.parentY + PARENT_LABEL_H;
    }
  }

  for (const j of barJobs) drawBar(j, j.barY);
  function drawBar(j, barY) {
    const { px, kidsNodes } = j;
    if (j.kind === 'upstream') {
      const kid = kidsNodes[0];
      const drop = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      drop.setAttribute('d', `M${px},${j.dropStartY} V${barY} H${Math.round(kid.cx)} V${kid.y - 2}`);
      drop.setAttribute('class', 'edge-parent');
      drop.setAttribute('fill', 'none');
      edgeG.appendChild(drop);
      return;
    }
    // Drop from parent-midpoint down to barY (pixel-aligned). Startet UNTER
    // dem Namen-Block damit die vertikale Linie nicht durch das Parent-eigene
    // Namen-/Datum-Label laeuft.
    if (barY > j.dropStartY) {
      const drop = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      drop.setAttribute('d', `M${px},${j.dropStartY} V${barY}`);
      drop.setAttribute('class', 'edge-parent');
      edgeG.appendChild(drop);
    }
    // Horizontal sibling bar
    if (j.x2 > j.x1) {
      const bar = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      bar.setAttribute('d', `M${j.x1},${barY} H${j.x2}`);
      bar.setAttribute('class', 'edge-parent');
      edgeG.appendChild(bar);
    }
    for (const kid of kidsNodes) {
      const vert = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      vert.setAttribute('d', `M${Math.round(kid.cx)},${barY} V${kid.y - 2}`);
      // Hypothetische Eltern-Edges: dashed. Wenn ALLE eingehenden parent-Edges
      // dieses Kindes hypothetisch sind, wird die Vertikale gestrichelt.
      const parentEdges = state.edges.filter(e => e.type === 'parent' && e.to_id === kid.id);
      const allHypothetical = parentEdges.length > 0 && parentEdges.every(e => e.status === 'hypothetical');
      vert.setAttribute('class', allHypothetical ? 'edge-parent hypothetical' : 'edge-parent');
      edgeG.appendChild(vert);
    }
  }

  root.appendChild(edgeG);

  // ------------ NODES ----------------------------------------------------
  const nodeG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  nodeG.setAttribute('class', 'nodes');
  for (const n of nodes) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'node ' + (n.person.gender || ''));
    g.setAttribute('transform', `translate(${n.x} ${n.y})`);
    if (state.selected === n.id) g.classList.add('selected');
    if (focusActive && !lineageSet.has(n.id)) g.classList.add('dimmed');

    // Avatar background circle (acts as frame + fallback bg)
    const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    bgCircle.setAttribute('cx', n.w / 2);
    bgCircle.setAttribute('cy', AVATAR_R);
    bgCircle.setAttribute('r', AVATAR_R);
    bgCircle.setAttribute('class', 'node-avatar');
    g.appendChild(bgCircle);

    // Portrait image if available (clipped to circle)
    if (n.person.portrait_image_id) {
      const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      img.setAttribute('x', n.w / 2 - AVATAR_R);
      img.setAttribute('y', 0);
      img.setAttribute('width', AVATAR_R * 2);
      img.setAttribute('height', AVATAR_R * 2);
      img.setAttribute('href', '/api/images/' + n.person.portrait_image_id);
      img.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      img.setAttribute('clip-path', `url(#clip-${n.id})`);
      g.appendChild(img);
    } else {
      // Initials fallback
      const init = textEl(n.w / 2, AVATAR_R, initialsOf(n.person), { anchor: 'middle', cls: 'node-initials' });
      g.appendChild(init);
    }

    // Ring (over the image, so selected state is visible)
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    ring.setAttribute('cx', n.w / 2);
    ring.setAttribute('cy', AVATAR_R);
    ring.setAttribute('r', AVATAR_R);
    ring.setAttribute('class', 'node-ring');
    g.appendChild(ring);

    // Name (wrapped — center-aligned, one tspan per line).
    const nmText = primaryNameOf(n.person);
    const nameLines = wrapText(nmText, NAME_WRAP_W);
    const nameT = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    nameT.setAttribute('x', n.w / 2);
    nameT.setAttribute('y', AVATAR_R * 2 + 18);
    nameT.setAttribute('text-anchor', 'middle');
    nameT.setAttribute('class', 'node-name');
    for (let i = 0; i < nameLines.length; i++) {
      const ts = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
      ts.setAttribute('x', n.w / 2);
      if (i > 0) ts.setAttribute('dy', NAME_LINE_H);
      ts.textContent = nameLines[i];
      nameT.appendChild(ts);
    }
    g.appendChild(nameT);

    // Dates — positioned below the wrapped name block.
    const dates = fmtLifeShort(n.person);
    let belowY = AVATAR_R * 2 + 18 + nameLines.length * NAME_LINE_H + 2;
    if (dates) {
      const dT = textEl(n.w / 2, belowY, dates, { anchor: 'middle', cls: 'node-dates' });
      g.appendChild(dT);
      belowY += 14;
    }

    // "geb. <Surname>" label — immer wenn Geburtsname ≠ aktueller Nachname,
    // unabhaengig von Layout-Rolle oder ob Lebensdaten vorhanden sind.
    // Fallback fuer Forced-Satellites ohne eigenen birth_name: Nachname eines
    // Elternteils (klassische Genealogie-Konvention).
    const forcedSatMap = state.layout?.forcedSatelliteOf;
    const birthSurname = (() => {
      if (n.person.birth_name && n.person.birth_name !== n.person.surname) {
        return n.person.birth_name;
      }
      if (forcedSatMap?.has(n.id)) {
        const parEdges = state.edges.filter(e => e.type === 'parent' && e.to_id === n.id);
        for (const e of parEdges) {
          const par = state.persons.find(x => x.id === e.from_id);
          const s = par?.surname;
          if (s && s !== n.person.surname) return s;
        }
      }
      return null;
    })();
    if (birthSurname) {
      const gebT = textEl(n.w / 2, belowY, `geb. ${birthSurname}`, { anchor: 'middle', cls: 'node-geb' });
      g.appendChild(gebT);
    }

    g.onclick = () => { if (!state.editMode) select(n.id); };
    if (window.matchMedia('(hover: hover)').matches) {
      g.onmouseenter = () => { if (!state.editMode) showNodeHover(n); };
      g.onmouseleave = () => hideNodeHover();
    }
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', `${nmText}${dates ? ' ' + dates : ''}`);
    g.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(n.id); } };

    // Drag-&-drop in edit mode (editor only, horizontal snap).
    if (state.editMode && state.role === 'editor') {
      g.classList.add('draggable');
      g.onpointerdown = (ev) => {
        if (ev.button !== 0) return;
        ev.preventDefault(); ev.stopPropagation();
        const startClientX = ev.clientX;
        const prev = state.posOverrides[n.id]?.dx || 0;
        const k = state.pz.k;
        g.setPointerCapture?.(ev.pointerId);
        g.classList.add('dragging');
        let lastSnapped = 0;
        let rafId = null;
        const onMove = (mv) => {
          const dxClient = mv.clientX - startClientX;
          const dxWorld = dxClient / k;
          const snapped = Math.round(dxWorld / GRID_X) * GRID_X;
          if (snapped === lastSnapped) return;
          lastSnapped = snapped;
          // Update override + full re-render on next frame (throttled).
          state.posOverrides[n.id] = { dx: prev + snapped };
          if (prev + snapped === 0) delete state.posOverrides[n.id];
          if (!rafId) {
            rafId = requestAnimationFrame(() => {
              rafId = null;
              renderTree();
            });
          }
        };
        const onUp = () => {
          g.releasePointerCapture?.(ev.pointerId);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          savePosOverrides();
          renderTree();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      };
    }

    nodeG.appendChild(g);
  }
  root.appendChild(nodeG);
}

function textEl(x, y, str, { anchor = 'start', cls = '' } = {}) {
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t.setAttribute('x', x); t.setAttribute('y', y);
  if (anchor) t.setAttribute('text-anchor', anchor);
  if (cls) t.setAttribute('class', cls);
  t.setAttribute('dominant-baseline', 'middle');
  t.textContent = str || '';
  return t;
}

function showNodeHover(n) {
  const el = document.getElementById('tree-hover');
  const p = n.person;
  const bits = [];
  if (p.birth_date) bits.push(`* ${fmtDateWithPrecision(p.birth_date, p.birth_date_precision)}${p.birth_place ? ', ' + p.birth_place : ''}`);
  if (p.death_date) bits.push(`✝ ${fmtDateWithPrecision(p.death_date, p.death_date_precision)}${p.death_place ? ', ' + p.death_place : ''}`);
  el.innerHTML = '';
  el.appendChild(h('h4', {}, fullNameOf(p)));
  for (const b of bits) el.appendChild(h('div', { class: 'meta' }, b));
  if (p.notes) el.appendChild(h('div', { class: 'note' }, p.notes.slice(0, 110) + (p.notes.length > 110 ? '…' : '')));
  el.hidden = false;
  // Position to the right of the node, clamped to viewport.
  const canvasRect = document.getElementById('tree-canvas').getBoundingClientRect();
  const nodeRight = (n.x + n.w) * state.pz.k + state.pz.x;
  const nodeTop = n.y * state.pz.k + state.pz.y;
  const hoverW = el.offsetWidth || 240;
  const hoverH = el.offsetHeight || 100;
  let left = nodeRight + 12;
  let top = nodeTop;
  if (left + hoverW > canvasRect.width - 12) left = Math.max(12, (n.x * state.pz.k + state.pz.x) - hoverW - 12);
  if (top + hoverH > canvasRect.height - 12) top = Math.max(12, canvasRect.height - hoverH - 12);
  el.style.left = left + 'px';
  el.style.top = top + 'px';
  el.style.transform = 'none';
}
function hideNodeHover() {
  document.getElementById('tree-hover').hidden = true;
}

/* --- Pan / Zoom ----------------------------------------------------- */
function setupPanZoom() {
  const canvas = document.getElementById('tree-canvas');
  const svg = document.getElementById('tree');

  svg.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const rect = svg.getBoundingClientRect();
    const px = ev.clientX - rect.left;
    const py = ev.clientY - rect.top;
    const scale = Math.exp(-ev.deltaY * 0.002);
    const newK = Math.max(0.1, Math.min(3, state.pz.k * scale));
    const ratio = newK / state.pz.k;
    state.pz.x = px - (px - state.pz.x) * ratio;
    state.pz.y = py - (py - state.pz.y) * ratio;
    state.pz.k = newK;
    renderTree();
  }, { passive: false });

  let dragStart = null;
  svg.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('.node')) return;
    svg.setPointerCapture(ev.pointerId);
    dragStart = { x: ev.clientX, y: ev.clientY, pzx: state.pz.x, pzy: state.pz.y };
    hideNodeHover();
  });
  svg.addEventListener('pointermove', (ev) => {
    if (!dragStart) return;
    state.pz.x = dragStart.pzx + (ev.clientX - dragStart.x);
    state.pz.y = dragStart.pzy + (ev.clientY - dragStart.y);
    renderTree();
  });
  svg.addEventListener('pointerup', () => dragStart = null);
  svg.addEventListener('pointercancel', () => dragStart = null);

  document.getElementById('btn-zoom-in').onclick = () => zoomBy(1.3);
  document.getElementById('btn-zoom-out').onclick = () => zoomBy(1 / 1.3);
  document.getElementById('btn-zoom-fit').onclick = () => fitTree({ all: true });
  const focusBtn = document.getElementById('btn-focus-lineage');
  if (focusBtn) {
    if (state.focusLineage) focusBtn.classList.add('active');
    focusBtn.onclick = () => {
      state.focusLineage = !state.focusLineage;
      localStorage.setItem('sb-focus-lineage', state.focusLineage ? '1' : '0');
      focusBtn.classList.toggle('active', state.focusLineage);
      renderTree();
    };
  }
  const editBtn = document.getElementById('btn-edit-layout');
  const alignBtn = document.getElementById('btn-auto-align');
  if (editBtn) {
    editBtn.onclick = () => {
      state.editMode = !state.editMode;
      editBtn.classList.toggle('active', state.editMode);
      document.getElementById('tree-canvas')?.classList.toggle('edit-mode', state.editMode);
      renderTree();
    };
  }
  if (alignBtn) {
    alignBtn.onclick = () => {
      const had = autoAlign();
      fitTree({ all: true });
      if (!had) { toast('Baum automatisch ausgerichtet'); return; }
      toast('Baum automatisch ausgerichtet, verschobene Positionen verworfen', 'ok', {
        label: 'Rückgängig',
        run: () => { if (undoAutoAlign()) renderTree(); },
      });
    };
  }
}
function zoomBy(f) {
  const canvas = document.getElementById('tree-canvas');
  const cx = canvas.clientWidth / 2, cy = canvas.clientHeight / 2;
  const newK = Math.max(0.1, Math.min(3, state.pz.k * f));
  const ratio = newK / state.pz.k;
  state.pz.x = cx - (cx - state.pz.x) * ratio;
  state.pz.y = cy - (cy - state.pz.y) * ratio;
  state.pz.k = newK;
  renderTree();
}

/* --- Detail --------------------------------------------------------- */
function relationsOf(id) {
  const byBirth = (a, b) => (year(a.birth_date) || '9999').localeCompare(year(b.birth_date) || '9999');
  const parents = state.edges.filter(e => e.type === 'parent' && e.to_id === id).map(e => state.persons.find(x => x.id === e.from_id)).filter(Boolean).sort(byBirth);
  const children = state.edges.filter(e => e.type === 'parent' && e.from_id === id).map(e => state.persons.find(x => x.id === e.to_id)).filter(Boolean).sort(byBirth);
  const spouses = state.edges.filter(e => e.type === 'spouse' && (e.from_id === id || e.to_id === id))
    .map(e => ({ p: state.persons.find(x => x.id === (e.from_id === id ? e.to_id : e.from_id)), since: e.since, until: e.until, status: e.status }))
    .filter(x => x.p)
    .sort((a, b) => (a.since || '9999').localeCompare(b.since || '9999') || byBirth(a.p, b.p));
  // Siblings
  const myParents = parents.map(x => x.id);
  const siblings = myParents.length
    ? [...new Set(state.edges.filter(e => e.type === 'parent' && myParents.includes(e.from_id) && e.to_id !== id).map(e => e.to_id))]
      .map(sid => state.persons.find(x => x.id === sid)).filter(Boolean).sort(byBirth)
    : [];
  return { parents, children, spouses, siblings };
}

function renderDetail() {
  const emptyEl = document.getElementById('detail-empty');
  const el = document.getElementById('detail');
  const pane = document.querySelector('.pane-detail');
  if (!state.selected) {
    emptyEl.hidden = false; el.hidden = true;
    pane?.classList.remove('expanded');
    return;
  }
  const p = state.persons.find(x => x.id === state.selected);
  if (!p) { emptyEl.hidden = false; el.hidden = true; pane?.classList.remove('expanded'); return; }
  emptyEl.hidden = true; el.hidden = false;
  pane?.classList.add('expanded');

  const { parents, children, spouses, siblings } = relationsOf(p.id);
  el.innerHTML = '';

  // ---- Hero ----------------------------------------------------------
  const hero = h('div', { class: 'dossier-hero' },
    (() => {
      const btn = h('button', { class: 'detail-close icon-btn', 'aria-label': 'Schließen' });
      btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6l-12 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>';
      btn.onclick = () => { state.selected = null; render(); closeDrawers(); };
      return btn;
    })(),
    (() => {
      const portrait = h('div', { class: 'dossier-portrait' });
      if (p.portrait_image_id) {
        portrait.appendChild(h('img', { src: '/api/images/' + p.portrait_image_id, alt: nameOf(p) }));
      } else {
        portrait.appendChild(h('span', { class: 'dossier-initials' }, initialsOf(p)));
      }
      return portrait;
    })(),
    h('div', { class: 'dossier-id' },
      h('span', { class: 'dossier-eyebrow' }, [
        p.birth_place || p.death_place || null,
        yearRange(p),
      ].filter(Boolean).join(' · ')),
      (() => {
        const h2 = h('h2', {}, primaryNameOf(p));
        if (hasAltName(p)) h2.appendChild(h('em', {}, nameOf(p)));
        else if (p.birth_name && p.birth_name !== p.surname) h2.appendChild(h('em', {}, 'geborene ' + p.birth_name));
        return h2;
      })(),
    ),
  );
  el.appendChild(hero);

  // ---- Lifespan ------------------------------------------------------
  if (p.birth_date || p.death_date || p.birth_place || p.death_place) {
    el.appendChild(h('div', { class: 'lifespan' },
      h('div', { class: 'born' },
        h('b', {}, p.birth_date ? fmtDateWithPrecision(p.birth_date, p.birth_date_precision) : '?'),
        p.birth_place ? h('small', {}, 'geboren in ' + p.birth_place) : null,
      ),
      h('div', { class: 'arc' }, p.death_date ? '→' : 'lebt'),
      h('div', { class: 'died' },
        p.death_date ? h('b', {}, fmtDateWithPrecision(p.death_date, p.death_date_precision)) : h('b', {}, '—'),
        p.death_place ? h('small', {}, 'gestorben in ' + p.death_place) : null,
      ),
    ));
  }

  // ---- Biography card (collapsible) ---------------------------------
  const bioSection = h('div', { class: 'section dossier-section', id: 'bio-section' },
    h('h3', {}, 'Biografie'),
    h('div', { id: 'bio-body', class: 'bio-body' }, h('div', { class: 'meta' }, 'Lade…')),
  );
  el.appendChild(bioSection);
  loadBiography(p.id);

  // ---- Historischer Kontext (auto, no backend) ----------------------
  const histEvents = historicalContextFor(p);
  if (histEvents.length) {
    const histSection = h('div', { class: 'section dossier-section' },
      h('h3', {}, 'Historischer Kontext'),
      h('ul', { class: 'ctx-list' },
        ...histEvents.map(e => h('li', {}, [e.label, e.years && h('small', {}, e.years)].filter(Boolean))),
      ),
    );
    el.appendChild(histSection);
  }

  // ---- Familie (round mini-cards) -----------------------------------
  const famSection = h('div', { class: 'section dossier-section' },
    h('h3', {}, 'Familie'),
    h('div', { class: 'family-grid' },
      familyGroup('Eltern', parents, { kind: 'parent', personId: p.id }),
      familyGroup('Ehepartner', spouses.map(s => s.p), { kind: 'spouse', personId: p.id }),
      familyGroup('Geschwister', siblings, { kind: 'sibling', personId: p.id }),
      familyGroup('Kinder', children, { kind: 'child', personId: p.id }),
    ),
  );
  el.appendChild(famSection);

  // ---- Beruf & Karriere ---------------------------------------------
  el.appendChild(subSection('education', 'Ausbildung & Studium', p.id, renderEducation));
  el.appendChild(subSection('jobs', 'Beruf & Karriere', p.id, renderJob));
  // ---- Wohnorte -----------------------------------------------------
  el.appendChild(subSection('residences', 'Wohnorte', p.id, renderResidence));
  // ---- Militärdienst ------------------------------------------------
  el.appendChild(subSection('military', 'Militärdienst', p.id, renderMilitary));
  // ---- Lebensereignisse ---------------------------------------------
  el.appendChild(subSection('life-events', 'Lebensereignisse', p.id, renderLifeEvent));
  // ---- Anekdoten ----------------------------------------------------
  el.appendChild(subSection('anecdotes', 'Anekdoten & Erinnerungen', p.id, renderAnecdote));
  // ---- Gesundheit (editor only) -------------------------------------
  if (state.role === 'editor') {
    el.appendChild(subSection('health-events', 'Gesundheit & Erbliches', p.id, renderHealth, { confidential: true, collapsed: true }));
  }

  // ---- Dokumente & Fotos --------------------------------------------
  const docHead = h('div', { class: 'section-head' },
    h('h3', {}, 'Dokumente & Fotos'),
  );
  if (state.role === 'editor') {
    const uploadBtn = h('button', { class: 'btn-ghost sub-add' }, '+ Bild');
    uploadBtn.onclick = () => openImageUpload(p.id);
    docHead.appendChild(uploadBtn);
  }
  const docSection = h('div', { class: 'section dossier-section' },
    docHead,
    h('div', { class: 'meta sub-hint' }, 'Urkunden, Fotos und Portraits. Mit ☆ ein Bild zum Profilbild machen.'),
    h('div', { class: 'image-grid', id: 'image-grid-' + p.id }, h('div', { class: 'meta' }, 'Lade…')),
  );
  el.appendChild(docSection);
  loadImagesInto(p.id, docSection.querySelector('.image-grid'));

  // ---- Externe Quellen (Research) -----------------------------------
  const resSection = h('div', { class: 'section dossier-section', id: 'ext-sources-section' },
    h('h3', {}, 'Externe Quellen'),
    h('div', { id: 'ext-sources-body' }, h('div', { class: 'meta' }, 'Lade…')),
  );
  el.appendChild(resSection);
  loadResearchHits(p.id);

  // ---- KI-Recherche (bestehend) -------------------------------------
  const aiSection = h('div', { class: 'section dossier-section', id: 'ai-section' },
    h('h3', {}, 'KI-Dossier (Verwandtschaft)'),
    h('div', { id: 'ai-latest' }, h('div', { class: 'meta' }, 'Lade…')),
  );
  el.appendChild(aiSection);
  loadLatestResearch(p.id);

  // ---- Quellen & Notizen --------------------------------------------
  if (p.notes) {
    el.appendChild(h('div', { class: 'section dossier-section' },
      h('h3', {}, 'Quellen & Notizen'),
      h('div', { class: 'notes' }, p.notes),
    ));
  }

  // ---- Actions ------------------------------------------------------
  if (state.role === 'editor') {
    const actions = h('div', { class: 'actions' });
    actions.appendChild(btnOutline('Bearbeiten', () => openPersonDialog(p)));
    actions.appendChild(btnOutline('✨ KI-Update', () => openAiReviewDialog(p.id)));
    (() => {
      const eligible = fullResearchEligible(p, { parents });
      const btn = btnOutline('✨ KI-Vollrecherche', () => openAiResearchDialog(p.id, p));
      if (!eligible) {
        btn.disabled = true;
        btn.title = 'Mindestens Vor- und Nachname nötig.';
      }
      actions.appendChild(btn);
    })();
    actions.appendChild(btnOutline('📎 Dokument', () => openImageUpload(p.id)));
    actions.appendChild(btnOutline('Löschen', async () => {
      if (!confirm(`${nameOf(p)} löschen?`)) return;
      await api.remove(p.id); state.selected = null; await reload();
    }, 'btn-danger'));
    el.appendChild(actions);
  }

  // Auto-trigger biography if enough facts and none yet.
  maybeAutoGenerateBio(p);
}

function yearRange(p) {
  const b = year(p.birth_date), d = year(p.death_date);
  if (b && d) return `${b} – ${d}`;
  if (b) return `${b} – lebt`;
  if (d) return `† ${d}`;
  return '';
}

function familyGroup(title, people, opts = {}) {
  if (!people.length) return h('div');
  const isSpouse = opts.kind === 'spouse';
  const isParent = opts.kind === 'parent';
  const isChild  = opts.kind === 'child';
  const canUnlink = state.role === 'editor' && (isSpouse || isParent || isChild);
  const wrap = h('div', { class: 'family-col' },
    h('div', { class: 'family-title' }, title),
  );
  const cards = h('div', { class: 'family-cards' });
  for (const x of people) {
    const card = h('button', { class: 'family-card', 'data-id': x.id },
      h('div', { class: 'family-avatar' },
        x.portrait_image_id
          ? h('img', { src: '/api/images/' + x.portrait_image_id, alt: nameOf(x) })
          : h('span', {}, initialsOf(x)),
      ),
      h('div', { class: 'family-meta' },
        h('div', { class: 'family-name' }, primaryNameOf(x)),
        h('div', { class: 'family-dates' }, fmtLifeShort(x) || '—'),
        isSpouse ? (() => {
          const edge = findSpouseEdge(opts.personId, x.id);
          const status = edge?.status || 'married';
          const label = { divorced: 'geschieden', widowed: 'verwitwet', engaged: 'verlobt', partner: 'Lebenspartner', married: null }[status];
          return label ? h('div', { class: 'family-status status-' + status }, label) : null;
        })() : null,
      ),
    );
    card.onclick = () => select(x.id);
    const row = h('div', { class: 'family-card-row' }, card);
    if (canUnlink) {
      const edge = isSpouse ? findSpouseEdge(opts.personId, x.id)
        : isParent ? findParentEdge(x.id, opts.personId)
        : /* isChild */ findParentEdge(opts.personId, x.id);
      if (edge) {
        if (isSpouse) {
          const edit = h('button', { class: 'family-card-edit', title: 'Beziehung bearbeiten', 'aria-label': 'Beziehung bearbeiten' });
          edit.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 20h4L20 8l-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
          edit.onclick = (ev) => { ev.stopPropagation(); openEdgeDialog(edge); };
          row.appendChild(edit);
        }
        const del = h('button', { class: 'family-card-del', title: 'Beziehung entfernen', 'aria-label': 'Beziehung entfernen' });
        del.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        del.onclick = async (ev) => {
          ev.stopPropagation();
          const kindLabel = isSpouse ? 'Ehe' : isParent ? 'Eltern-Beziehung' : 'Eltern-Beziehung';
          const subj = isSpouse
            ? `${primaryNameOf(x)} als Ehepartner`
            : isParent
              ? `${primaryNameOf(x)} als Elternteil`
              : `${primaryNameOf(x)} als Kind`;
          if (!confirm(`${kindLabel} entfernen?\n${subj}\n\nDie Personen bleiben bestehen, nur die Verknüpfung wird gelöscht.`)) return;
          try {
            await api.removeEdge(edge.id);
            await reload();
          } catch (e) { alert('Fehler: ' + e.message); }
        };
        row.appendChild(del);
      }
    }
    cards.appendChild(row);
  }
  wrap.appendChild(cards);
  return wrap;
}

function findParentEdge(parentId, childId) {
  return state.edges.find(e =>
    e.type === 'parent' && e.from_id === parentId && e.to_id === childId
  );
}

/* --- historical context --------------------------------------------- */
const HISTORICAL = [
  { label: 'Weimarer Republik', from: 1918, to: 1933 },
  { label: 'Erster Weltkrieg',  from: 1914, to: 1918 },
  { label: 'Weltwirtschaftskrise', from: 1929, to: 1933 },
  { label: 'Nationalsozialismus', from: 1933, to: 1945 },
  { label: 'Zweiter Weltkrieg', from: 1939, to: 1945 },
  { label: 'Nachkriegszeit / Besatzung', from: 1945, to: 1949 },
  { label: 'DDR gegründet', from: 1949, to: 1990 },
  { label: 'Wirtschaftswunder BRD', from: 1950, to: 1973 },
  { label: 'Mauerbau Berlin', from: 1961, to: 1961 },
  { label: 'Mondlandung', from: 1969, to: 1969 },
  { label: 'Mauerfall', from: 1989, to: 1989 },
  { label: 'Deutsche Wiedervereinigung', from: 1990, to: 1990 },
  { label: 'Einführung des Euro', from: 2002, to: 2002 },
];
function historicalContextFor(p) {
  const b = parseInt(year(p.birth_date), 10);
  const d = parseInt(year(p.death_date), 10) || new Date().getFullYear();
  if (isNaN(b)) return [];
  return HISTORICAL
    .filter(ev => ev.from <= d && ev.to >= b)
    .slice(0, 8)
    .map(ev => ({ label: ev.label, years: ev.from === ev.to ? `${ev.from}` : `${ev.from}–${ev.to}` }));
}

/* --- generic sub-resource section ---------------------------------- */
function subSection(kind, title, personId, renderOne, opts = {}) {
  const box = h('div', { class: 'section dossier-section', id: `sub-${kind}-${personId}` });
  const head = h('div', { class: 'section-head' },
    h('h3', {}, title),
    opts.confidential ? h('span', { class: 'badge badge-conf' }, 'Vertraulich') : null,
    state.role === 'editor' ? btnOutline('+ Eintrag', () => openSubDialog(kind, personId), 'sub-add') : null,
  );
  box.appendChild(head);
  const body = h('div', { class: 'sub-body', id: `body-${kind}-${personId}` }, h('div', { class: 'meta' }, 'Lade…'));
  if (opts.collapsed) { box.classList.add('is-collapsed'); head.onclick = () => box.classList.toggle('is-collapsed'); head.style.cursor = 'pointer'; }
  box.appendChild(body);
  loadSub(kind, personId, body, renderOne);
  return box;
}

async function loadSub(kind, personId, body, renderOne) {
  try {
    const items = await api.listSub(personId, kind);
    body.innerHTML = '';
    if (!items.length) {
      body.appendChild(h('div', { class: 'meta' }, 'Keine Einträge.'));
      return;
    }
    for (const it of items) {
      const row = renderOne(it);
      if (state.role === 'editor') {
        const edit = h('button', { class: 'sub-edit', title: 'Bearbeiten', 'aria-label': 'Bearbeiten' });
        edit.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 20h4L20 8l-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
        edit.onclick = () => openSubDialog(kind, personId, it);
        row.appendChild(edit);
        const rm = h('button', { class: 'sub-rm', title: 'Entfernen', 'aria-label': 'Entfernen' }, '×');
        rm.onclick = async () => {
          if (!confirm('Diesen Eintrag löschen?')) return;
          await api.deleteSub(personId, kind, it.id);
          await loadSub(kind, personId, body, renderOne);
        };
        row.appendChild(rm);
      }
      body.appendChild(row);
    }
  } catch (e) {
    body.innerHTML = '';
    body.appendChild(h('div', { class: 'meta' }, 'Fehler: ' + e.message));
  }
}

function fmtRange(a, b) {
  return [a, b].filter(Boolean).map(fmtDateDisplay).join(' – ');
}
function renderJob(j) {
  return h('div', { class: 'sub-row' },
    h('div', { class: 'sub-title' }, j.title || 'Beruf'),
    h('div', { class: 'sub-sub' }, [j.employer, j.place].filter(Boolean).join(' · ')),
    h('div', { class: 'sub-range' }, fmtRange(j.start_date, j.end_date)),
    j.notes ? h('div', { class: 'sub-note' }, j.notes) : null,
  );
}
function renderEducation(e) {
  const titleLine = [e.institution, e.degree].filter(Boolean).join(' · ') || 'Ausbildung';
  const subLine   = [e.field, e.place].filter(Boolean).join(' · ');
  return h('div', { class: 'sub-row' },
    h('div', { class: 'sub-title' }, titleLine),
    h('div', { class: 'sub-sub' }, subLine),
    h('div', { class: 'sub-range' }, fmtRange(e.start_date, e.end_date)),
    e.notes ? h('div', { class: 'sub-note' }, e.notes) : null,
  );
}
function renderResidence(r) {
  // Hauptzeile aus strukturierten Feldern, Fallback auf freitext `place`.
  let main;
  if (r.street || r.city) {
    const left = r.street || '';
    const right = [r.postal_code, r.city].filter(Boolean).join(' ');
    const dist = r.district ? ` (${r.district})` : '';
    main = [left, right].filter(Boolean).join(', ') + dist;
  } else {
    main = r.place || '';
  }
  const subParts = [];
  if (r.kind) subParts.push(r.kind);
  if (r.postal_code_historical) subParts.push(`historisch: ${r.postal_code_historical}`);
  if (r.country && r.country !== 'Deutschland') {
    const flag = flagForCountry(r.country);
    subParts.push(`${r.region || ''}, ${flag ? flag + ' ' : ''}${r.country}`.replace(/^, /, ''));
  }
  else if (r.region && r.region !== r.city) subParts.push(r.region);
  return h('div', { class: 'sub-row' },
    h('div', { class: 'sub-title' }, main),
    h('div', { class: 'sub-sub' }, subParts.filter(Boolean).join(' · ')),
    h('div', { class: 'sub-range' }, fmtRange(r.start_date, r.end_date)),
    r.notes ? h('div', { class: 'sub-note' }, r.notes) : null,
  );
}
function renderMilitary(m) {
  return h('div', { class: 'sub-row' },
    h('div', { class: 'sub-title' }, [m.branch, m.rank].filter(Boolean).join(' · ') || 'Militär'),
    h('div', { class: 'sub-sub' }, [m.unit, m.campaigns].filter(Boolean).join(' · ')),
    h('div', { class: 'sub-range' }, fmtRange(m.start_date, m.end_date)),
    m.notes ? h('div', { class: 'sub-note' }, m.notes) : null,
  );
}
function renderAnecdote(a) {
  return h('div', { class: 'sub-row anecdote' },
    h('div', { class: 'sub-title' }, a.title || 'Anekdote'),
    h('div', { class: 'sub-text' }, a.text),
    h('div', { class: 'sub-source' }, [a.year, a.source].filter(Boolean).join(' · ')),
  );
}
function renderHealth(e) {
  return h('div', { class: 'sub-row' },
    h('div', { class: 'sub-title' }, e.condition),
    h('div', { class: 'sub-sub' }, [fmtDateDisplay(e.date), e.hereditary ? 'erblich' : null].filter(Boolean).join(' · ')),
    e.notes ? h('div', { class: 'sub-note' }, e.notes) : null,
  );
}
function renderLifeEvent(e) {
  const dateStr = fmtDateDisplay(e.date);
  return h('div', { class: 'sub-row' },
    h('div', { class: 'sub-title' }, e.title),
    h('div', { class: 'sub-sub' }, [e.category, e.place].filter(Boolean).join(' · ')),
    h('div', { class: 'sub-range' }, dateStr || ''),
    e.description ? h('div', { class: 'sub-text' }, e.description) : null,
    e.notes ? h('div', { class: 'sub-note' }, e.notes) : null,
  );
}

const SUB_FIELDS = {
  education: [
    { name: 'institution', label: 'Einrichtung', type: 'text', placeholder: 'Schule, Universität, Lehrbetrieb' },
    { name: 'field',       label: 'Fach / Bereich', type: 'text', placeholder: 'z. B. Elektrotechnik, Jura, Tischler' },
    { name: 'degree',      label: 'Abschluss',   type: 'text', placeholder: 'Abitur, Diplom, Gesellenbrief …' },
    { name: 'place',       label: 'Ort',         type: 'text' },
    { name: 'start_date',  label: 'von',         type: 'text', placeholder: 'TT.MM.JJJJ' },
    { name: 'end_date',    label: 'bis',         type: 'text', placeholder: 'TT.MM.JJJJ' },
    { name: 'notes',       label: 'Notiz',       type: 'textarea' },
  ],
  jobs: [
    { name: 'title',      label: 'Position',   type: 'text' },
    { name: 'employer',   label: 'Arbeitgeber', type: 'text' },
    { name: 'place',      label: 'Ort',         type: 'text' },
    { name: 'start_date', label: 'von',         type: 'text', placeholder: 'TT.MM.JJJJ' },
    { name: 'end_date',   label: 'bis',         type: 'text' },
    { name: 'notes',      label: 'Notiz',       type: 'textarea' },
  ],
  residences: [
    { name: 'street',                 label: 'Straße + Hausnummer', type: 'text', placeholder: 'z. B. Woyrschstraße 26' },
    { name: 'city',                   label: 'Stadt / Ort',         type: 'text', placeholder: 'z. B. Berlin, Werder (Havel), Wien' },
    { name: 'district',               label: 'Stadtteil',           type: 'text', placeholder: 'z. B. Charlottenburg, Haselhorst' },
    { name: 'postal_code',            label: 'PLZ (aktuell)',       type: 'text', placeholder: 'z. B. 10785' },
    { name: 'postal_code_historical', label: 'PLZ (historisch)',    type: 'text', placeholder: 'z. B. W 35 (vor 1961)' },
    { name: 'region',                 label: 'Bundesland / Region', type: 'text', placeholder: 'z. B. Brandenburg, Oberschlesien' },
    { name: 'country',                label: 'Land',                type: 'text', placeholder: 'Deutschland', value: 'Deutschland' },
    { name: 'kind',                   label: 'Art',                 type: 'text', placeholder: 'z. B. Geburtsort, Elternhaus, Studienort' },
    { name: 'start_date',             label: 'von',                 type: 'text', placeholder: 'TT.MM.JJJJ' },
    { name: 'end_date',               label: 'bis',                 type: 'text', placeholder: 'TT.MM.JJJJ' },
    { name: 'notes',                  label: 'Notiz',               type: 'textarea' },
  ],
  military: [
    { name: 'branch',     label: 'Teilstreitkraft', type: 'text', placeholder: 'Heer, Marine, Luftwaffe' },
    { name: 'rank',       label: 'Dienstgrad', type: 'text' },
    { name: 'unit',       label: 'Einheit',    type: 'text' },
    { name: 'campaigns',  label: 'Feldzug / Einsatz', type: 'text' },
    { name: 'start_date', label: 'von',        type: 'text' },
    { name: 'end_date',   label: 'bis',        type: 'text' },
    { name: 'notes',      label: 'Notiz',      type: 'textarea' },
  ],
  anecdotes: [
    { name: 'title',  label: 'Titel',  type: 'text' },
    { name: 'text',   label: 'Text',   type: 'textarea', required: true },
    { name: 'source', label: 'Quelle', type: 'text' },
    { name: 'year',   label: 'Jahr',   type: 'text' },
  ],
  'health-events': [
    { name: 'condition',  label: 'Diagnose / Zustand', type: 'text', required: true },
    { name: 'date',       label: 'Datum', type: 'text' },
    { name: 'hereditary', label: 'erblich?', type: 'checkbox' },
    { name: 'notes',      label: 'Notiz', type: 'textarea' },
  ],
  'life-events': [
    { name: 'category',    label: 'Kategorie', type: 'text', required: true, placeholder: 'z. B. Konfirmation, Auswanderung, Preisverleihung', list: 'life-event-categories' },
    { name: 'title',       label: 'Titel',     type: 'text', required: true, placeholder: 'kurze Bezeichnung' },
    { name: 'date',        label: 'Datum',     type: 'text', placeholder: 'TT.MM.JJJJ' },
    { name: 'place',       label: 'Ort',       type: 'text' },
    { name: 'description', label: 'Beschreibung', type: 'textarea' },
    { name: 'notes',       label: 'Notiz',     type: 'textarea' },
  ],
};
const LIFE_EVENT_CATEGORIES = [
  'Konfirmation','Taufe','Erstkommunion','Firmung','Auswanderung','Einwanderung','Umzug',
  'Reise','Preisverleihung','Ehrenamt','Vereinsgründung','Sportlicher Erfolg',
  'Berufliches Ereignis','Soldat vereidigt','Entlassung','Schulabschluss','Ehrung','Andere',
];

function openSubDialog(kind, personId, existing = null) {
  const dlg = document.getElementById('sub-dialog') || createSubDialog();
  const form = dlg.querySelector('form');
  form.innerHTML = '';
  const title = { jobs: 'Beruf', education: 'Ausbildung / Studium', residences: 'Wohnort', military: 'Militärdienst', anecdotes: 'Anekdote', 'health-events': 'Gesundheitseintrag', 'life-events': 'Lebensereignis' }[kind];
  if (kind === 'life-events') ensureLifeEventCategoryList();
  const isEdit = !!existing;
  form.appendChild(h('h2', { class: 'dlg-title' }, (isEdit ? 'Eintrag bearbeiten · ' : 'Neuer Eintrag · ') + title));
  const fields = SUB_FIELDS[kind] || [];
  for (const f of fields) {
    const wrap = h('label', { class: 'field' });
    wrap.appendChild(h('span', {}, f.label + (f.required ? ' *' : '')));
    let input;
    if (f.type === 'textarea') input = h('textarea', { name: f.name, rows: '3', maxlength: '2000' });
    else if (f.type === 'checkbox') input = h('input', { type: 'checkbox', name: f.name, value: '1' });
    else input = h('input', { type: 'text', name: f.name, maxlength: '400' });
    if (f.placeholder) input.setAttribute('placeholder', f.placeholder);
    if (f.required) input.setAttribute('required', '');
    if (f.list) input.setAttribute('list', f.list);
    if (isEdit && existing[f.name] != null) {
      if (f.type === 'checkbox') input.checked = !!Number(existing[f.name]);
      else if (/date|_at$|^date$|since|until|start|end/i.test(f.name)) input.value = fmtDateDisplay(existing[f.name]);
      else input.value = existing[f.name];
    } else if (!isEdit && f.value != null) {
      input.value = f.value;
    }
    wrap.appendChild(input);
    form.appendChild(wrap);
  }
  const menu = h('menu', { class: 'dlg-actions' },
    (() => { const b = h('button', { type: 'button', class: 'btn-ghost' }, 'Abbrechen'); b.onclick = () => dlg.close(); return b; })(),
    h('button', { type: 'submit', class: 'btn-primary' }, isEdit ? 'Aktualisieren' : 'Speichern'),
  );
  form.appendChild(menu);
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    for (const f of fields) if (f.type === 'checkbox') data[f.name] = form.querySelector(`[name="${f.name}"]`).checked ? '1' : '';
    for (const [k, v] of Object.entries(data)) {
      if (/date|_at$|^date$|since|until|start|end/i.test(k) && !k.endsWith('_precision')) {
        const det = detectDatePrecision(v);
        data[k] = det.date ? toIsoDate(det.date) : null;
        const pk = k + '_precision';
        if (!data[pk] || data[pk] === 'EXACT') data[pk] = det.precision;
      }
    }
    try {
      if (isEdit) await api.updateSub(personId, kind, existing.id, data);
      else await api.createSub(personId, kind, data);
      dlg.close();
      renderDetail();
    } catch (e) { alert('Fehler: ' + e.message); }
  };
  wireDateInputs(form);
  dlg.showModal();
}
function createSubDialog() {
  const dlg = h('dialog', { id: 'sub-dialog', class: 'dlg' });
  dlg.appendChild(h('form', { method: 'dialog', id: 'sub-form' }));
  document.body.appendChild(dlg);
  return dlg;
}
function ensureLifeEventCategoryList() {
  if (document.getElementById('life-event-categories')) return;
  const list = document.createElement('datalist');
  list.id = 'life-event-categories';
  for (const c of LIFE_EVENT_CATEGORIES) {
    const o = document.createElement('option');
    o.value = c;
    list.appendChild(o);
  }
  document.body.appendChild(list);
}

/* --- biography ------------------------------------------------------ */
async function loadBiography(personId) {
  const body = document.getElementById('bio-body');
  if (!body) return;
  try {
    const bio = await api.bio(personId);
    body.innerHTML = '';
    if (!bio) {
      body.appendChild(h('div', { class: 'meta' }, 'Noch keine Biografie erzeugt.'));
      if (state.role === 'editor') {
        const b = btnOutline('✎ Biografie schreiben', () => makeBio(personId));
        body.appendChild(h('div', { style: 'margin-top:8px' }, b));
      }
      return;
    }
    body.appendChild(h('div', { class: 'bio-narrative' }, bio.narrative));
    body.appendChild(h('div', { class: 'bio-foot' },
      h('div', { class: 'meta' }, 'Erzeugt ' + fmtDate(bio.generated_at) + (bio.model ? ' · ' + bio.model : '')),
      state.role === 'editor' ? btnOutline('↻ Neu generieren', () => makeBio(personId), 'small') : null,
    ));
  } catch (e) {
    body.innerHTML = '';
    body.appendChild(h('div', { class: 'meta' }, 'Fehler: ' + e.message));
  }
}
async function makeBio(personId) {
  const body = document.getElementById('bio-body');
  if (!body) return;
  body.innerHTML = '';
  body.appendChild(h('div', { class: 'meta' }, 'Claude schreibt die Biografie…'));
  try {
    await api.makeBio(personId);
    await loadBiography(personId);
  } catch (e) {
    body.innerHTML = '';
    body.appendChild(h('div', { class: 'meta' }, 'Fehler: ' + e.message));
  }
}

function maybeAutoGenerateBio(p) {
  if (state.role !== 'editor') return;
  const { parents, children, spouses } = relationsOf(p.id);
  const factCount =
    (p.given_name || p.surname ? 1 : 0) +
    (p.birth_date ? 1 : 0) +
    (p.death_date ? 1 : 0) +
    (parents.length ? 1 : 0) +
    (spouses.length ? 1 : 0) +
    (children.length ? 1 : 0);
  if (factCount < 3) return;
  // Fire-and-forget check: if no bio yet, start one
  api.bio(p.id).then(bio => {
    if (!bio && state.selected === p.id) makeBio(p.id);
  }).catch(() => { /* ignore */ });
}

/* --- external research hits ---------------------------------------- */
const activeJobPolls = new Map(); // personId → setInterval token

async function loadResearchHits(personId) {
  const body = document.getElementById('ext-sources-body');
  if (!body) return;
  try {
    const [sources, hits, consensusResp] = await Promise.all([
      api.researchSources().catch(() => []),
      api.listHits(personId),
      api.researchConsensus(personId).catch(() => ({ consensus: [] })),
    ]);
    body.innerHTML = '';
    renderConsensus(body, consensusResp?.consensus || []);
    renderSourceGrid(body, sources, hits, personId);
    // Offene KI-Analysen prominent anzeigen — sonst "versteckt" der User
    // sie und sieht die nicht-übernommenen Vorschläge nie wieder.
    try {
      const openReviews = await api.listOpenReviews(personId);
      if (openReviews.length) renderOpenReviews(body, openReviews, personId);
    } catch { /* ignore */ }
    renderHitsList(body, hits, personId);
    if (state.role === 'editor') {
      body.appendChild(renderResearchFlowHelp());
      body.appendChild(h('div', { class: 'ext-head', style: 'margin-top: 16px; flex-wrap: wrap; gap: 8px' },
        btnOutline('🔎 Recherche starten', () => scrapeHits(personId)),
        btnOutline('🔗 URL hinzufügen', () => addManualUrl(personId)),
        btnOutline('🧹 Alte Treffer aufräumen', () => cleanupStaleHits(personId), 'subtle'),
      ));
    }
  } catch (e) {
    body.innerHTML = '';
    body.appendChild(h('div', { class: 'meta' }, 'Fehler: ' + e.message));
  }
}

function renderConsensus(parent, consensus) {
  if (!consensus.length) return;
  const box = h('div', { class: 'consensus-box' },
    h('div', { class: 'eyebrow' }, 'Übereinstimmungen (≥ 2 Quellen)'),
    ...consensus.slice(0, 8).map(c => h('div', { class: 'consensus-row' },
      h('span', { class: 'consensus-field' }, consensusFieldLabel(c.field)),
      h('span', { class: 'consensus-value' }, c.value),
      h('span', { class: 'consensus-count' }, `${c.source_count}× ✓`),
      h('span', { class: 'consensus-sources' }, c.sources.join(' · ')),
    )),
  );
  parent.appendChild(box);
}
function consensusFieldLabel(f) {
  const m = { birth: 'Geburt', death: 'Tod', year: 'Jahr', mentioned_year: 'erwähnt', place: 'Ort', birth_death_hint: 'Datum-Hinweis' };
  return m[f] || f;
}

function renderSourceGrid(parent, sources, hits, personId) {
  if (!sources.length) return;
  const counts = {};
  const needsConfigBySource = {};
  for (const hit of hits) {
    // Nur offene Treffer zählen — dismissed/accepted/applied/imported sind
    // schon entschieden und sollen nicht als "offen" im Grid auftauchen.
    if (!hit.status || hit.status === 'pending') {
      counts[hit.source] = (counts[hit.source] || 0) + 1;
    }
    if (hit.payload && hit.payload.needs_config) needsConfigBySource[hit.source] = hit.payload;
  }
  const grid = h('div', { class: 'source-grid' });
  for (const s of sources) {
    const n = counts[s.key] || 0;
    const needsConfig = !!needsConfigBySource[s.key] || (s.note && /braucht\s+[A-Z_]+/.test(s.note));
    let state_;
    if (needsConfig) state_ = 'needs-config';
    else if (n > 0) state_ = 'done';
    else if (s.note) state_ = 'noted';
    else state_ = 'idle';
    const title = s.label + (s.note ? ` · ${s.note}` : '');
    const dotContent = needsConfig ? '🔑' : '';
    const cell = h('button', {
      class: 'source-cell',
      'data-state': state_,
      title,
    },
      h('div', { class: 'source-cell-dot' }, dotContent),
      h('div', { class: 'source-cell-label' }, s.key.toUpperCase()),
      h('div', { class: 'source-cell-count' }, n ? String(n) : '—'),
    );
    cell.onclick = async () => {
      if (needsConfig) {
        const payload = needsConfigBySource[s.key] || {};
        const vars = payload.env_vars ? payload.env_vars.join(', ') : (payload.env_var || (s.note.match(/[A-Z_]+/)?.[0] || 'unbekannt'));
        const docs = payload.docs_url || 'https://brave.com/search/api/';
        alert(`${s.label} ist nicht konfiguriert.\n\nBenötigte Umgebungsvariable(n): ${vars}\n\nTrage die Variable in /srv/projects/stammbaum/.env ein und starte den API-Container neu:\n  docker compose restart api\n\nAnmeldung: ${docs}`);
        return;
      }
      if (state.role !== 'editor') return;
      cell.setAttribute('data-state', 'running');
      try {
        await api.scrapeSource(personId, s.key);
      } catch (e) { /* ignore */ }
      await loadResearchHits(personId);
    };
    grid.appendChild(cell);
  }
  parent.appendChild(h('div', { class: 'source-grid-wrap' },
    h('div', { class: 'eyebrow' }, 'Quellen'),
    grid,
  ));
}

function renderHitsList(parent, hits, personId) {
  if (!hits.length) {
    parent.appendChild(h('div', { class: 'meta', style: 'margin-top: 12px' },
      'Noch keine externen Treffer gespeichert. "Recherche starten" scannt alle verfügbaren Quellen.'));
    return;
  }
  // Trenne pending (offen zu entscheiden) von abgeschlossenen Entscheidungen
  // (accepted/dismissed/applied/imported). Pending oben in Haupt-Liste,
  // abgeschlossene in kollabierbarer "Durchgeführte Recherchen"-Sektion.
  const pending = [];
  const closed  = [];
  for (const hit of hits) {
    const s = hit.status || 'pending';
    if (s === 'pending') pending.push(hit);
    else closed.push(hit);
  }
  if (pending.length) {
    const bySource = {};
    for (const hit of pending) (bySource[hit.source] ||= []).push(hit);
    const wrap = h('div', { class: 'hits-wrap' },
      h('div', { class: 'eyebrow' }, `Treffer (${pending.length})`),
    );
    for (const group of Object.values(bySource)) {
      for (const hit of group) wrap.appendChild(renderHit(hit, personId));
    }
    parent.appendChild(wrap);
  } else {
    parent.appendChild(h('div', { class: 'meta', style: 'margin-top: 12px' },
      `Keine offenen Treffer. ${closed.length} abgeschlossene Entscheidungen unten.`));
  }
  if (closed.length) {
    parent.appendChild(renderClosedHitsSection(closed, personId));
  }
}

function renderClosedHitsSection(closed, personId) {
  const counts = { accepted: 0, dismissed: 0, applied: 0, imported: 0 };
  for (const h2 of closed) counts[h2.status] = (counts[h2.status] || 0) + 1;
  const summary = Object.entries(counts).filter(([, n]) => n > 0)
    .map(([k, n]) => {
      const label = { accepted: '✓ bestätigt', dismissed: '✕ abgelehnt', applied: 'Notiz übernommen', imported: 'importiert' }[k] || k;
      return `${n} ${label}`;
    }).join(' · ');

  const details = h('details', { class: 'closed-hits' });
  const sum = h('summary', { class: 'closed-hits-summary' },
    h('span', {}, `Durchgeführte Recherchen (${closed.length})`),
    h('span', { class: 'closed-hits-meta' }, summary),
  );
  details.appendChild(sum);

  // Nach Status gruppieren, pro Status kompakte Zeile mit Zurücknehmen-Button
  const byStatus = { accepted: [], dismissed: [], applied: [], imported: [] };
  for (const h2 of closed) (byStatus[h2.status] ||= []).push(h2);
  const order = ['accepted', 'dismissed', 'applied', 'imported'];
  const labels = { accepted: '✓ bestätigt', dismissed: '✕ abgelehnt', applied: 'Notiz übernommen', imported: 'als Bild importiert' };
  for (const st of order) {
    const list = byStatus[st] || [];
    if (!list.length) continue;
    const grp = h('div', { class: `closed-hit-group closed-hit-group-${st}` },
      h('div', { class: 'closed-hit-group-title' }, labels[st] + ` (${list.length})`),
    );
    for (const hit of list) grp.appendChild(renderClosedHitRow(hit, personId));
    details.appendChild(grp);
  }
  return details;
}

function renderClosedHitRow(hit, personId) {
  const row = h('div', { class: 'closed-hit-row' },
    h('div', { class: 'closed-hit-src' }, (hit.source || '').toUpperCase()),
    h('div', { class: 'closed-hit-body' },
      h('div', { class: 'closed-hit-title' },
        hit.url
          ? h('a', { href: hit.url, target: '_blank', rel: 'noopener' }, (hit.title || hit.url).slice(0, 100))
          : h('span', {}, (hit.title || '(ohne Titel)').slice(0, 100))
      ),
      hit.snippet ? h('div', { class: 'closed-hit-snippet' }, hit.snippet.slice(0, 180)) : null,
    ),
  );
  if (state.role === 'editor') {
    row.appendChild(h('div', { class: 'closed-hit-actions' },
      btnOutline('Zurücknehmen', async () => {
        await api.applyHit(hit.id, 'reset');
        await loadResearchHits(personId);
      }, 'small'),
    ));
  }
  return row;
}

async function autoApplyReview(personId, review) {
  const s = review.suggestions || {};
  // Alle Buckets AUSSER contradictions (sind Hinweise, keine applicable Fakten)
  const AUTO_APPLY_BUCKETS = [
    'new_persons', 'new_edges', 'new_residences', 'residence_updates',
    'job_updates', 'field_updates', 'new_jobs', 'new_education', 'new_anecdotes',
  ];
  const accepted = {};
  let total = 0;
  for (const bucket of AUTO_APPLY_BUCKETS) {
    const items = s[bucket] || [];
    if (!items.length) continue;
    accepted[bucket] = items.map((_, i) => i);
    total += items.length;
  }
  if (!total) {
    showFlash('KI-Analyse: keine neuen Fakten gefunden.', 'info');
    return;
  }
  try {
    const r = await api.aiReviewApply(review.review_id, accepted);
    const applied = r.applied || total;
    const skipped = (r.skipped || []).length;
    let msg = `${applied} Fakten aus bestätigter Quelle übernommen`;
    if (skipped) msg += ` · ${skipped} als Duplikat übersprungen`;
    if ((s.contradictions || []).length) msg += ` · ${s.contradictions.length} Widersprüche zur Prüfung`;
    showFlash(msg, 'success', review.review_id);
  } catch (e) {
    showFlash('Auto-Apply fehlgeschlagen: ' + (e.message || e) + ' — Modal öffnen zum manuellen Prüfen.', 'error');
    openAiReviewDialogWithData(personId, review);
  }
}

function showFlash(msg, variant = 'info', reviewId = null) {
  const flash = document.createElement('div');
  flash.className = `manual-url-flash flash-${variant}`;
  flash.textContent = msg;
  if (reviewId) {
    const btn = document.createElement('button');
    btn.textContent = 'Details';
    btn.className = 'flash-link-btn';
    btn.onclick = async () => {
      try {
        const full = await api.getReview(reviewId);
        openAiReviewDialogWithData(_aiReview.personId || state.selectedPersonId, {
          review_id: full.id, suggestions: full.suggestions,
          source_hit_title: 'auto-übernommene Quelle',
        });
        flash.remove();
      } catch (e) { alert(e.message); }
    };
    flash.appendChild(btn);
  }
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 10000);
}

function renderOpenReviews(parent, reviews, personId) {
  const box = h('div', { class: 'open-reviews-box' },
    h('div', { class: 'open-reviews-head' },
      h('span', { class: 'eyebrow' }, `Offene KI-Analysen (${reviews.length})`),
      h('span', { class: 'meta' }, 'noch nicht alle Vorschläge übernommen'),
    ),
  );
  for (const r of reviews) {
    const label = r.context_hash?.startsWith('hit:')
      ? `aus bestätigtem Treffer (${r.created_at.slice(0, 10)})`
      : `Dossier-Analyse (${r.created_at.slice(0, 10)})`;
    const row = h('div', { class: 'open-review-row' },
      h('div', { class: 'open-review-label' }, label),
      h('div', { class: 'open-review-status' }, r.status),
      btnOutline('Öffnen', async () => {
        try {
          const full = await api.getReview(r.id);
          openAiReviewDialogWithData(personId, {
            review_id: full.id,
            suggestions: full.suggestions,
            source_hit_title: r.context_hash?.startsWith('hit:') ? 'bestätigter Treffer' : 'Dossier-Analyse',
          });
        } catch (e) { alert('Fehler: ' + e.message); }
      }, 'small'),
    );
    box.appendChild(row);
  }
  parent.appendChild(box);
}

function renderResearchFlowHelp() {
  const details = h('details', { class: 'research-flow-help' });
  details.appendChild(h('summary', {}, 'Wie läuft die Recherche?'));
  details.appendChild(h('ol', { class: 'flow-steps' },
    h('li', {}, h('b', {}, '1. Recherche starten'), ' — scant alle verfügbaren Quellen (Wikipedia, Archive, DNB, VIAF, BArch, Arolsen…). Treffer landen oben als "offen". Quellen mit gestricheltem Rand sind Direkt-Suchlinks ohne Auto-Scrape.'),
    h('li', {}, h('b', {}, '2. Treffer sichten'), ' — pro Treffer: ', h('b', {}, '✓ Bestätigen'), ' (öffnet KI-Analyse der Quelle sofort), ', h('b', {}, 'Notiz'), ' (nur als Quellenlink ins Dossier), oder ', h('b', {}, 'Verwerfen'), ' (Treffer irrelevant).'),
    h('li', {}, h('b', {}, '3. Vorschläge übernehmen'), ' — jede bestätigte Quelle extrahiert via Claude Fakten (Eltern, Berufe, Wohnorte, Ausbildung, Anekdoten). Du bestätigst pro Checkbox welche in die Person übernommen werden.'),
    h('li', {}, h('b', {}, '4. ✨ KI-Update'), ' — holistische Analyse über ', h('i', {}, 'alle'), ' bestätigten Quellen + offene Treffer gleichzeitig. Nützlich wenn mehrere Quellen zusammen Zusammenhänge zeigen.'),
    h('li', {}, h('b', {}, '5. 🧹 Alte Treffer aufräumen'), ' — nach Namenskorrektur: Treffer deren Titel/Snippet den aktuellen Nachnamen nicht mehr enthält werden auto-verworfen.'),
  ));
  return details;
}

async function cleanupStaleHits(personId) {
  const ok = confirm('Alle offenen Treffer prüfen und die automatisch verwerfen, deren Titel/Snippet den aktuellen Nachnamen/Geburtsnamen/Vornamen nicht mehr enthalten? (nützlich nach Namenskorrektur)');
  if (!ok) return;
  try {
    const r = await j(await fetch(`/api/persons/${personId}/research/cleanup-stale`, postJson({})));
    alert(`${r.auto_dismissed || 0} alte Treffer wurden verworfen (sind jetzt in "Durchgeführte Recherchen" sichtbar und mit "Zurücknehmen" reversibel).`);
    await loadResearchHits(personId);
  } catch (e) {
    alert('Fehler: ' + (e.message || e));
  }
}

async function addManualUrl(personId) {
  const url = (prompt('URL einfügen (http[s]://…). Backend scraped die Seite und legt sie als Treffer an. Mit "Bestätigen" wird dann die KI-Analyse der Quelle ausgelöst.') || '').trim();
  if (!url) return;
  try {
    const r = await api.researchAddUrl(personId, url);
    await loadResearchHits(personId);
    const msg = `URL eingefügt: "${r.title}" (${r.markdown_length} Zeichen). In der Trefferliste jetzt mit "✓ Bestätigen" die KI-Analyse starten.`;
    // kleines Flash statt alert
    const flash = document.createElement('div');
    flash.className = 'manual-url-flash';
    flash.textContent = msg;
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 6000);
  } catch (e) {
    alert('URL konnte nicht ergänzt werden: ' + (e.message || e));
  }
}

async function scrapeHits(personId) {
  const body = document.getElementById('ext-sources-body');
  if (!body) return;
  // Pre-flight: warn if any source needs config (user may want to configure first).
  try {
    const sources = await api.researchSources();
    const needConfig = sources.filter(s => s.note && /braucht\s+[A-Z_]+/.test(s.note));
    if (needConfig.length) {
      const labels = needConfig.map(s => s.label).join(', ');
      const ok = confirm(`${needConfig.length} Quellen brauchen noch Konfiguration (${labels}). Diese liefern "Konfiguration fehlt"-Karten.\n\nTrotzdem jetzt alle anderen Quellen durchsuchen?`);
      if (!ok) return;
    }
  } catch { /* ignore pre-flight errors */ }
  const progress = h('div', { class: 'scrape-progress' },
    h('div', { class: 'meta' }, 'Recherche läuft…'),
    h('div', { id: 'scrape-progress-grid', class: 'source-grid progress-grid' }),
  );
  body.insertBefore(progress, body.firstChild);
  let job;
  try {
    const { job_id } = await api.scrape(personId);
    job = job_id;
  } catch (e) {
    progress.remove();
    alert('Konnte Recherche-Job nicht starten: ' + e.message);
    return;
  }
  // Clear previous poll
  if (activeJobPolls.has(personId)) clearInterval(activeJobPolls.get(personId));
  const interval = setInterval(async () => {
    try {
      const info = await api.scrapeJob(job);
      renderProgressGrid(info);
      if (info.status === 'done' || info.status === 'failed' || info.status === 'cancelled') {
        clearInterval(interval);
        activeJobPolls.delete(personId);
        await loadResearchHits(personId);
      }
    } catch (e) {
      clearInterval(interval);
      activeJobPolls.delete(personId);
    }
  }, 2000);
  activeJobPolls.set(personId, interval);
}

function renderProgressGrid(job) {
  const grid = document.getElementById('scrape-progress-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const statuses = job.source_statuses || {};
  for (const key of (job.sources || [])) {
    const s = statuses[key] || { state: 'queued' };
    const cell = h('div', { class: 'source-cell', 'data-state': s.state },
      h('div', { class: 'source-cell-dot' }),
      h('div', { class: 'source-cell-label' }, key.toUpperCase()),
      h('div', { class: 'source-cell-count' }, s.count ? String(s.count) : (s.state === 'running' ? '…' : '—')),
    );
    grid.appendChild(cell);
  }
}

function renderHit(hit, personId) {
  const payload = hit.payload || {};
  const isImage = payload.is_image && payload.image_url;
  if (isImage) return renderImageHit(hit, personId, payload);
  const isDeepLink = !!payload.deep_link;
  const row = h('div', { class: 'hit' + (isDeepLink ? ' hit-deeplink' : ''), 'data-status': hit.status || 'pending' },
    h('div', { class: 'hit-src' },
      (hit.source || '').toUpperCase(),
      isDeepLink ? h('div', { class: 'hit-src-badge', title: 'Direkt-Suchlink (kein automatischer Scrape möglich)' }, '🔗 Direkt-Suche') : null,
    ),
    h('div', { class: 'hit-main' },
      hit.url
        ? h('a', { href: hit.url, target: '_blank', rel: 'noopener', class: 'hit-title' }, hit.title || hit.url)
        : h('div', { class: 'hit-title' }, hit.title || '—'),
      h('div', { class: 'hit-snippet' }, hit.snippet || ''),
      isDeepLink ? null : h('div', { class: 'hit-conf' },
        h('div', { class: 'hit-conf-bar' },
          h('div', { class: 'hit-conf-fill', style: `width:${Math.round((hit.confidence || 0) * 100)}%` }),
        ),
        h('span', {}, Math.round((hit.confidence || 0) * 100) + '%'),
      ),
    ),
    state.role === 'editor' && (hit.status === 'pending' || !hit.status) && isDeepLink ? h('div', { class: 'hit-actions' },
      btnOutline('🔗 Portal öffnen', () => window.open(hit.url, '_blank', 'noopener'), 'small btn-accept'),
      btnOutline('Notiz', async () => { await api.applyHit(hit.id, 'add_source_note'); await loadResearchHits(personId); await reload(); }, 'small'),
      btnOutline('Verwerfen', async () => { await api.applyHit(hit.id, 'dismiss'); await loadResearchHits(personId); }, 'small btn-danger'),
    ) : state.role === 'editor' && (hit.status === 'pending' || !hit.status) ? h('div', { class: 'hit-actions' },
      btnOutline('✓ Bestätigen', async () => {
        const r = await api.applyHit(hit.id, 'accept');
        if (r?.review?.review_id && r.review.suggestions) {
          // Auto-Apply: Nutzer hat die Quelle bestätigt → alle extrahierten
          // Fakten gelten als bestätigt und werden ohne Einzel-Freigabe
          // übernommen. Contradictions ausgenommen (sind Hinweise, keine Fakten).
          await autoApplyReview(personId, r.review);
        }
        await loadResearchHits(personId);
        await reload();
      }, 'small btn-accept'),
      btnOutline('✓ + prüfen', async () => {
        // Alternativer Weg: User will doch pro Checkbox entscheiden.
        const r = await api.applyHit(hit.id, 'accept');
        await loadResearchHits(personId);
        if (r?.review?.review_id && r.review.suggestions) {
          openAiReviewDialogWithData(personId, r.review);
        }
      }, 'small'),
      btnOutline('Notiz', async () => { await api.applyHit(hit.id, 'add_source_note'); await loadResearchHits(personId); await reload(); }, 'small'),
      btnOutline('Verwerfen', async () => { await api.applyHit(hit.id, 'dismiss'); await loadResearchHits(personId); }, 'small btn-danger'),
    ) : state.role === 'editor' && hit.status === 'accepted' ? h('div', { class: 'hit-actions' },
      h('div', { class: 'hit-badge-accepted' }, '✓ bestätigt'),
      btnOutline('Zurücknehmen', async () => { await api.applyHit(hit.id, 'reset'); await loadResearchHits(personId); }, 'small'),
    ) : h('div'),
  );
  return row;
}

function renderImageHit(hit, personId, payload) {
  const row = h('div', { class: 'hit hit-image', 'data-status': hit.status || 'pending' });
  const thumb = h('a', { href: payload.page_url || hit.url, target: '_blank', rel: 'noopener', class: 'hit-image-thumb' },
    h('img', { src: payload.thumb_url || payload.image_url, alt: hit.title || 'Bild', loading: 'lazy', referrerpolicy: 'no-referrer' }),
  );
  const dims = payload.width && payload.height ? ` · ${payload.width}×${payload.height}` : '';
  const info = h('div', { class: 'hit-main' },
    h('div', { class: 'hit-title' }, hit.title || 'Bild'),
    h('div', { class: 'hit-snippet' }, (hit.snippet || '') + dims),
    h('div', { class: 'hit-conf' },
      h('div', { class: 'hit-conf-bar' },
        h('div', { class: 'hit-conf-fill', style: `width:${Math.round((hit.confidence || 0) * 100)}%` }),
      ),
      h('span', {}, Math.round((hit.confidence || 0) * 100) + '%'),
    ),
  );
  const actions = h('div', { class: 'hit-actions' });
  if (state.role === 'editor' && (hit.status === 'pending' || !hit.status)) {
    actions.appendChild(btnOutline('Als Portrait', async (ev) => {
      ev.currentTarget.disabled = true;
      try {
        await api.importResearchImage(hit.id, 'Portrait', true);
        await loadResearchHits(personId);
        await reload();
      } catch (e) { alert('Fehler: ' + e.message); ev.currentTarget.disabled = false; }
    }, 'small btn-accept'));
    actions.appendChild(btnOutline('Übernehmen', async (ev) => {
      const role = prompt('Rolle für dieses Bild (z. B. Foto, Portrait, Nachruf, Urkunde):', 'Foto');
      if (!role) return;
      ev.currentTarget.disabled = true;
      try {
        await api.importResearchImage(hit.id, role, false);
        await loadResearchHits(personId);
        await reload();
      } catch (e) { alert('Fehler: ' + e.message); ev.currentTarget.disabled = false; }
    }, 'small'));
    actions.appendChild(btnOutline('Verwerfen', async () => { await api.applyHit(hit.id, 'dismiss'); await loadResearchHits(personId); }, 'small btn-danger'));
  }
  row.appendChild(h('div', { class: 'hit-src' }, 'BILD'));
  row.appendChild(thumb);
  row.appendChild(info);
  row.appendChild(actions);
  return row;
}

function fmtMarriage(s) {
  const parts = [];
  if (s.since) parts.push(`⚭ ${year(s.since) || fmtDateDisplay(s.since)}`);
  if (s.until) parts.push(`⚮ ${year(s.until) || fmtDateDisplay(s.until)}`);
  return parts.join(' · ');
}

function relationBlock(title, people) {
  if (!people.length) return [];
  return [
    h('div', { class: 'relation', style: 'cursor: default; min-height: unset; padding-top: 12px; padding-bottom: 4px;' },
      h('div'),
      h('div', { class: 'eyebrow', style: 'margin: 0' }, title),
      h('div'),
    ),
    ...people.map(({ p, role }) => {
      const row = h('div', { class: 'relation', 'data-id': p.id },
        h('div', { class: 'avatar' }, initialsOf(p)),
        h('div', {},
          h('div', { class: 'name' }, nameOf(p)),
          h('div', { class: 'dates' }, fmtLifeShort(p)),
        ),
        role ? h('div', { class: 'role' }, role) : h('div'),
      );
      row.onclick = () => select(p.id);
      return row;
    })
  ];
}

function btnOutline(label, onclick, extraClass = '') {
  const b = h('button', { class: `btn-outline ${extraClass}` }, label);
  b.onclick = onclick;
  return b;
}

/* --- Images --------------------------------------------------------- */
async function loadImagesInto(personId, container) {
  try {
    const d = await api.personDetail(personId);
    container.innerHTML = '';
    if (!d.images?.length) {
      container.appendChild(h('div', { class: 'meta' }, 'Noch keine Dokumente verknüpft.'));
      return;
    }
    state.images.set(personId, d.images);
    d.images.forEach((img, idx) => {
      const tile = h('div', { class: 'image-tile', 'data-img': img.id });
      const isPdf = img.mime === 'application/pdf';
      if (isPdf) {
        tile.appendChild(h('div', { class: 'image-pdf' }, '📄 PDF'));
      } else {
        tile.appendChild(h('img', { src: '/api/images/' + img.id, alt: img.caption || img.role || '', loading: 'lazy' }));
      }
      if (img.role) tile.appendChild(h('div', { class: 'image-role' }, img.role));
      if (img.caption) tile.appendChild(h('div', { class: 'image-caption' }, img.caption));
      if (img.role === 'Portrait') tile.classList.add('is-portrait');
      tile.onclick = () => openLightbox(personId, idx);
      if (state.role === 'editor' && !isPdf) {
        const star = h('button', { class: 'image-portrait-btn', 'aria-label': 'als Portrait setzen', title: 'als Portrait setzen' }, img.role === 'Portrait' ? '★' : '☆');
        star.onclick = async (ev) => {
          ev.stopPropagation();
          try {
            await api.setPortrait(personId, img.id);
            await reload();
            const grid = document.getElementById('image-grid-' + personId);
            if (grid) await loadImagesInto(personId, grid);
          } catch (e) { alert('Fehler: ' + e.message); }
        };
        tile.appendChild(star);
        const scissors = h('button', { class: 'image-crop-btn', 'aria-label': 'Zu Portrait zuschneiden', title: 'Zu Portrait zuschneiden' });
        scissors.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" width="14" height="14"><circle cx="6" cy="6" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M20 4L9 15M20 20L9 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
        scissors.onclick = (ev) => {
          ev.stopPropagation();
          openCropDialog(personId, img.id);
        };
        tile.appendChild(scissors);
      }
      if (state.role === 'editor') {
        const rm = h('button', { class: 'image-rm', 'aria-label': 'Verknüpfung lösen', title: 'Verknüpfung lösen' }, '×');
        rm.onclick = async (ev) => {
          ev.stopPropagation();
          if (!confirm('Verknüpfung zu dieser Person entfernen? (Bild bleibt an anderen Personen bestehen.)')) return;
          try {
            await api.unlinkImage(personId, img.id);
            await loadImagesInto(personId, container);
          } catch (e) { alert('Fehler: ' + e.message); }
        };
        tile.appendChild(rm);
      }
      container.appendChild(tile);
    });
  } catch (e) {
    container.innerHTML = '';
    container.appendChild(h('div', { class: 'meta' }, 'Fehler: ' + e.message));
  }
}

function openImageUpload(personId) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*,application/pdf';
  input.multiple = true;
  input.onchange = async () => {
    const files = Array.from(input.files || []);
    if (!files.length) return;
    const caption = files.length === 1
      ? prompt(`Beschreibung für "${files[0].name}" (optional):`, files[0].name) ?? ''
      : '';
    const role = prompt('Art (Foto, Portrait, Heiratsurkunde, Geburtsurkunde, Sterbeurkunde, Dokument):', 'Foto') ?? 'Foto';
    const grid = document.getElementById('image-grid-' + personId);
    for (const file of files) {
      try {
        const cap = files.length === 1 ? caption : file.name;
        const img = await api.uploadImage(file, cap);
        await api.linkImage(personId, img.id, role || 'Foto');
        if (role === 'Portrait') {
          await api.setPortrait(personId, img.id);
        }
      } catch (e) {
        alert(`Upload fehlgeschlagen (${file.name}): ${e.message}`);
      }
    }
    if (grid) await loadImagesInto(personId, grid);
    await reload();
  };
  input.click();
}

/* --- Lightbox ------------------------------------------------------- */
// Two views: "fit" shows the whole attachment inside the window, a click
// switches to the real pixel size with scrollbars, the next click goes back.
const lb = { personId: null, idx: 0, full: false };

function openLightbox(personId, idx) {
  const images = state.images.get(personId) || [];
  if (!images.length) return;
  lb.personId = personId;
  lb.idx = idx;
  showLightbox();
  document.getElementById('lightbox').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  document.getElementById('lightbox').hidden = true;
  document.body.style.overflow = '';
}
function setLightboxFull(full) {
  const stage = document.getElementById('lightbox-stage');
  lb.full = full;
  stage.classList.toggle('zoomed', full);
  if (!full) { stage.scrollLeft = 0; stage.scrollTop = 0; }
}
// Whether the real size is larger than what the fitted view shows.
function lightboxCanZoom() {
  const img = document.getElementById('lightbox-img');
  if (!img.naturalWidth) return false;
  if (lb.full) return true;
  return img.naturalWidth > img.clientWidth + 1 || img.naturalHeight > img.clientHeight + 1;
}
function updateLightboxZoomable() {
  document.getElementById('lightbox-stage').classList.toggle('zoomable', lightboxCanZoom());
}
function showLightbox() {
  const images = state.images.get(lb.personId) || [];
  const img = images[lb.idx];
  if (!img) return;
  const el = document.getElementById('lightbox-img');
  setLightboxFull(false);
  document.getElementById('lightbox-stage').classList.remove('zoomable');
  el.onload = updateLightboxZoomable;
  el.src = '/api/images/' + img.id;
  el.alt = img.caption || img.role || '';
  document.getElementById('lightbox-caption').textContent = [img.role, img.caption].filter(Boolean).join(' · ');
  document.getElementById('lightbox-prev').style.visibility = lb.idx > 0 ? 'visible' : 'hidden';
  document.getElementById('lightbox-next').style.visibility = lb.idx < images.length - 1 ? 'visible' : 'hidden';
}
function toggleLightboxZoom(ev) {
  const stage = document.getElementById('lightbox-stage');
  const img = document.getElementById('lightbox-img');
  if (lb.full) { setLightboxFull(false); updateLightboxZoomable(); return; }
  if (!lightboxCanZoom()) return;
  // Remember which point of the picture was clicked, then scroll so that the
  // same point lies under the pointer in the real-size view.
  const before = img.getBoundingClientRect();
  const fx = Math.min(1, Math.max(0, (ev.clientX - before.left) / before.width));
  const fy = Math.min(1, Math.max(0, (ev.clientY - before.top) / before.height));
  setLightboxFull(true);
  const after = img.getBoundingClientRect();
  stage.scrollLeft += after.left + fx * after.width - ev.clientX;
  stage.scrollTop += after.top + fy * after.height - ev.clientY;
}

/* --- AI Research ---------------------------------------------------- */
async function loadLatestResearch(personId) {
  const container = document.getElementById('ai-latest');
  if (!container) return;
  container.innerHTML = '';
  container.appendChild(h('div', { class: 'meta' }, 'Lade…'));
  try {
    const r = await api.latestResearch(personId);
    if (!r) {
      container.innerHTML = '';
      if (state.role === 'editor') {
        const b = btnOutline('🤖 KI-Research starten', () => runResearch(personId));
        container.appendChild(h('div', { class: 'meta', style: 'margin-bottom:12px' }, 'Noch keine KI-Recherche.'));
        container.appendChild(b);
      } else {
        container.appendChild(h('div', { class: 'meta' }, 'Keine KI-Recherche vorhanden.'));
      }
      return;
    }
    renderAiRun(container, personId, r);
  } catch (e) {
    container.innerHTML = '';
    container.appendChild(h('div', { class: 'meta' }, 'Fehler: ' + e.message));
  }
}

function renderAiRun(container, personId, r) {
  container.innerHTML = '';
  const run = h('div', { class: 'ai-run' });
  const data = r.data || r;
  const whenDate = fmtDate(r.completed_at || r.created_at);
  run.appendChild(h('div', { class: 'ai-run-head' },
    h('div', { class: 'model' }, r.model || 'Claude'),
    h('div', { class: 'when' }, 'Letzte Recherche · ' + whenDate),
  ));

  if (data.updates?.length) {
    run.appendChild(h('div', { class: 'ai-section-title' }, 'Neue Hinweise zu bekannten Personen'));
    for (const u of data.updates) {
      run.appendChild(h('div', { class: 'ai-update' },
        h('div', { class: 'target' }, u.name || ''),
        h('div', {},
          h('span', { class: 'field-key' }, u.feld || ''),
          h('span', { class: 'field-val' }, u.wert || ''),
        ),
        u.quellenhinweis ? h('div', { class: 'ai-sugg-src' }, u.quellenhinweis) : null,
      ));
    }
  }

  if (data.eltern?.length) {
    run.appendChild(h('div', { class: 'ai-section-title' }, 'Vorgeschlagene Eltern'));
    for (const p of data.eltern) run.appendChild(renderSuggestedPerson(p));
  }

  if (data.geschwister?.length) {
    run.appendChild(h('div', { class: 'ai-section-title' }, 'Vorgeschlagene Geschwister'));
    for (const p of data.geschwister) run.appendChild(renderSuggestedPerson(p));
  }

  if (data.hypothesen?.length) {
    run.appendChild(h('div', { class: 'ai-section-title' }, 'Hypothesen'));
    const ul = h('ul', { class: 'ai-list' });
    for (const hp of data.hypothesen) ul.appendChild(h('li', {}, hp));
    run.appendChild(ul);
  }
  if (data.quellen_vorschlag?.length) {
    run.appendChild(h('div', { class: 'ai-section-title' }, 'Quellen-Vorschläge'));
    const ul = h('ul', { class: 'ai-list' });
    for (const q of data.quellen_vorschlag) ul.appendChild(h('li', {}, q));
    run.appendChild(ul);
  }

  container.appendChild(run);

  if (state.role === 'editor') {
    const b = btnOutline('🔄 Erneut recherchieren', () => runResearch(personId));
    container.appendChild(h('div', { style: 'margin-top: 12px' }, b));
  }
}

function renderSuggestedPerson(s) {
  const sugg = h('div', { class: 'ai-sugg' },
    h('div', {},
      h('div', { class: 'ai-sugg-name' }, s.name || '?'),
      h('div', { class: 'ai-sugg-info' }, [
        s.rolle,
        s.geburt && s.geburt !== '?' ? '* ' + s.geburt : null,
        s.sterbe && s.sterbe !== '?' ? '✝ ' + s.sterbe : null,
        s.ort,
      ].filter(Boolean).join(' · ')),
      s.quellenhinweis ? h('div', { class: 'ai-sugg-src' }, s.quellenhinweis) : null,
    ),
    state.role === 'editor'
      ? btnOutline('+ Übernehmen', () => createPersonFromSuggestion(s))
      : h('div'),
  );
  return sugg;
}

async function runResearch(id) {
  const container = document.getElementById('ai-latest');
  container.innerHTML = '';
  container.appendChild(h('div', { class: 'meta' }, 'Claude denkt nach…'));
  try {
    await api.research(id);
    await loadLatestResearch(id);
  } catch (e) {
    container.innerHTML = '';
    container.appendChild(h('div', { class: 'meta' }, 'Fehler: ' + e.message));
  }
}

async function createPersonFromSuggestion(s) {
  const names = (s.name || '').split(/\s+/);
  const surname = names.pop() || '';
  const given_name = names.join(' ') || '';
  const data = { given_name, surname, birth_date: s.geburt && s.geburt !== '?' ? s.geburt : '', birth_place: s.ort || '', notes: s.quellenhinweis || '' };
  try {
    const created = await api.create(data);
    const parentOrSibling = (s.rolle || '').toLowerCase();
    if (parentOrSibling.includes('vater') || parentOrSibling.includes('mutter') || parentOrSibling === 'eltern') {
      await api.createEdge({ from_id: created.id, to_id: state.selected, type: 'parent' });
    } else if (parentOrSibling.includes('geschwister') || parentOrSibling.includes('bruder') || parentOrSibling.includes('schwester')) {
      const myParents = state.edges.filter(e => e.type === 'parent' && e.to_id === state.selected).map(e => e.from_id);
      for (const pid of myParents) {
        try { await api.createEdge({ from_id: pid, to_id: created.id, type: 'parent' }); }
        catch (_) {}
      }
    }
    await reload();
  } catch (e) { alert('Fehler: ' + e.message); }
}

/* --- Dialogs -------------------------------------------------------- */
function openPersonDialog(p = null) {
  const dlg = document.getElementById('person-dialog');
  const form = document.getElementById('person-form');
  document.getElementById('person-dialog-title').textContent = p ? 'Person bearbeiten' : 'Neue Person';
  for (const f of form.elements) {
    if (!f.name) continue;
    const raw = p?.[f.name] ?? '';
    // Preload existing ISO dates in German display form so the user doesn't see 1941-07-21.
    f.value = /date|_at$/i.test(f.name) ? fmtDateDisplay(raw) : raw;
  }
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    for (const [k, v] of Object.entries(data)) {
      if (/date|_at$/i.test(k) && !k.endsWith('_precision')) {
        // Auto-detect precision from freetext ("ca. 1920" → APPROXIMATE etc.)
        const det = detectDatePrecision(v);
        data[k] = det.date ? toIsoDate(det.date) : null;
        // Only overwrite precision if user didn't pick one explicitly
        const pk = k + '_precision';
        if (!data[pk] || data[pk] === 'EXACT') data[pk] = det.precision;
      }
    }
    try {
      if (p) await api.update(p.id, data);
      else {
        const created = await api.create(data);
        state.selected = created.id;
      }
      dlg.close();
      await reload();
    } catch (e) { alert('Fehler: ' + e.message); }
  };
  wireDateInputs(form);
  dlg.showModal();
}

function openEdgeDialog(existing = null) {
  const dlg = document.getElementById('edge-dialog');
  const form = document.getElementById('edge-form');
  const title = document.getElementById('edge-dialog-title');
  const extra = document.getElementById('edge-spouse-extra');
  const isEdit = !!existing;
  title.textContent = isEdit ? 'Beziehung bearbeiten' : 'Beziehung anlegen';
  const opts = state.persons.map(p => `<option value="${p.id}">${escapeHtml(nameOf(p))}</option>`).join('');
  form.from_id.innerHTML = opts;
  form.to_id.innerHTML = opts;
  if (isEdit) {
    form.type.value = existing.type;
    form.type.disabled = true;
    form.from_id.value = existing.from_id;
    form.from_id.disabled = true;
    form.to_id.value = existing.to_id;
    form.to_id.disabled = true;
    if (form.status) form.status.value = existing.status || 'married';
    if (form.since)  form.since.value  = fmtDateDisplay(existing.since) || '';
    if (form.until)  form.until.value  = fmtDateDisplay(existing.until) || '';
  } else {
    form.type.disabled = false;
    form.from_id.disabled = false;
    form.to_id.disabled = false;
    if (state.selected) form.from_id.value = state.selected;
    if (form.status) form.status.value = 'married';
    if (form.since)  form.since.value  = '';
    if (form.until)  form.until.value  = '';
  }
  function syncExtra() { extra.hidden = form.type.value !== 'spouse'; }
  syncExtra();
  form.type.onchange = syncExtra;
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    for (const [k, v] of Object.entries(data)) {
      if (/since|until/i.test(k)) data[k] = toIsoDate(v);
    }
    try {
      if (isEdit) {
        // Only mutate status/since/until on existing edges — endpoints restrict others.
        const patch = {};
        if (existing.type === 'spouse') {
          patch.status = data.status || null;
          patch.since = data.since || null;
          patch.until = data.until || null;
        } else {
          patch.since = data.since || null;
          patch.until = data.until || null;
        }
        await api.updateEdge(existing.id, patch);
      } else {
        // Strip undefined status for parent edges.
        if (data.type !== 'spouse') { delete data.status; delete data.since; delete data.until; }
        await api.createEdge(data);
      }
      dlg.close();
      await reload();
    } catch (e) { alert('Fehler: ' + e.message); }
  };
  wireDateInputs(form);
  dlg.showModal();
}

function findSpouseEdge(a, b) {
  return state.edges.find(e =>
    e.type === 'spouse' &&
    ((e.from_id === a && e.to_id === b) || (e.from_id === b && e.to_id === a))
  );
}

function openImportDialog() {
  const dlg = document.getElementById('import-dialog');
  const form = document.getElementById('import-form');
  const status = document.getElementById('import-status');
  status.hidden = true;
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const file = form.file.files?.[0];
    if (!file) return;
    status.textContent = 'Importiere…'; status.hidden = false;
    try {
      const r = await api.importGedcom(file);
      status.textContent = `${r.imported_persons} Personen, ${r.imported_edges} Beziehungen importiert.`;
      await reload();
      setTimeout(() => dlg.close(), 1800);
    } catch (e) {
      status.className = 'banner banner-err';
      status.textContent = 'Fehler: ' + e.message;
    }
  };
  dlg.showModal();
}

/* --- Mobile drawer -------------------------------------------------- */
function openDrawer(which) {
  document.getElementById('drawer-backdrop').hidden = false;
  if (which === 'list') document.querySelector('.pane-list').classList.add('open');
  if (which === 'detail') document.querySelector('.pane-detail').classList.add('open');
}
function closeDrawers() {
  document.getElementById('drawer-backdrop').hidden = true;
  document.querySelector('.pane-list')?.classList.remove('open');
  document.querySelector('.pane-detail')?.classList.remove('open');
}

/* --- Keyboard ------------------------------------------------------- */
function setupKeyboard() {
  document.addEventListener('keydown', (ev) => {
    if (ev.target.matches('input, textarea, select')) return;
    if (ev.key === '/') { ev.preventDefault(); document.getElementById('search').focus(); }
    else if (ev.key === 'n' && state.role === 'editor') { ev.preventDefault(); openPersonDialog(); }
    else if (ev.key === 'e' && state.role === 'editor') { ev.preventDefault(); openEdgeDialog(); }
    else if (ev.key === '?') { ev.preventDefault(); document.getElementById('help-dialog').showModal(); }
    else if (ev.key === 't') { ev.preventDefault(); toggleTheme(); }
    else if (ev.key === '+' || ev.key === '=') { zoomBy(1.3); }
    else if (ev.key === '-') { zoomBy(1/1.3); }
    else if (ev.key === '0') { fitTree(); }
    else if (ev.key === 'Escape') {
      if (!document.getElementById('lightbox').hidden) closeLightbox();
      else closeDrawers();
    }
    else if (ev.key === 'ArrowLeft' && !document.getElementById('lightbox').hidden) { if (lb.idx > 0) { lb.idx--; showLightbox(); } }
    else if (ev.key === 'ArrowRight' && !document.getElementById('lightbox').hidden) {
      const imgs = state.images.get(lb.personId) || [];
      if (lb.idx < imgs.length - 1) { lb.idx++; showLightbox(); }
    }
  });
}

/* --- Boot ----------------------------------------------------------- */
function wireUp() {
  document.addEventListener('click', (ev) => {
    if (ev.target.matches('[data-close]')) ev.target.closest('dialog')?.close();
  });
  document.getElementById('btn-add-person').onclick = () => openPersonDialog();
  document.getElementById('btn-add-edge').onclick = () => openEdgeDialog();
  document.getElementById('btn-import-gedcom').onclick = () => openImportDialog();
  document.getElementById('btn-logout').onclick = () => logout();
  document.getElementById('btn-theme').onclick = () => toggleTheme();
  document.getElementById('btn-help').onclick = () => document.getElementById('help-dialog').showModal();
  document.getElementById('search').oninput = (ev) => { state.filter = ev.target.value; renderList(); };
  document.getElementById('btn-search-mobile').onclick = () => openDrawer('list');
  document.getElementById('fab-list').onclick = () => openDrawer('list');
  document.getElementById('drawer-backdrop').onclick = () => closeDrawers();

  // Lightbox
  document.getElementById('lightbox-close').onclick = closeLightbox;
  document.getElementById('lightbox-stage').onclick = toggleLightboxZoom;
  document.getElementById('lightbox-prev').onclick = () => { if (lb.idx > 0) { lb.idx--; showLightbox(); } };
  document.getElementById('lightbox-next').onclick = () => {
    const imgs = state.images.get(lb.personId) || [];
    if (lb.idx < imgs.length - 1) { lb.idx++; showLightbox(); }
  };

  window.addEventListener('resize', () => renderTree());

  setupPanZoom();
  setupKeyboard();
}

/* --- Portrait Crop Dialog ------------------------------------------ */
// State during open dialog
const _crop = {
  personId: null, imageId: null, natW: 0, natH: 0,
  // Relative to stage: box.x, box.y, box.size (in stage pixels)
  stageW: 0, stageH: 0,
  // crop region in NORMALIZED image coords (0..1, w.r.t. min(W,H) for size)
  rx: 0.25, ry: 0.25, rsize: 0.5,
  mode: null, // 'move' | 'tl' | 'tr' | 'bl' | 'br'
  startPx: null, startBox: null,
};

async function openCropDialog(personId, imageId) {
  const dlg = document.getElementById('crop-dialog');
  const img = document.getElementById('crop-img');
  _crop.personId = personId;
  _crop.imageId = imageId;
  _crop.rotate = 0;
  _rawImgCache = null;
  // Default: centered 60% of min side
  _crop.rsize = 0.6;
  _crop.rx = (1 - _crop.rsize) / 2;
  _crop.ry = (1 - _crop.rsize) / 2;
  const url = '/api/images/' + imageId + '?t=' + Date.now();
  img.dataset.rawSrc = url;
  img.src = ''; // wird gleich via applyRotation gesetzt (Canvas-render)
  _crop.mode = null;
  wireCropHandlers();
  dlg.showModal();
  // Lade raw und rendere initial (rotation=0)
  applyRotation();
}

// Render rotated version of the raw image into #crop-img via offscreen canvas.
// Vorteile: Coords bleiben einfach (immer in natW×natH des angezeigten Bildes).
let _rawImgCache = null;
function applyRotation() {
  const r = _crop.rotate || 0;
  const img = document.getElementById('crop-img');
  // Ensure raw image loaded in cache
  if (!_rawImgCache || _rawImgCache.src !== img.dataset.rawSrc) {
    const raw = new Image();
    raw.crossOrigin = 'anonymous';
    raw.onload = () => {
      _rawImgCache = raw;
      renderRotated();
    };
    raw.src = img.dataset.rawSrc || img.src;
    img.dataset.rawSrc = raw.src;
    return;
  }
  renderRotated();

  function renderRotated() {
    const raw = _rawImgCache;
    const rW = raw.naturalWidth, rH = raw.naturalHeight;
    const outW = (r === 90 || r === 270) ? rH : rW;
    const outH = (r === 90 || r === 270) ? rW : rH;
    const canvas = document.createElement('canvas');
    canvas.width = outW; canvas.height = outH;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate(r * Math.PI / 180);
    ctx.drawImage(raw, -rW / 2, -rH / 2);
    ctx.restore();
    img.onload = () => {
      _crop.natW = img.naturalWidth;
      _crop.natH = img.naturalHeight;
      _crop.rsize = Math.min(0.6, _crop.rsize || 0.6);
      _crop.rx = (1 - _crop.rsize) / 2;
      _crop.ry = (1 - _crop.rsize) / 2;
      updateCropLayout();
    };
    img.src = canvas.toDataURL('image/jpeg', 0.9);
  }
}

function updateCropLayout() {
  const stage = document.getElementById('crop-stage');
  const img = document.getElementById('crop-img');
  const rect = img.getBoundingClientRect();
  // Stage dimensions = displayed image size
  _crop.stageW = rect.width;
  _crop.stageH = rect.height;
  const box = document.getElementById('crop-box');
  // Convert normalized coords → stage px
  // Note: _crop.rsize is relative to min(natW, natH). We want same displayed proportion.
  // Displayed scale factor: display_min / nat_min
  const scaleW = _crop.stageW / _crop.natW;
  const scaleH = _crop.stageH / _crop.natH;
  // image aspect preserved so scaleW === scaleH
  const scale = scaleW;
  const sidePxNat = _crop.rsize * Math.min(_crop.natW, _crop.natH);
  const sidePx = sidePxNat * scale;
  const leftPx = _crop.rx * _crop.natW * scale;
  const topPx = _crop.ry * _crop.natH * scale;
  box.style.left = leftPx + 'px';
  box.style.top = topPx + 'px';
  box.style.width = sidePx + 'px';
  box.style.height = sidePx + 'px';
  renderCropPreview();
  const info = document.getElementById('crop-info');
  info.textContent = `${Math.round(sidePxNat)}×${Math.round(sidePxNat)} px aus ${_crop.natW}×${_crop.natH}`;
}

function renderCropPreview() {
  const canvas = document.getElementById('crop-preview');
  const img = document.getElementById('crop-img');
  if (!_crop.natW || !_crop.natH) return;
  // img ist bereits rotierte Version (siehe applyRotation). Simple Ausschnitt.
  const sidePxNat = _crop.rsize * Math.min(_crop.natW, _crop.natH);
  const leftPx = _crop.rx * _crop.natW;
  const topPx = _crop.ry * _crop.natH;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 300, 300);
  try {
    ctx.drawImage(img, leftPx, topPx, sidePxNat, sidePxNat, 0, 0, 300, 300);
  } catch (_) { /* image not yet loaded */ }
}

function clampCrop() {
  if (_crop.rsize > 1) _crop.rsize = 1;
  if (_crop.rsize < 0.05) _crop.rsize = 0.05;
  // Compute allowed max x/y so square stays in image
  // Square side in natural px = rsize * min(W,H)
  const sidePxNat = _crop.rsize * Math.min(_crop.natW, _crop.natH);
  const maxX = (_crop.natW - sidePxNat) / _crop.natW;
  const maxY = (_crop.natH - sidePxNat) / _crop.natH;
  if (_crop.rx < 0) _crop.rx = 0;
  if (_crop.ry < 0) _crop.ry = 0;
  if (_crop.rx > maxX) _crop.rx = maxX;
  if (_crop.ry > maxY) _crop.ry = maxY;
}

let _cropHandlersWired = false;
function wireCropHandlers() {
  if (_cropHandlersWired) return;
  _cropHandlersWired = true;
  const stage = document.getElementById('crop-stage');
  const box = document.getElementById('crop-box');

  const onDown = (ev) => {
    const target = ev.target;
    const handle = target.closest('.crop-handle');
    const inBox = target.closest('#crop-box');
    if (!handle && !inBox) return;
    ev.preventDefault();
    _crop.mode = handle ? handle.getAttribute('data-corner') : 'move';
    _crop.startPx = { x: ev.clientX, y: ev.clientY };
    _crop.startBox = { rx: _crop.rx, ry: _crop.ry, rsize: _crop.rsize };
    stage.setPointerCapture(ev.pointerId);
  };
  const onMove = (ev) => {
    if (!_crop.mode) return;
    ev.preventDefault();
    const scale = _crop.stageW / _crop.natW; // stage px per natural px
    const dxNat = (ev.clientX - _crop.startPx.x) / scale;
    const dyNat = (ev.clientY - _crop.startPx.y) / scale;
    const minSide = Math.min(_crop.natW, _crop.natH);
    const startSidePx = _crop.startBox.rsize * minSide;
    if (_crop.mode === 'move') {
      _crop.rx = _crop.startBox.rx + dxNat / _crop.natW;
      _crop.ry = _crop.startBox.ry + dyNat / _crop.natH;
    } else {
      // Resize: aspect-locked. Use max of |dx|,|dy| scaled, direction depends on corner.
      let delta = 0;
      switch (_crop.mode) {
        case 'tl': delta = -(dxNat + dyNat) / 2; break;
        case 'tr': delta = (dxNat - dyNat) / 2; break;
        case 'bl': delta = (-dxNat + dyNat) / 2; break;
        case 'br': delta = (dxNat + dyNat) / 2; break;
      }
      const newSidePx = Math.max(minSide * 0.05, startSidePx + delta);
      _crop.rsize = newSidePx / minSide;
      // Anchor opposite corner, so adjust rx/ry
      const sideDelta = newSidePx - startSidePx;
      switch (_crop.mode) {
        case 'tl': _crop.rx = _crop.startBox.rx - sideDelta / _crop.natW;  _crop.ry = _crop.startBox.ry - sideDelta / _crop.natH;  break;
        case 'tr': _crop.ry = _crop.startBox.ry - sideDelta / _crop.natH; break;
        case 'bl': _crop.rx = _crop.startBox.rx - sideDelta / _crop.natW; break;
        case 'br': /* bottom-right: top-left anchor stays */ break;
      }
    }
    clampCrop();
    updateCropLayout();
  };
  const onUp = (ev) => {
    _crop.mode = null;
    try { stage.releasePointerCapture(ev.pointerId); } catch (_) {}
  };
  stage.addEventListener('pointerdown', onDown);
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerup', onUp);
  stage.addEventListener('pointercancel', onUp);

  document.getElementById('crop-cancel').onclick = () => document.getElementById('crop-dialog').close();
  document.getElementById('crop-rotate-cw').onclick = () => {
    _crop.rotate = ((_crop.rotate || 0) + 90) % 360;
    applyRotation();
  };
  document.getElementById('crop-rotate-ccw').onclick = () => {
    _crop.rotate = ((_crop.rotate || 0) + 270) % 360;
    applyRotation();
  };
  document.getElementById('crop-save').onclick = async (ev) => {
    ev.preventDefault();
    const btn = ev.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Speichere…';
    try {
      await api.cropPortrait(_crop.personId, _crop.imageId, _crop.rx, _crop.ry, _crop.rsize, _crop.rotate || 0);
      document.getElementById('crop-dialog').close();
      await reload();
      renderDetail();
    } catch (e) {
      alert('Fehler beim Speichern: ' + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Als Portrait speichern';
    }
  };
  window.addEventListener('resize', () => {
    const dlg = document.getElementById('crop-dialog');
    if (dlg?.open) updateCropLayout();
  });
}

(async function boot() {
  initTheme();
  wireUp();
  try {
    const me = await api.me();
    if (!me) { applyRole(); openLoginDialog(); return; }
    state.role = me.role;
    applyRole();
    await reload();
  } catch (e) {
    console.error(e);
    openLoginDialog();
  }
})();

/* --- KI-Update Dialog ------------------------------------------------- */
const _aiReview = { reviewId: null, suggestions: null, personId: null };

// Prefetched variante: wird nach „Bestätigen eines Treffers" aufgerufen, der
// Server hat die Hit-fokussierte Analyse schon mitgeschickt.
function openAiReviewDialogWithData(personId, review) {
  const dlg = document.getElementById('ai-review-dialog');
  const body = document.getElementById('ai-review-body');
  const applyBtn = document.getElementById('ai-review-apply');
  _aiReview.reviewId = review.review_id;
  _aiReview.suggestions = review.suggestions;
  _aiReview.personId = personId;
  wireAiReviewHandlers();
  dlg.showModal();
  body.innerHTML = '';
  const title = h('div', { class: 'ai-hit-source-header' },
    `Analyse der bestätigten Quelle: ${review.source_hit_title || review.source_hit_id || ''}`);
  body.appendChild(title);
  renderAiReviewSuggestions(review.suggestions);
  applyBtn.disabled = false;
}

async function openAiReviewDialog(personId) {
  const dlg = document.getElementById('ai-review-dialog');
  const body = document.getElementById('ai-review-body');
  const applyBtn = document.getElementById('ai-review-apply');
  _aiReview.reviewId = null;
  _aiReview.suggestions = null;
  _aiReview.personId = personId;
  applyBtn.disabled = true;
  body.innerHTML = '<div class="ai-loading"><span class="ai-spinner"></span> Analysiere… (5–20 Sek)</div>';
  wireAiReviewHandlers();
  dlg.showModal();
  try {
    const result = await api.aiReview(personId);
    _aiReview.reviewId = result.review_id;
    _aiReview.suggestions = result.suggestions;
    if (result.unchanged) {
      // Kontext unverändert seit letztem Review → verwendet cached suggestions
      body.innerHTML = '';
      body.insertAdjacentHTML('afterbegin',
        '<div class="ai-unchanged">⟳ Daten seit letztem KI-Update unverändert — gespeicherte Vorschläge werden gezeigt (kein neuer Claude-Call).</div>');
      renderAiReviewSuggestions(result.suggestions);
    } else {
      renderAiReviewSuggestions(result.suggestions);
    }
    applyBtn.disabled = false;
  } catch (e) {
    body.innerHTML = `<div class="ai-error">Fehler: ${escapeHtml(e.message || String(e))}</div>`;
  }
}

const AI_BUCKETS = [
  { key: 'new_persons',       title: 'Neue Personen',          empty: 'Keine neuen Personen erkannt.' },
  { key: 'new_edges',         title: 'Neue Beziehungen',       empty: 'Keine neuen Beziehungen erkannt.' },
  { key: 'new_residences',    title: 'Neue Wohnorte',          empty: 'Keine neuen Wohnorte erkannt.' },
  { key: 'new_jobs',          title: 'Neue Berufsstationen',   empty: 'Keine neuen Berufsstationen.' },
  { key: 'new_education',     title: 'Neue Ausbildung',        empty: 'Keine neuen Ausbildungs-Einträge.' },
  { key: 'new_anecdotes',     title: 'Neue Anekdoten',         empty: 'Keine neuen Anekdoten.' },
  { key: 'residence_updates', title: 'Wohnort-Ergänzungen',    empty: 'Keine Wohnort-Ergänzungen.' },
  { key: 'job_updates',       title: 'Beruf-Ergänzungen',      empty: 'Keine Beruf-Ergänzungen.' },
  { key: 'field_updates',     title: 'Feld-Normalisierungen',  empty: 'Keine Feld-Vorschläge.' },
  { key: 'contradictions',    title: 'Widersprüche (nur Info)', empty: 'Keine Widersprüche.' },
];

function renderAiReviewSuggestions(s) {
  const body = document.getElementById('ai-review-body');
  body.innerHTML = '';
  let totalCount = 0;
  for (const b of AI_BUCKETS) {
    const items = Array.isArray(s[b.key]) ? s[b.key] : [];
    const section = h('div', { class: 'ai-section', 'data-bucket': b.key });
    section.appendChild(h('h3', { class: 'ai-section-title' }, `${b.title} (${items.length})`));
    if (!items.length) {
      section.appendChild(h('div', { class: 'ai-empty' }, b.empty));
    } else {
      const list = h('div', { class: 'ai-list' });
      items.forEach((item, idx) => {
        const row = h('label', { class: 'ai-row' });
        const checkbox = h('input', { type: 'checkbox', 'data-bucket': b.key, 'data-idx': String(idx) });
        if (b.key !== 'contradictions') checkbox.checked = true;
        else checkbox.disabled = true;
        row.appendChild(checkbox);
        row.appendChild(renderAiItem(b.key, item));
        list.appendChild(row);
        totalCount++;
      });
      section.appendChild(list);
    }
    body.appendChild(section);
  }
  if (totalCount === 0) {
    body.insertAdjacentHTML('afterbegin', '<div class="ai-empty-all">Keine Vorschläge — die Daten sind sauber.</div>');
  }
}

function renderAiItem(bucket, item) {
  const wrap = h('div', { class: 'ai-item' });
  const hint = item.source_hint || item.note || '';
  if (bucket === 'new_persons') {
    const nm = [item.given_name, item.surname].filter(Boolean).join(' ');
    const dates = [item.birth_date && `*${item.birth_date}`, item.death_date && `†${item.death_date}`].filter(Boolean).join(', ');
    wrap.appendChild(h('div', { class: 'ai-title' }, nm + (item.birth_name ? ` (geb. ${item.birth_name})` : '')));
    wrap.appendChild(h('div', { class: 'ai-sub' }, [dates, item.birth_place, item.gender].filter(Boolean).join(' · ')));
  } else if (bucket === 'new_edges') {
    const type = item.type === 'parent' ? 'Eltern-Kind' : `Ehe (${item.status || 'married'})`;
    const to = item.to_person_id ? '→ ID ' + item.to_person_id.slice(0, 8) :
      (item.to_hint ? '→ ' + ([item.to_hint.given_name, item.to_hint.surname].filter(Boolean).join(' ')) : '');
    wrap.appendChild(h('div', { class: 'ai-title' }, `${type} ${to}`));
  } else if (bucket === 'new_residences') {
    const parts = [item.street, item.postal_code, item.city, item.district && `(${item.district})`].filter(Boolean).join(' ');
    wrap.appendChild(h('div', { class: 'ai-title' }, parts || item.place || 'Wohnort'));
    wrap.appendChild(h('div', { class: 'ai-sub' }, [item.region, item.country].filter(Boolean).join(' · ')));
  } else if (bucket === 'new_jobs') {
    const title = [item.title, item.employer && `bei ${item.employer}`].filter(Boolean).join(' ');
    wrap.appendChild(h('div', { class: 'ai-title' }, title || 'Berufsstation'));
    wrap.appendChild(h('div', { class: 'ai-sub' }, [item.place, [item.start_date, item.end_date].filter(Boolean).join(' – ')].filter(Boolean).join(' · ')));
  } else if (bucket === 'new_education') {
    const title = [item.institution, item.field && `· ${item.field}`, item.degree && `(${item.degree})`].filter(Boolean).join(' ');
    wrap.appendChild(h('div', { class: 'ai-title' }, title || 'Ausbildung'));
    wrap.appendChild(h('div', { class: 'ai-sub' }, [item.place, [item.start_date, item.end_date].filter(Boolean).join(' – ')].filter(Boolean).join(' · ')));
  } else if (bucket === 'new_anecdotes') {
    wrap.appendChild(h('div', { class: 'ai-title' }, item.title || (item.text || '').slice(0, 60)));
    wrap.appendChild(h('div', { class: 'ai-sub' }, (item.text || '').slice(0, 180)));
    if (item.source || item.year) wrap.appendChild(h('div', { class: 'ai-hint' }, [item.year, item.source].filter(Boolean).join(' · ')));
  } else if (bucket === 'residence_updates' || bucket === 'job_updates') {
    const patchStr = Object.entries(item.patch || {}).map(([k, v]) => `${k}: ${v}`).join(', ');
    wrap.appendChild(h('div', { class: 'ai-title' }, patchStr));
    wrap.appendChild(h('div', { class: 'ai-sub' }, 'Eintrag: ' + (item.entry_id || '').slice(0, 8)));
  } else if (bucket === 'field_updates') {
    wrap.appendChild(h('div', { class: 'ai-title' }, `${item.field}: ${item.current || '—'} → ${item.suggested}`));
    if (item.reason) wrap.appendChild(h('div', { class: 'ai-sub' }, item.reason));
  } else if (bucket === 'contradictions') {
    wrap.appendChild(h('div', { class: 'ai-title' }, item.what || ''));
    if (item.note) wrap.appendChild(h('div', { class: 'ai-sub' }, item.note));
  }
  if (hint && bucket !== 'contradictions' && bucket !== 'field_updates') {
    wrap.appendChild(h('div', { class: 'ai-hint' }, hint));
  }
  return wrap;
}

let _aiReviewHandlersWired = false;
function wireAiReviewHandlers() {
  if (_aiReviewHandlersWired) return;
  _aiReviewHandlersWired = true;
  document.getElementById('ai-review-cancel').onclick = () => document.getElementById('ai-review-dialog').close();
  document.getElementById('ai-review-apply').onclick = async (ev) => {
    const btn = ev.currentTarget;
    const body = document.getElementById('ai-review-body');
    if (!_aiReview.reviewId) return;
    const accepted = {};
    for (const b of AI_BUCKETS) {
      if (b.key === 'contradictions') continue;
      accepted[b.key] = Array.from(body.querySelectorAll(`input[data-bucket="${b.key}"]:checked`))
        .map(c => parseInt(c.getAttribute('data-idx'), 10));
    }
    btn.disabled = true;
    btn.textContent = 'Übernehme…';
    try {
      const result = await api.aiReviewApply(_aiReview.reviewId, accepted);
      document.getElementById('ai-review-dialog').close();
      await reload();
      renderDetail();
      const parts = [`${result.applied} von ${result.requested} angewendet`];
      if (result.skipped?.length) parts.push(`${result.skipped.length} als Duplikat übersprungen`);
      if (result.errors?.length) parts.push(`${result.errors.length} Fehler`);
      alert(parts.join(', '));
    } catch (e) {
      alert('Fehler: ' + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Übernehmen';
    }
  };
}

// --- KI-Vollrecherche start ---

function fullResearchEligible(p /* , lists */) {
  // Minimum: Vor- und Nachname. Fehlende Lebensdaten -> Yearspan-Dialog.
  return !!(p.given_name && p.surname);
}

const _aiResearch = { reviewId: null, suggestions: null, personId: null };
let _aiResearchHandlersWired = false;

function wireAiResearchHandlers() {
  if (_aiResearchHandlersWired) return;
  _aiResearchHandlersWired = true;

  document.getElementById('ai-research-cancel').onclick = () => {
    document.getElementById('ai-research-dialog').close();
  };

  document.getElementById('ai-research-select-all').onclick = () => {
    const body = document.getElementById('ai-research-body');
    body.querySelectorAll('input[type="checkbox"]:not([disabled])').forEach(c => { c.checked = true; });
  };

  document.getElementById('ai-research-select-none').onclick = () => {
    const body = document.getElementById('ai-research-body');
    body.querySelectorAll('input[type="checkbox"]:not([disabled])').forEach(c => { c.checked = false; });
  };

  document.getElementById('ai-research-apply').onclick = async (ev) => {
    const btn = ev.currentTarget;
    const body = document.getElementById('ai-research-body');
    if (!_aiResearch.reviewId) return;
    const accepted = {};
    for (const b of AI_BUCKETS) {
      if (b.key === 'contradictions') continue;
      accepted[b.key] = Array.from(body.querySelectorAll(`input[data-bucket="${b.key}"]:checked`))
        .map(c => parseInt(c.getAttribute('data-idx'), 10));
    }
    btn.disabled = true;
    btn.textContent = 'Übernehme…';
    try {
      const result = await api.aiReviewApply(_aiResearch.reviewId, accepted);
      document.getElementById('ai-research-dialog').close();
      await reload();
      renderDetail();
      const parts = [`${result.applied} von ${result.requested} angewendet`];
      if (result.skipped?.length) parts.push(`${result.skipped.length} als Duplikat übersprungen`);
      if (result.stale?.length) parts.push(`${result.stale.length} veraltet (übersprungen)`);
      if (result.errors?.length) parts.push(`${result.errors.length} Fehler`);
      alert(parts.join(', '));
    } catch (e) {
      alert('Fehler: ' + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Übernehmen';
    }
  };
}

function renderAiResearchItem(bucket, item) {
  const wrap = renderAiItem(bucket, item);
  // Source badge
  if (item.source_url) {
    try {
      const hostname = new URL(item.source_url).hostname;
      const badge = document.createElement('a');
      badge.href = item.source_url;
      badge.target = '_blank';
      badge.rel = 'noopener noreferrer';
      badge.className = 'ai-source-badge';
      badge.textContent = hostname;
      wrap.appendChild(badge);
    } catch { /* invalid URL, skip badge */ }
  }
  // Source quote details
  if (item.source_quote) {
    const det = document.createElement('details');
    det.className = 'ai-source-details';
    const sum = document.createElement('summary');
    sum.textContent = 'Quelle';
    det.appendChild(sum);
    const bq = document.createElement('blockquote');
    bq.textContent = item.source_quote;
    det.appendChild(bq);
    wrap.appendChild(det);
  }
  // Conflict badge
  if (item.conflicts_with || item.conflicts_field) {
    const badge = document.createElement('span');
    badge.className = 'ai-conflict-badge';
    badge.style.cssText = 'color:#c33;font-size:0.8em;margin-left:0.4em;';
    badge.textContent = '⚠ Konflikt';
    wrap.appendChild(badge);
  }
  return wrap;
}

function renderAiResearchSuggestions(s) {
  const body = document.getElementById('ai-research-body');
  body.innerHTML = '';
  let totalCount = 0;
  for (const b of AI_BUCKETS) {
    const items = Array.isArray(s[b.key]) ? s[b.key] : [];
    const section = h('div', { class: 'ai-section', 'data-bucket': b.key });
    section.appendChild(h('h3', { class: 'ai-section-title' }, `${b.title} (${items.length})`));
    if (!items.length) {
      section.appendChild(h('div', { class: 'ai-empty' }, b.empty));
    } else {
      const list = h('div', { class: 'ai-list' });
      items.forEach((item, idx) => {
        const row = h('label', { class: 'ai-row' });
        const checkbox = h('input', { type: 'checkbox', 'data-bucket': b.key, 'data-idx': String(idx) });
        // Pre-check all except contradictions and conflict items
        if (b.key !== 'contradictions' && !item.conflicts_with && !item.conflicts_field) {
          checkbox.checked = true;
        } else {
          checkbox.disabled = b.key === 'contradictions';
        }
        row.appendChild(checkbox);
        row.appendChild(renderAiResearchItem(b.key, item));
        list.appendChild(row);
        totalCount++;
      });
      section.appendChild(list);
    }
    body.appendChild(section);
  }
  if (totalCount === 0) {
    body.insertAdjacentHTML('afterbegin', '<div class="ai-empty-all">Keine Vorschläge — die Daten sind sauber.</div>');
  }
}

async function startAiResearch(personId, body) {
  const dlg = document.getElementById('ai-research-dialog');
  const resBody = document.getElementById('ai-research-body');
  const applyBtn = document.getElementById('ai-research-apply');
  _aiResearch.reviewId = null;
  _aiResearch.suggestions = null;
  _aiResearch.personId = personId;
  applyBtn.disabled = true;
  resBody.innerHTML = '<div class="ai-loading"><span class="ai-spinner"></span> Vollrecherche läuft… (30–90 Sek)</div>';
  wireAiResearchHandlers();
  dlg.showModal();
  try {
    const result = await api.aiResearch(personId, body);
    _aiResearch.reviewId = result.review_id;
    _aiResearch.suggestions = result.suggestions;
    resBody.innerHTML = '';
    if (result.cached) {
      resBody.insertAdjacentHTML('afterbegin',
        '<div class="ai-unchanged">⟳ Kontext unverändert — gespeicherte Vorschläge werden gezeigt.</div>');
    }
    if (result.sources_summary) {
      const s = result.sources_summary;
      resBody.insertAdjacentHTML('beforeend',
        `<div class="ai-hint" style="margin-bottom:0.5em">${s.used_hits} von ${s.total_hits} Treffern analysiert${s.dropped_hits ? ` (${s.dropped_hits} gekürzt)` : ''}.</div>`);
    }
    renderAiResearchSuggestions(result.suggestions);
    applyBtn.disabled = false;
  } catch (e) {
    resBody.innerHTML = `<div class="ai-error">Fehler: ${escapeHtml(e.message || String(e))}</div>`;
  }
}

function openAiResearchDialog(personId, person) {
  const birth_year = person.birth_date ? parseInt(person.birth_date, 10) : null;
  const death_year = person.death_date ? parseInt(person.death_date, 10) : null;
  if (!birth_year && !death_year) {
    // Open yearspan modal first
    const spanDlg = document.getElementById('ai-research-yearspan-dialog');
    const errEl = document.getElementById('ai-yearspan-error');
    errEl.style.display = 'none';
    document.getElementById('ai-yearspan-from').value = '';
    document.getElementById('ai-yearspan-to').value = '';
    spanDlg.showModal();

    document.getElementById('ai-yearspan-from').focus();
    const handleYearspanOk = () => {
      const from = parseInt(document.getElementById('ai-yearspan-from').value, 10);
      const to = parseInt(document.getElementById('ai-yearspan-to').value, 10);
      const currentYear = new Date().getFullYear();
      if (!Number.isInteger(from) || !Number.isInteger(to) || from >= to ||
          from < 1700 || from > currentYear || to < 1700 || to > currentYear) {
        errEl.textContent = 'Ungültige Zeitspanne. Bitte gültige Jahrzahlen eingeben (1700–' + currentYear + ', von < bis).';
        errEl.style.display = '';
        return;
      }
      spanDlg.close();
      startAiResearch(personId, { year_span: { from, to } });
    };
    const onYearspanKey = (ev) => { if (ev.key === 'Enter') handleYearspanOk(); };
    document.getElementById('ai-yearspan-cancel').onclick = () => spanDlg.close();
    document.getElementById('ai-yearspan-ok').onclick = handleYearspanOk;
    document.getElementById('ai-yearspan-from').addEventListener('keydown', onYearspanKey);
    document.getElementById('ai-yearspan-to').addEventListener('keydown', onYearspanKey);
  } else {
    startAiResearch(personId, {});
  }
}

// --- KI-Vollrecherche end ---

/* --- Cologne Phonetic (client, same algorithm as api/phonetic.js) --- */
function colognePhonetic(input) {
  const s = (input || '').toLowerCase()
    .replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss')
    .replace(/[^a-z]/g,'');
  if (!s) return '';
  const V = new Set(['a','e','i','j','o','u','y']);
  const out = [];
  for (let i=0;i<s.length;i++){
    const c=s[i], prev=s[i-1], next=s[i+1];
    let code='';
    if (V.has(c)) code='0';
    else if (c==='b') code='1';
    else if (c==='p' && next!=='h') code='1';
    else if (c==='p' && next==='h') code='3';
    else if (c==='d'||c==='t') code=(next==='s'||next==='c'||next==='z')?'8':'2';
    else if (c==='f'||c==='v'||c==='w') code='3';
    else if (c==='g'||c==='k'||c==='q') code='4';
    else if (c==='c') {
      if (i===0) code=(next && 'ahkloqrux'.includes(next))?'4':'8';
      else if (prev && 'sz'.includes(prev)) code='8';
      else if (next && 'ahkoqux'.includes(next)) code='4';
      else code='8';
    }
    else if (c==='x') code=(prev && 'ckq'.includes(prev))?'8':'48';
    else if (c==='l') code='5';
    else if (c==='m'||c==='n') code='6';
    else if (c==='r') code='7';
    else if (c==='s'||c==='z') code='8';
    for (const ch of code) if (out.length===0||out[out.length-1]!==ch) out.push(ch);
  }
  const first=out[0]||'';
  return first + out.slice(1).filter(c=>c!=='0').join('');
}

/* --- Country flags (client) --------------------------------------- */
const _FLAG_ISO = {
  'deutschland':'DE','germany':'DE','brd':'DE','ddr':'DE','deutsches reich':'DE','preußen':'DE','preussen':'DE',
  'österreich':'AT','oesterreich':'AT','austria':'AT',
  'schweiz':'CH','switzerland':'CH',
  'frankreich':'FR','france':'FR',
  'italien':'IT','italy':'IT','italia':'IT',
  'spanien':'ES','spain':'ES','portugal':'PT',
  'niederlande':'NL','netherlands':'NL','holland':'NL',
  'belgien':'BE','belgium':'BE','luxemburg':'LU','luxembourg':'LU',
  'dänemark':'DK','denmark':'DK','schweden':'SE','sweden':'SE',
  'norwegen':'NO','norway':'NO','finnland':'FI','finland':'FI',
  'polen':'PL','poland':'PL','schlesien':'PL',
  'tschechien':'CZ','czech republic':'CZ','böhmen':'CZ',
  'slowakei':'SK','ungarn':'HU','hungary':'HU',
  'rumänien':'RO','romania':'RO','bulgarien':'BG','bulgaria':'BG',
  'griechenland':'GR','greece':'GR','türkei':'TR','turkey':'TR',
  'russland':'RU','russia':'RU','sowjetunion':'RU',
  'ukraine':'UA','belarus':'BY',
  'litauen':'LT','lettland':'LV','estland':'EE',
  'kroatien':'HR','serbien':'RS','bosnien':'BA','slowenien':'SI',
  'großbritannien':'GB','grossbritannien':'GB','united kingdom':'GB','uk':'GB','england':'GB','schottland':'GB',
  'irland':'IE','ireland':'IE',
  'usa':'US','vereinigte staaten':'US','united states':'US','amerika':'US',
  'kanada':'CA','canada':'CA','mexiko':'MX','mexico':'MX',
  'brasilien':'BR','brazil':'BR','argentinien':'AR','argentina':'AR',
  'australien':'AU','australia':'AU','neuseeland':'NZ','new zealand':'NZ',
  'japan':'JP','china':'CN','indien':'IN','india':'IN',
  'südafrika':'ZA','south africa':'ZA','israel':'IL',
};
function flagForCountry(name) {
  if (!name) return '';
  const key = String(name).trim().toLowerCase();
  const iso = _FLAG_ISO[key] || _FLAG_ISO[key.split(/[\s,(]/)[0]];
  if (!iso) return '';
  const base = 0x1F1E6;
  return String.fromCodePoint(...iso.toUpperCase().split('').map(c => base + c.charCodeAt(0) - 65));
}

/* --- Places autocomplete datalist --------------------------------- */
const _placesCache = { ts: 0, list: [] };
async function ensurePlacesDatalist() {
  const now = Date.now();
  if (!_placesCache.list.length || now - _placesCache.ts > 60_000) {
    try {
      const r = await fetch('/api/places', { credentials: 'include' });
      if (r.ok) {
        _placesCache.list = await r.json();
        _placesCache.ts = now;
      }
    } catch { /* ignore */ }
  }
  let dl = document.getElementById('places-datalist');
  if (!dl) {
    dl = document.createElement('datalist');
    dl.id = 'places-datalist';
    document.body.appendChild(dl);
  }
  dl.replaceChildren(..._placesCache.list.map(p => {
    const o = document.createElement('option');
    o.value = p.place;
    o.label = `${p.count}×`;
    return o;
  }));
  // Attach to any current place inputs that aren't wired yet.
  for (const inp of document.querySelectorAll('input[name="birth_place"],input[name="death_place"],input[name="place"],input[name="city"]')) {
    if (!inp.getAttribute('list')) inp.setAttribute('list', 'places-datalist');
  }
}

/* --- Recycle Bin dialog ------------------------------------------- */
async function openRecycleDialog() {
  const dlg = document.getElementById('recycle-dialog');
  const body = document.getElementById('recycle-body');
  if (!dlg || !body) return;
  body.innerHTML = '<div class="meta">Lade…</div>';
  dlg.showModal();
  try {
    const r = await fetch('/api/recycle', { credentials: 'include' });
    const data = await r.json();
    renderRecycleBody(data);
  } catch (e) {
    body.innerHTML = `<div class="meta">Fehler: ${e.message}</div>`;
  }
}
function renderRecycleBody(data) {
  const body = document.getElementById('recycle-body');
  const groups = Object.entries(data).filter(([,arr]) => arr.length);
  if (!groups.length) {
    body.innerHTML = '<div class="meta">Papierkorb ist leer.</div>';
    return;
  }
  body.innerHTML = '';
  for (const [resource, items] of groups) {
    const section = document.createElement('div');
    section.className = 'recycle-group';
    section.innerHTML = `<h3>${items[0].label} (${items.length})</h3>`;
    for (const it of items) {
      const row = document.createElement('div');
      row.className = 'recycle-row';
      const date = (it.deleted_at || '').slice(0, 10);
      row.innerHTML = `
        <div class="recycle-info">
          <div class="recycle-summary">${escapeHtml(it.summary)}</div>
          <div class="recycle-meta">gelöscht ${date} von ${it.deleted_by || '?'}</div>
        </div>
        <div class="recycle-actions">
          <button type="button" class="btn-sm" data-restore>↩ Wiederherstellen</button>
          <button type="button" class="btn-sm danger" data-purge>✕ Endgültig löschen</button>
        </div>`;
      row.querySelector('[data-restore]').onclick = async () => {
        if (!confirm(`"${it.summary}" wiederherstellen?`)) return;
        await fetch(`/api/recycle/${resource}/${it.id}/restore`, { method: 'POST', credentials: 'include' });
        await reload();
        openRecycleDialog();
      };
      row.querySelector('[data-purge]').onclick = async () => {
        if (!confirm(`"${it.summary}" ENDGÜLTIG löschen? Kann nicht rückgängig gemacht werden.`)) return;
        await fetch(`/api/recycle/${resource}/${it.id}`, { method: 'DELETE', credentials: 'include' });
        openRecycleDialog();
      };
      section.appendChild(row);
    }
    body.appendChild(section);
  }
}

/* --- Plausibility dialog ------------------------------------------ */
async function openPlausibilityDialog() {
  const dlg = document.getElementById('plausibility-dialog');
  const body = document.getElementById('plausibility-body');
  if (!dlg || !body) return;
  body.innerHTML = '<div class="meta">Prüfe…</div>';
  dlg.showModal();
  try {
    const r = await fetch('/api/plausibility', { credentials: 'include' });
    const data = await r.json();
    renderPlausibilityBody(data.issues || []);
  } catch (e) {
    body.innerHTML = `<div class="meta">Fehler: ${e.message}</div>`;
  }
}
function renderPlausibilityBody(issues) {
  const body = document.getElementById('plausibility-body');
  if (!issues.length) {
    body.innerHTML = '<div class="meta">Alles plausibel. ✓</div>';
    return;
  }
  const bySev = { error: [], warn: [], info: [] };
  for (const i of issues) (bySev[i.severity] || bySev.info).push(i);
  body.innerHTML = '';
  for (const sev of ['error', 'warn', 'info']) {
    if (!bySev[sev].length) continue;
    const sectionTitle = sev === 'error' ? 'Fehler' : sev === 'warn' ? 'Warnungen' : 'Hinweise';
    const section = document.createElement('div');
    section.className = `plausibility-group plausibility-${sev}`;
    section.innerHTML = `<h3>${sectionTitle} (${bySev[sev].length})</h3>`;
    for (const issue of bySev[sev]) {
      const row = document.createElement('div');
      row.className = 'plausibility-row';
      row.innerHTML = `
        <div class="plausibility-info">
          <div class="plausibility-title">${escapeHtml(issue.title)}</div>
          <div class="plausibility-detail">${escapeHtml(issue.detail)}</div>
        </div>
        <div class="plausibility-actions">
          <button type="button" class="btn-sm" data-open>Öffnen</button>
          <button type="button" class="btn-sm" data-dismiss>Als OK markieren</button>
        </div>`;
      row.querySelector('[data-open]').onclick = () => {
        document.getElementById('plausibility-dialog').close();
        if (issue.person_id) select(issue.person_id);
      };
      row.querySelector('[data-dismiss]').onclick = async () => {
        await fetch('/api/plausibility/dismiss', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ issue_key: issue.key }),
        });
        openPlausibilityDialog();
      };
      section.appendChild(row);
    }
    body.appendChild(section);
  }
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

/* --- Wire new buttons --------------------------------------------- */
(function wireExtras() {
  const bind = () => {
    const rec = document.getElementById('btn-recycle');
    const pla = document.getElementById('btn-plausibility');
    const anv = document.getElementById('btn-anniversaries');
    const st  = document.getElementById('btn-stats');
    const un  = document.getElementById('btn-undo');
    if (rec && !rec._wired) { rec._wired = true; rec.onclick = openRecycleDialog; }
    if (pla && !pla._wired) { pla._wired = true; pla.onclick = openPlausibilityDialog; }
    if (anv && !anv._wired) { anv._wired = true; anv.onclick = openAnniversariesDialog; }
    if (st  && !st._wired)  { st._wired  = true; st.onclick  = openStatsDialog; }
    if (un  && !un._wired)  { un._wired  = true; un.onclick  = openUndoDialog; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
  const obs = new MutationObserver(bind);
  obs.observe(document.body, { childList: true, subtree: true });
})();

/* ----- Anniversaries ---------------------------------------------- */
async function openAnniversariesDialog() {
  const dlg = document.getElementById('anniv-dialog');
  if (!dlg) return;
  const daysSel = document.getElementById('anniv-days');
  const body = document.getElementById('anniv-body');
  const render = async () => {
    body.textContent = 'Lade…';
    try {
      const data = await api.anniversaries(Number(daysSel.value));
      body.innerHTML = '';
      if (!data.items.length) {
        body.appendChild(h('div', { class: 'meta' }, 'Keine anstehenden Termine in diesem Zeitraum.'));
        return;
      }
      for (const it of data.items) {
        const d = new Date(it.when);
        const dstr = d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
        const icon = it.type === 'wedding' ? '❤' : (it.type === 'death' ? '✝' : (it.type === 'birthday_memorial' ? '🕯' : '🎂'));
        const row = h('div', { class: 'anniv-row' },
          h('span', { class: 'anniv-date' }, dstr),
          h('span', { class: 'anniv-icon' }, icon),
          h('span', { class: 'anniv-label' }, it.label),
        );
        row.onclick = () => {
          dlg.close();
          const pid = it.person_id;
          if (pid) { state.selected = pid; render.detail?.(); renderDetail(); }
        };
        body.appendChild(row);
      }
    } catch (e) {
      body.textContent = 'Fehler: ' + e.message;
    }
  };
  daysSel.onchange = render;
  await render();
  dlg.showModal();
}

async function refreshAnniversariesBadge() {
  const badge = document.getElementById('anniv-badge');
  const btn   = document.getElementById('btn-anniversaries');
  if (!badge || !btn) return;
  try {
    const data = await api.anniversaries(7);
    if (data.count > 0) {
      badge.textContent = String(data.count);
      badge.hidden = false;
    } else {
      badge.hidden = true;
    }
  } catch { /* silent */ }
}

/* ----- Stats ------------------------------------------------------ */
async function openStatsDialog() {
  const dlg = document.getElementById('stats-dialog');
  const body = document.getElementById('stats-body');
  if (!dlg || !body) return;
  body.textContent = 'Lade…';
  try {
    const s = await api.stats();
    body.innerHTML = '';
    const tiles = h('div', { class: 'stats-tiles' },
      statTile('Personen', s.total_persons),
      statTile('Lebend', s.living),
      statTile('Verstorben', s.deceased),
      statTile('Generationen tief', s.generations_depth),
      statTile('Ohne Geburtsdatum', s.persons_without_birth_date.count),
      statTile('Ohne Eltern', s.persons_without_parents.count),
      statTile('Ohne Kinder', s.persons_without_children.count),
      statTile('Ohne Portrait', s.persons_without_portrait.count),
      statTile('Paare ohne Kinder', s.couples_without_children),
    );
    body.appendChild(tiles);
    // Top names
    const names = h('div', { class: 'stats-section' },
      h('h4', {}, 'Häufigste Namen'),
      h('div', { class: 'stats-cols' },
        h('div', {},
          h('div', { class: 'stats-sub' }, 'Vornamen'),
          ...s.name_frequency.given.map(x => h('div', { class: 'stats-row' }, `${x.name} · ${x.count}`)),
        ),
        h('div', {},
          h('div', { class: 'stats-sub' }, 'Nachnamen'),
          ...s.name_frequency.surname.map(x => h('div', { class: 'stats-row' }, `${x.name} · ${x.count}`)),
        ),
      ),
    );
    body.appendChild(names);
    // Decade histogram
    const decades = Object.entries(s.events_by_decade).sort((a, b) => a[0] - b[0]);
    if (decades.length) {
      const max = Math.max(...decades.map(d => d[1]));
      const hist = h('div', { class: 'stats-section' },
        h('h4', {}, 'Geburten pro Jahrzehnt'),
        h('div', { class: 'stats-hist' },
          ...decades.map(([dec, cnt]) => {
            const bar = h('div', { class: 'stats-bar', style: `width:${Math.round(cnt / max * 100)}%` }, '');
            return h('div', { class: 'stats-hist-row' },
              h('span', { class: 'stats-hist-label' }, dec),
              bar,
              h('span', { class: 'stats-hist-cnt' }, String(cnt)),
            );
          }),
        ),
      );
      body.appendChild(hist);
    }
    // Countries
    const countries = Object.entries(s.by_country).sort((a, b) => b[1] - a[1]);
    if (countries.length) {
      body.appendChild(h('div', { class: 'stats-section' },
        h('h4', {}, 'Wohnorte nach Land'),
        h('div', { class: 'stats-country-list' },
          ...countries.map(([c, n]) => h('span', { class: 'stats-country' }, `${c} · ${n}`)),
        ),
      ));
    }
  } catch (e) {
    body.textContent = 'Fehler: ' + e.message;
  }
  dlg.showModal();
}
function statTile(label, value) {
  return h('div', { class: 'stat-tile' },
    h('div', { class: 'stat-value' }, String(value ?? '—')),
    h('div', { class: 'stat-label' }, label),
  );
}

/* ----- Undo / Redo ------------------------------------------------ */
async function openUndoDialog() {
  const dlg = document.getElementById('undo-dialog');
  const body = document.getElementById('undo-body');
  if (!dlg || !body) return;
  body.textContent = 'Lade…';
  try {
    const data = await api.undoStack();
    body.innerHTML = '';
    if (!data.actions.length) {
      body.appendChild(h('div', { class: 'meta' }, 'Noch keine Aktionen in dieser Sitzung.'));
    } else {
      for (const a of data.actions) {
        const dt = new Date(a.ts).toLocaleTimeString('de-DE');
        body.appendChild(h('div', { class: 'undo-row' + (a.undone ? ' is-undone' : '') },
          h('span', { class: 'undo-time' }, dt),
          h('span', { class: 'undo-label' }, (a.label || a.type || 'Aktion') + (a.undone ? ' (rückgängig)' : '')),
        ));
      }
    }
  } catch (e) {
    body.textContent = 'Fehler: ' + e.message;
  }
  dlg.showModal();
}

async function doUndo() {
  if (state.role !== 'editor') return;
  try {
    await api.undo();
    toast('↶ Letzte Aktion rückgängig', 'ok');
    await reload();
    renderDetail();
  } catch (e) {
    toast(e.message || 'Nichts zum Rückgängig-Machen', 'err');
  }
}
async function doRedo() {
  if (state.role !== 'editor') return;
  try {
    await api.redo();
    toast('↷ Aktion wiederhergestellt', 'ok');
    await reload();
    renderDetail();
  } catch (e) {
    toast(e.message || 'Nichts zum Wiederherstellen', 'err');
  }
}
window.addEventListener('keydown', (ev) => {
  if (state.role !== 'editor') return;
  if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA' || ev.target.isContentEditable)) return;
  const mod = ev.metaKey || ev.ctrlKey;
  if (!mod) return;
  if (ev.key === 'z' && !ev.shiftKey) { ev.preventDefault(); doUndo(); }
  else if ((ev.key === 'z' && ev.shiftKey) || ev.key === 'y') { ev.preventDefault(); doRedo(); }
});

/* ----- Toasts ----------------------------------------------------- */
// action: optional { label, run } shown as a button; such a toast stays longer.
function toast(msg, kind = 'ok', action = null) {
  const host = document.getElementById('toasts');
  if (!host) return;
  const el = h('div', { class: `toast toast-${kind}` }, msg);
  const close = () => { el.classList.add('fade'); setTimeout(() => el.remove(), 300); };
  if (action) {
    const btn = h('button', { class: 'toast-action', type: 'button' }, action.label);
    btn.onclick = () => { action.run(); close(); };
    el.appendChild(btn);
  }
  host.appendChild(el);
  setTimeout(close, action ? 10000 : 3500);
}

/* ----- Periodic badge refresh ------------------------------------ */
let _annivTimer = null;
function startAnniversariesPolling() {
  refreshAnniversariesBadge();
  if (_annivTimer) clearInterval(_annivTimer);
  _annivTimer = setInterval(refreshAnniversariesBadge, 10 * 60 * 1000);
}
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => { if (state.role) startAnniversariesPolling(); }, 1500);
});

/* --- Refresh places datalist on dialogs open ---------------------- */
(function wirePlacesAutocomplete() {
  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (!t) return;
    if (t.id === 'btn-add-person' || t.closest('[data-add-sub]') || t.textContent === 'Bearbeiten') {
      setTimeout(ensurePlacesDatalist, 50);
    }
  }, true);
})();

