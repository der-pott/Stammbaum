# Nordstern: Stammbaum

Stand: 2026-12-12. Abgeleitet aus dem, was im Repo steht. Jede Aussage nennt ihre Quelle in Klammern. Was sich nicht belegen lässt, steht unter „Offen".

## Zweck

Ein privater, gepflegter Familien-Stammbaum unter `stammbaum.p-m-pott.de`: Personen und ihre Beziehungen (Eltern → Kind, Ehepartner) werden erfasst und als lesbarer Baum dargestellt (README.md „Features"; Commits `1a8ca0d`, `b68b9a5`).

Jede Person ist ein belegtes Dossier mit Lebensdaten, Wohnorten, Berufen, Ausbildung, Militär, Anekdoten und verknüpften Urkunden und Fotos. Jedes Datum lässt sich auf eine Quelle zurückführen (CLAUDE.md „Quellen in `notes`", „Dokumente ausschlachten"; Commits `b49bb20`, `6f16e97`).

KI und Web-Recherche helfen beim Finden und Einordnen von Hinweisen. Sie entscheiden nichts. Ein Mensch bestätigt jeden Vorschlag (README.md „KI-Setup"; CLAUDE.md „KI-Update-Button pro Person").

## Zielgruppe

- **Editor:** pflegt den Baum mit vollem Zugriff. Das ist Max als Betreiber (README.md „Auth (PIN)"; CLAUDE.md „Inbox-Ordner", „Als Editor einloggen"; Commit `4f91066`).
- **Viewer:** Familienmitglieder mit reinem Lesezugriff über PIN (README.md „Auth (PIN)"; `api/server.js` Rollenprüfung `editor`/`viewer`).

## Erfolgskriterien

Jedes Kriterium ist durch einen Test, einen Aufruf oder eine Stichprobe prüfbar.

1. **Nur eingeloggte Nutzer sehen Daten.** Ohne Session liefert jede API-Route außer `/api/auth/*` und `/api/health` 401. Ein Viewer kann nichts schreiben. Prüfung: `GET /api/persons` ohne Cookie → 401; `POST /api/persons` mit Viewer-Cookie → Fehler (README.md „Auth (PIN)"; Commit `4f91066`).
2. **Der Baum ist lesbar.** Das Layout hat keine überlappenden Knoten. Prüfung: `node scripts/test_layout_overlaps.js` meldet 0 Überlappungen auf den echten Daten (Commits `7b42ccc`, `bd378a9`; Skript `scripts/test_layout_overlaps.js`, `scripts/fuzz_layout.js`).
3. **Der Baum ist auf dem Telefon nutzbar.** Er passt auf dem Telefon in der Höhe, lässt sich horizontal schieben, und der Detail-Dialog lässt sich schließen. Prüfung: Browser-Stichprobe bei Telefon-Viewport (Commits `a6cf57a`, `b638e48`, `e3bdac2`).
4. **Jede Person ist belegt.** Jede Person hat in `notes` eine Quellenangabe, und jedes hochgeladene Dokument hängt an allen betroffenen Personen. Fakten daraus stehen als strukturierte Einträge (`residences`, `jobs`, `education`, `military`), nicht nur im Freitext. Prüfung: Stichprobe über `GET /api/persons` und `/api/person-images` (CLAUDE.md „Quellen in `notes`", „Bilder immer verknüpfen", „Dokumente ausschlachten").
5. **KI ändert nichts ohne Bestätigung.** `POST /api/persons/:id/ai-review` speichert nur Vorschläge in `ai_reviews`; Daten ändern sich erst nach `POST /api/ai-reviews/:id/apply`. Widersprüche sind nur Info. Prüfung: nach einem ai-review ändert sich keine Zeile in `persons`, `edges` oder den Unterressourcen (CLAUDE.md „KI-Update-Button pro Person"; Commit `3aa9ff7`).
6. **Recherche bleibt ehrlich und nicht fragil.** Blockierte Quellen liefern eine `needs_firecrawl`-Card statt eines Absturzes. Alle HTML-Scraper laufen über `fetchPage()` und nicht über direktes `fetch`. Prüfung: `grep` auf direkte `fetch`-Aufrufe in `api/sources/*.js` und ein Lauf gegen eine blockierte Quelle (CLAUDE.md „Scrape-Backend-Wechsel"; Commits `c598caa`, `6714705`).

## Abgrenzung

Das ist Stammbaum nicht und tut es nicht:

- **Kein öffentliches Angebot.** Ohne PIN sind alle Daten gesperrt (README.md „Auth (PIN)"). Gesundheitsereignisse sind nur für den Editor sichtbar (`api/server.js` Kommentar „Health events are editor-only for viewer too (privacy)").
- **Keine automatische Datenübernahme.** KI-Vorschläge, Recherche-Treffer und Bestätigen-Schritte brauchen eine menschliche Entscheidung (CLAUDE.md „KI-Update-Button pro Person"; Commits `a51ffad`, `ee83c00`).
- **Kein Umgehen von Sperren.** Scraper behalten ihre ehrliche Kennung (Commit `c598caa`: „keep honest identity (etiquette, not circumvention)").
- **Keine Build-Pipeline im Frontend.** `public/` ist statisch und braucht keinen Build-Schritt (README.md „Struktur").
- **Kein Mehrmandanten-Dienst.** Ein Baum, eine SQLite-Datenbank auf dem VPS (README.md „Struktur": `data/` SQLite-Volume).

## Offen

Aus den Quellen nicht ableitbar. Nicht erfunden und nicht als Rückfrage an Max gestellt:

- **Messbare Ziele:** Zahlen wie Zahl der Personen, Zahl der Generationen, Abdeckung der Quellenangaben oder Zahl der Viewer stehen nirgends.
- **Kreis der Viewer:** Das Repo sagt „Familien-Stammbaum", nennt aber keine Personen oder Zweige als Zielgruppe.
- **Datenschutz lebender Personen:** Es gibt keine Regel dazu, was Viewer über lebende Verwandte sehen dürfen. Belegt ist nur die Einschränkung bei Gesundheitsereignissen.
- **Tests und CI:** `api/package.json` hat nur `start`. Es gibt keine automatisierten API-Tests. `scripts/test_layout_overlaps.js` braucht eine laufende Instanz. Ob Kriterien 1, 4, 5 und 6 automatisiert werden sollen, ist offen.
- **GEDCOM:** `api/gedcom.js` und ein Import-Endpunkt existieren (Commit `2c2edff`). Ob Import oder Export ein Ziel ist, steht nirgends.
- **KI-Kosten und Betrieb:** Es gibt ein Rate-Limit (10 Calls pro Minute pro IP, README.md), aber kein Budget. Auch ein Ziel für Verfügbarkeit, Backup oder Wiederherstellung der SQLite-Daten fehlt.
- **Layout-Richtung:** Die Historie zeigt mehrere zurückgenommene Layout-Versuche (Dagre, Pyramide, Ego-zentriert; Commits `ea03377`, `41fdb12`, `032f68c`). Welche Darstellung als Ziel gilt, ist offen. Der aktuelle Stand ist das Dynastie-Layout mit Drag-and-Drop (Commits `b68b9a5`, `f8fe43e`).
- **Repo-Hygiene:** README und Deploy nennen `der-pott/Stammbaum` und `scripts/deploy.sh`. Der Standard-Branch heißt hier `master`, der Auftrag spricht von `main`.
