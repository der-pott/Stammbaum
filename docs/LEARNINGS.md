# Learnings

- 27.12.2026, Layout: Eine Kreuzung zweier Eltern-Kind-Linien hat drei mögliche Quellen, in dieser Reihenfolge prüfen: Spur der Schienen (`assignBarLanes`), Platz eines Paares über seinem Kind (`hasOverlap`), erst dann die Reihenfolge der Personen. Vier der sieben Kreuzungen im echten Baum kamen aus den ersten beiden.
- 27.12.2026, Layout: `scripts/test_layout_overlaps.js` zählt `edge-parent-remote` und die Scheidungs-Striche (`edge-slash`) als durchgezogen, gestrichelt sind nur `hypothetical` und `edge-spouse-remote`. Wer „durchgezogene Kreuzungen“ meldet, nennt die Klassen der beiden Linien.
- 27.12.2026, Daten: `edges` kann Kanten zu gelöschten Personen enthalten. Das Layout überspringt sie; wer Eltern zählt, zählt nur Personen, die im Baum stehen.
- 27.12.2026, Tests: Der Standard-Branch heißt `master`. Die echten Daten liegen nur auf dem Server; Layout-Tests nutzen `tests/fixtures/verflochtene-familien.json`.
- 27.12.2026, Layout: Von Hand verschobene Positionen liegen nur im Browser (`localStorage`) und sind Abstände zum automatischen Platz. Nach PR 14 zeigte ein Browser mit alten Abständen Überlagerungen, die kein Test sah, weil Tests ohne gespeicherte Positionen zeichnen. Seitdem tragen sie die Signatur ihres Layouts (`sb-pos-overrides-v2`) und verfallen, wenn Daten oder `LAYOUT_VERSION` sich ändern. Wer die Platzierung ändert, erhöht `LAYOUT_VERSION`.
- 27.12.2026, Auslieferung: Cloudflare gibt Skripten und Styles vier Stunden Browser-Cache, egal was nginx sendet; nur `index.html` kommt immer frisch. Nach jeder Änderung an `public/stammbaum.js`, `styles.css` oder `layout_geom.js`: `node scripts/stamp_assets.mjs`, sonst schlägt `tests/asset_versions.test.mjs` fehl.
- 27.12.2026, Prüfung: `scripts/screenshot_layout.cjs --file <baum.json>` zeichnet im Browser auch mit alten gespeicherten Positionen und nach „Auto-Ausrichten“ und zählt Herzen auf Personen mit. Die echten Daten dafür kommen aus einer Kopie der Server-Datenbank und bleiben außerhalb des Repos.
- 29.12.2026, Layout: Die Verdichtung (`compactLayout`) kennt nur Personen, keine Linien. Unter Eltern, deren Kind bei seinem Ehepartner in einem anderen Zweig steht, ist die Reihe leer, dort läuft aber die lange Linie zu diesem Kind. `slotContour` hält diesen Platz frei (`awayKidsOfAnchor`), sonst rutscht der Nachbarzweig darunter und seine Geschwisterlinie läuft dicht neben der langen Linie. Der Baum wird dadurch breiter, das ist gewollt.

<!-- platform-cos:verfahren:anfang -->
## Bewaehrte Verfahren (automatisch, nicht von Hand aendern)

- A3.T3 (2026-12-25, ui-ux): Linien-Geometrie ohne Renderer-Umbau messen: `renderTree()` im vm-Sandbox mit einem aufzeichnenden DOM-Stub laufen lassen und die Attribute `d`, `x1` und `y1` aus `g.edges` auslesen.
- A3.T4 (2026-12-25, ui-ux): Layout-Änderungen ohne Browser prüfen: `createRenderer().render(tree, overrides)` plus `measure()` aus scripts/layout_harness.mjs; `makeTree(seed)` liefert reproduzierbare Fuzz-Bäume für rote Testfälle.
- A3.T5 (2026-12-25, ui-ux): To check the layout by eye, copy the real data with sqlite3 .backup, render it with createRenderer() from scripts/layout_harness.mjs, write the segments as SVG, make a PNG with ImageMagick `convert`, and mark the crossings in it; that shows the cause immediately.
<!-- platform-cos:verfahren:ende -->
