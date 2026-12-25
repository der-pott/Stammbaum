# Layout-Messung Linien und Güte (A3.T3)

Bezug: NORTHSTAR-Erfolgskriterium 2, Anforderung A-003 K1/K2. Grundlage: `docs/analyse/layout-ist.md`.

## Werkzeug

- `public/layout_geom.js`: ES-Modul ohne Build, im Browser per `<script type="module">` (`window.LayoutGeom`), in Node per `import`. Erkennt kollineare Überlappungen durchgezogener Linien, durchgezogene Linien durch Avatar oder Namensblock eines Knotens, Kreuzungen und Gesamtbreite.
- `scripts/test_layout_overlaps.js`: läuft `computeLayout()` und `renderTree()` aus `public/stammbaum.js` unverändert gegen einen Daten-Export, ohne laufende Instanz. Es hat keinen Produktions-Default mehr.
- Tests: `tests/layout_lines.test.mjs` (läuft in `make check`).

Aufruf auf einer Kopie der echten Daten:

```
sqlite3 -readonly data/stammbaum.db ".backup $TMPDIR/copy.db"
node scripts/test_layout_overlaps.js --db $TMPDIR/copy.db      # oder --file export.json
```

Definitionen: Gestrichelte Linien (hypothetisch) zählen nicht als durchgezogen. „Durch Knoten“ prüft Avatar-Kreis und Namensblock (68 px unter dem Avatar), jeweils 1 px eingerückt; die Ehelinien der Upstream-Paare (Ursache U8) laufen durch ihre eigenen Avatare und zählen deshalb mit. Kreuzungen sind echte Schnitte zweier verschiedener Linien (T-Stöße zählen nicht).

## Vorher-Stand (Kopie der echten Daten, 64 Personen, Stand 2026-12-25, Layout unverändert)

| Messgröße | Wert |
|---|---|
| Knoten-Ueberlappungen vorher | 0 |
| Linien-Ueberlappungen vorher | 12 (4 kollinear, 8 durch Knoten) |
| Kreuzungen vorher | 3 |
| Breite vorher | 6190 px |

Die kollinearen Fälle sind Balken auf y=490 (Pott/Heinicke und Elsner, U1/U3), y=750 (Flegel, U2) und y=1010 (Göhre, U2). Die 8 Treffer „durch Knoten“ sind die Mitte-zu-Mitte-Ehelinien der Upstream-Paare (U8: Pott, Slatosch, Flegel und zwei weitere Paare). Das deckt sich mit der Ist-Aufnahme (4 kollinear, 3 Kreuzungen).

## Nachher-Stand

Offen. Wird in den Folgetasks von A-003 nach der Layout-Korrektur eingetragen.
