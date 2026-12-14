// Arolsen Archives — collections.arolsen-archives.org Personen-/Dokumenten-Suche.
// Portal: https://collections.arolsen-archives.org/en/search/person?q=<surname>&firstname=<first>
// Scrape via Firecrawl (Angular SPA → Playwright-Rendering nötig). Deckt:
// - KZ-Dokumente, DP-Karten, Zwangsarbeiter-Akten (ITS)
// - Deportations- und Transportlisten
// - Nachkriegs-Verfolgungsverschleppungs-Dokumente
// Fokus auf NS-Verfolgte, aber auch Täter-Dokumente (z. B. KZ-Wachpersonal-Listen).

import * as cheerio from 'cheerio';
import { fetchPage, needsFirecrawlCard } from '../scrape_fetcher.js';
import { nameParts } from '../http.js';

export const META = { label: 'Arolsen Archives', url: 'https://collections.arolsen-archives.org' };
const LABEL = 'Arolsen Archives';
const BASE = 'https://collections.arolsen-archives.org';

const MAX_VARIANTS = 3;

export async function search(person) {
  const { surname, full, firstGiven, variants, birthName } = nameParts(person);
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
  const firstLc = (firstGiven || '').toLowerCase();

  for (const q of queries) {
    // Arolsen-UI: q = Nachname, firstname separat. Wir packen alles in q.
    const url = `${BASE}/en/search/person?q=${encodeURIComponent(q)}`;
    lastUrl = url;
    const r = await fetchPage('arolsen', url, { timeout: 30_000 });
    if (!r.ok) {
      if (r.status === 403 || r.status === 503) hadBlock = true;
      continue;
    }
    const html = r.html || r.text || '';
    const markdown = r.markdown || '';
    if (!html && !markdown) continue;

    try {
      const $ = cheerio.load(html);
      // SPA-Trefferliste: Angular rendert <a href="/en/archive/*"> oder
      // <a href="/en/document/*"> für Einzeldokumente/Personen-Detailseiten.
      $('a[href*="/en/archive/"], a[href*="/en/document/"], a[href*="/en/collection/"]').each((_, el) => {
        const $a = $(el);
        const rawHref = ($a.attr('href') || '').trim();
        const linkText = ($a.text() || '').replace(/\s+/g, ' ').trim();
        if (!rawHref || !linkText || linkText.length < 3) return;
        const abs = rawHref.startsWith('http') ? rawHref : BASE + rawHref;
        if (seen.has(abs)) return;
        seen.add(abs);

        let container = $a.closest('li, article, .result, .hit, .person-result, .document-result');
        if (!container.length) container = $a.parent().parent();
        const snippet = (container.text() || linkText).replace(/\s+/g, ' ').trim().slice(0, 500);

        const haystack = snippet.toLowerCase();
        const matchesSurname = haystack.includes(surnameLc);
        const matchesBirth = birthNameLc && haystack.includes(birthNameLc);
        const matchesFirst = firstLc && haystack.includes(firstLc);
        if (!matchesSurname && !matchesBirth) return;

        let confidence = 0.45;
        if (matchesSurname && matchesFirst) confidence += 0.15;
        if (matchesSurname && matchesBirth) confidence += 0.1;
        // Dokument-Treffer (einzelner Scan) hochwerten
        if (/\/document\//.test(rawHref)) confidence += 0.1;

        results.push({
          source: 'arolsen',
          title: linkText.slice(0, 160),
          url: abs,
          snippet,
          confidence: Math.min(1, confidence),
          payload: { archival_reference: true, matched_query: q, archive: LABEL },
        });
      });

      // Fallback Markdown
      if (!results.length && markdown) {
        const lines = markdown.split('\n').filter(l => l.includes('arolsen-archives.org'));
        for (const line of lines.slice(0, 20)) {
          const m = line.match(/\[([^\]]+)\]\((https?:\/\/[^\s)]*arolsen-archives\.org[^\s)]+)\)/);
          if (!m) continue;
          const title = m[1].replace(/\s+/g, ' ').trim();
          const u = m[2];
          if (seen.has(u)) continue;
          seen.add(u);
          const hay = (title + ' ' + line).toLowerCase();
          if (!hay.includes(surnameLc)) continue;
          results.push({
            source: 'arolsen',
            title: title.slice(0, 160),
            url: u,
            snippet: line.replace(/\s+/g, ' ').trim().slice(0, 400),
            confidence: 0.4,
            payload: { archival_reference: true, matched_query: q, archive: LABEL, via: 'markdown' },
          });
        }
      }
    } catch { /* parsing error */ }
  }

  if (!results.length) {
    if (hadBlock) return [needsFirecrawlCard('arolsen', LABEL, lastUrl, 'HTTP 403/503')];
    return [{
      source: 'arolsen',
      title: LABEL,
      url: lastUrl,
      snippet: `Keine Treffer in den Arolsen Archives für "${full}".`,
      confidence: 0,
      payload: { empty: true, query: full },
    }];
  }

  results.sort((a, b) => b.confidence - a.confidence);
  return results.slice(0, 15);
}
