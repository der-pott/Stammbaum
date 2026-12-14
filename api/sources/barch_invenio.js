// Bundesarchiv Invenio — invenio.bundesarchiv.de Volltextsuche.
// Portal: https://invenio.bundesarchiv.de/invenio/direktsuche/?suchbegriff=<name>
// Scrape via Firecrawl (Playwright). Deckt NS-Bestände inkl. BDC-Restakten,
// Wehrmachtpersonal (PERS 6), Ministerien, SS, SA, NS-Organisationen,
// Entschädigungsakten, Reichssicherheitshauptamt. Ergänzt die Spiegel-
// NSDAP-Mitgliederkartei.

import * as cheerio from 'cheerio';
import { fetchPage, needsFirecrawlCard } from '../scrape_fetcher.js';
import { nameParts } from '../http.js';

export const META = { label: 'Bundesarchiv Invenio', url: 'https://invenio.bundesarchiv.de' };
const LABEL = 'Bundesarchiv Invenio';
const BASE = 'https://invenio.bundesarchiv.de';

const MAX_VARIANTS = 3;

export async function search(person) {
  const { surname, full, variants, birthName } = nameParts(person);
  if (!surname) return [];
  const queries = (variants.length ? variants : [{ name: full, primary: true }])
    .slice(0, MAX_VARIANTS)
    .map(v => v.name);

  const seen = new Set();
  const results = [];
  let hadBlock = false;
  let lastUrl = BASE;
  const surnameLc = surname.toLowerCase();
  const birthNameLc = (birthName || '').toLowerCase();

  for (const q of queries) {
    const url = `${BASE}/invenio/direktsuche/?suchbegriff=${encodeURIComponent(q)}`;
    lastUrl = url;
    const r = await fetchPage('barch_invenio', url, { timeout: 25_000 });
    if (!r.ok) {
      if (r.status === 403 || r.status === 503) hadBlock = true;
      continue;
    }
    const html = r.html || r.text || '';
    const markdown = r.markdown || '';
    if (!html && !markdown) continue;

    try {
      const $ = cheerio.load(html);
      // Invenio rendert Treffer als Listen-Items mit Signatur + Titel + Umfeld.
      // Robust: suche Links zu /invenio/direktlink/ oder /invenio/metasuche/.
      $('a[href*="/invenio/"]').each((_, el) => {
        const $a = $(el);
        const rawHref = ($a.attr('href') || '').trim();
        const linkText = ($a.text() || '').replace(/\s+/g, ' ').trim();
        if (!rawHref || !linkText || linkText.length < 4) return;
        // Treffer-Links haben typischerweise /direktlink/<uuid> oder /metasuche/
        if (!/\/invenio\/(direktlink|metasuche|verzeichnungseinheit|findbuch)/i.test(rawHref)) return;
        const abs = rawHref.startsWith('http') ? rawHref : BASE + rawHref;
        if (seen.has(abs)) return;
        seen.add(abs);

        let container = $a.closest('li, article, .result, .hit, .treffer');
        if (!container.length) container = $a.parent().parent();
        const snippet = (container.text() || linkText).replace(/\s+/g, ' ').trim().slice(0, 500);

        const haystack = snippet.toLowerCase();
        const matchesSurname = haystack.includes(surnameLc);
        const matchesBirth = birthNameLc && haystack.includes(birthNameLc);
        if (!matchesSurname && !matchesBirth) return;

        let confidence = 0.5;
        if (matchesSurname && matchesBirth) confidence += 0.1;
        // Bestand erkennen: BDC, R-Bestände (NS-Ministerien), PERS 6 (Wehrmacht)
        if (/\bBDC\b|\bR\s*\d|\bNS\s*\d|\bPERS\s*6/i.test(snippet)) confidence += 0.15;

        results.push({
          source: 'barch_invenio',
          title: linkText.slice(0, 160),
          url: abs,
          snippet,
          confidence: Math.min(1, confidence),
          payload: { archival_reference: true, matched_query: q, archive: LABEL },
        });
      });

      // Fallback: Falls Firecrawl Markdown-Modus, Treffer aus Markdown-Zeilen
      if (!results.length && markdown) {
        const lines = markdown.split('\n').filter(l => l.includes('invenio.bundesarchiv.de'));
        for (const line of lines.slice(0, 20)) {
          const m = line.match(/\[([^\]]+)\]\((https?:\/\/invenio\.bundesarchiv\.de[^\s)]+)\)/);
          if (!m) continue;
          const title = m[1].replace(/\s+/g, ' ').trim();
          const u = m[2];
          if (seen.has(u)) continue;
          seen.add(u);
          const hay = (title + ' ' + line).toLowerCase();
          if (!hay.includes(surnameLc)) continue;
          results.push({
            source: 'barch_invenio',
            title: title.slice(0, 160),
            url: u,
            snippet: line.replace(/\s+/g, ' ').trim().slice(0, 400),
            confidence: 0.45,
            payload: { archival_reference: true, matched_query: q, archive: LABEL, via: 'markdown' },
          });
        }
      }
    } catch { /* parsing error */ }
  }

  if (!results.length) {
    if (hadBlock) return [needsFirecrawlCard('barch_invenio', LABEL, lastUrl, 'HTTP 403/503')];
    return [{
      source: 'barch_invenio',
      title: LABEL,
      url: lastUrl,
      snippet: `Keine Treffer im Bundesarchiv Invenio für "${full}".`,
      confidence: 0,
      payload: { empty: true, query: full },
    }];
  }

  results.sort((a, b) => b.confidence - a.confidence);
  return results.slice(0, 15);
}
