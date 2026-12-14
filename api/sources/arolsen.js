// Arolsen Archives — collections.arolsen-archives.org
// Deep-Link-Stub: liefert pro Person Direkt-Links zur Arolsen-Personensuche.
// Kein Firecrawl, kein automatischer Scrape — Arolsen ist Angular SPA mit
// client-seitigem Routing + interner Elasticsearch-API, deren Payload-Format
// nicht öffentlich dokumentiert ist. Für echten Scrape wäre Playwright-
// Automation mit DevTools-Netzwerk-Mitschnitt nötig.
//
// Fokus: NS-Opfer (KZ, Zwangsarbeit, DP-Karten, Transportlisten) mit 17,5 Mio
// erfassten Namen; teils auch Täter-Dokumente (z. B. KZ-Wachpersonal-Listen).

import { nameParts } from '../http.js';

export const META = { label: 'Arolsen Archives', url: 'https://collections.arolsen-archives.org' };
const LABEL = 'Arolsen Archives';
const BASE = 'https://collections.arolsen-archives.org';

export async function search(person) {
  const { surname, full, firstGiven, birthName } = nameParts(person);
  if (!surname) return [];

  const results = [];
  // Primär-Link: Personen-Suche nach Name
  const primary = `${BASE}/en/search/person?q=${encodeURIComponent(full)}`;
  results.push({
    source: 'arolsen',
    title: `${LABEL}: Personensuche "${full}"`,
    url: primary,
    snippet: `Direkt-Link zur Arolsen-Personensuche (NS-Verfolgte: KZ-Dokumente, Zwangsarbeiter-Akten, DP-Karten, Transportlisten, 17,5 Mio Namen). Klicken zum manuellen Suchen; automatischer Scrape nicht möglich (Angular SPA + interne API).`,
    confidence: 0.3,
    payload: { deep_link: true, query: full, archive: LABEL },
  });

  // Nachname only (breiter)
  if (firstGiven) {
    results.push({
      source: 'arolsen',
      title: `${LABEL}: Nachname "${surname}"`,
      url: `${BASE}/en/search/person?q=${encodeURIComponent(surname)}`,
      snippet: `Breitere Suche nur über Nachname. Arolsen erfasst oft abweichende Schreibweisen aus Originaldokumenten.`,
      confidence: 0.2,
      payload: { deep_link: true, query: surname, archive: LABEL, kind: 'surname_only' },
    });
  }

  // Geburtsname (bei Frauen oft im KZ-Dokument)
  if (birthName && birthName !== surname) {
    const bnFull = [firstGiven, birthName].filter(Boolean).join(' ').trim();
    results.push({
      source: 'arolsen',
      title: `${LABEL}: Geburtsname "${birthName}"`,
      url: `${BASE}/en/search/person?q=${encodeURIComponent(bnFull)}`,
      snippet: `Suche über Geburtsnamen. Arolsen-Dokumente erfassen oft nur den Mädchennamen, nicht den Ehenamen.`,
      confidence: 0.25,
      payload: { deep_link: true, query: bnFull, archive: LABEL, kind: 'birth_name' },
    });
  }

  // Hinweis auf Dokumente/Archive-Tree
  results.push({
    source: 'arolsen',
    title: `${LABEL}: Dokument-Suche "${full}"`,
    url: `${BASE}/en/search/documents?q=${encodeURIComponent(full)}`,
    snippet: `Zusätzliche Dokument-Suche (einzelne Scans, Listen, Transportlisten). Ergänzt die Personensuche um dokument-basierte Treffer.`,
    confidence: 0.2,
    payload: { deep_link: true, query: full, archive: LABEL, kind: 'documents' },
  });

  return results;
}
