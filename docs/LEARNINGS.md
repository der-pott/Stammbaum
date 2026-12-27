# Learnings

- 27.12.2026, Layout: Eine Kreuzung zweier Eltern-Kind-Linien hat drei mögliche Quellen, in dieser Reihenfolge prüfen: Spur der Schienen (`assignBarLanes`), Platz eines Paares über seinem Kind (`hasOverlap`), erst dann die Reihenfolge der Personen. Vier der sieben Kreuzungen im echten Baum kamen aus den ersten beiden.
- 27.12.2026, Layout: `scripts/test_layout_overlaps.js` zählt `edge-parent-remote` und die Scheidungs-Striche (`edge-slash`) als durchgezogen, gestrichelt sind nur `hypothetical` und `edge-spouse-remote`. Wer „durchgezogene Kreuzungen“ meldet, nennt die Klassen der beiden Linien.
- 27.12.2026, Daten: `edges` kann Kanten zu gelöschten Personen enthalten. Das Layout überspringt sie; wer Eltern zählt, zählt nur Personen, die im Baum stehen.
- 27.12.2026, Tests: Der Standard-Branch heißt `master`. Die echten Daten liegen nur auf dem Server; Layout-Tests nutzen `tests/fixtures/verflochtene-familien.json`.
