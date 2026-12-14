// Bundesarchiv Invenio — invenio.bundesarchiv.de
// Deep-Link-Stub: liefert pro Person Direkt-Links zur Invenio-Volltextsuche.
// Kein Firecrawl, kein automatischer Scrape — Invenio ist JSF-basiert und
// rendert Treffer erst nach Session-Cookie + JS-Nav. Für echten Scrape wäre
// Playwright-Session-Automation nötig (z. B. via dediziertem Arbeiter).
//
// Deckt NS-Bestände inkl. BDC-Restakten, Wehrmachtpersonal (PERS 6),
// Ministerien, SS, SA, NS-Organisationen, Entschädigungsakten.

import { nameParts } from '../http.js';

export const META = { label: 'Bundesarchiv Invenio', url: 'https://invenio.bundesarchiv.de' };
const LABEL = 'Bundesarchiv Invenio';
const BASE = 'https://invenio.bundesarchiv.de';

export async function search(person) {
  const { surname, full, firstGiven } = nameParts(person);
  if (!surname) return [];

  const results = [];
  // Primär-Link: direkt in die Invenio-Suche mit Nachname + Vorname.
  const primary = `${BASE}/invenio/direktsuche/?suchbegriff=${encodeURIComponent(full)}`;
  results.push({
    source: 'barch_invenio',
    title: `${LABEL}: Suche nach "${full}"`,
    url: primary,
    snippet: `Direkt-Link zur Volltextsuche im Bundesarchiv-Invenio (NS-Bestände: BDC-Restakten, Wehrmacht PERS 6, SS/SA, Ministerien, Entschädigung). Klicken zum manuellen Suchen; automatischer Scrape nicht möglich (JSF-Session-Login).`,
    confidence: 0.3,
    payload: { deep_link: true, query: full, archive: LABEL },
  });

  // Zusätzlich: nur Nachname (breiter) + Hinweis auf BDC-Signaturen
  if (firstGiven) {
    results.push({
      source: 'barch_invenio',
      title: `${LABEL}: Nachname "${surname}" (breitere Suche)`,
      url: `${BASE}/invenio/direktsuche/?suchbegriff=${encodeURIComponent(surname)}`,
      snippet: `Breitere Suche nur über Nachname. Nützlich wenn der Treffer unter abweichender Schreibung oder ohne Vornamen erfasst ist.`,
      confidence: 0.2,
      payload: { deep_link: true, query: surname, archive: LABEL, kind: 'surname_only' },
    });
  }

  // Hinweis auf NS-Bestände mit Deep-Links
  results.push({
    source: 'barch_invenio',
    title: `${LABEL}: BDC + NSDAP-Mitgliederkartei Bestand (manuell)`,
    url: `${BASE}/invenio/metasuche/?begriff=${encodeURIComponent(full)}&bestand=BDC`,
    snippet: `Direkte BDC-Bestand-Suche (Berlin Document Center). Für NSDAP-Mitgliederkarten + Parteistatistik. Hinweis: Ein Teil des BDC-Materials ist auch über das SPIEGEL Nazi-Archiv maschinenlesbar.`,
    confidence: 0.25,
    payload: { deep_link: true, query: full, archive: LABEL, kind: 'bdc' },
  });

  return results;
}
