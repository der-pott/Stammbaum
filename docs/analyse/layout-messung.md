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

## Nachher-Stand (A3.T4, Kopie der echten Daten, 64 Personen, Stand 2026-12-25)

Aufruf: `node scripts/test_layout_overlaps.js --db $TMPDIR/copy.db` (Exit 0).

| Messgröße | Wert |
|---|---|
| Knoten-Ueberlappungen nachher | 0 |
| Linien-Ueberlappungen nachher | 0 (0 kollinear, 0 durch Knoten) |
| Kreuzungen nachher | 12 |
| Breite nachher | 6190 px |

Knoten-Ueberlappungen nachher: 0
Linien-Ueberlappungen nachher: 0

Was geändert wurde (`public/stammbaum.js`):

- Eigene Spur je Eltern-Paar: Alle Kinder-Schienen einer Generationslücke (auch die Abwürfe der Upstream-Paare) bekommen über `assignBarLanes()` eine eigene Höhe, sobald sich ihre x-Bereiche überschneiden oder bis auf 12 px berühren. Der Abstand beträgt 10 px. Unter den freien Spuren nimmt jede Schiene die mit den wenigsten Kreuzungen. Gleiche x-Lage von Abwurf und Kinderlinie kostet am meisten (U1 bis U5).
- Ehelinien laufen von Avatarrand zu Avatarrand, auch bei Upstream-Paaren (U8). Liegt ein fremder Knoten zwischen den Partnern, führt `spouseRoute()` die Linie über die Zeile hinweg: Sie verlässt die Avatare 14 px zum Partner hin versetzt am oberen Rand, damit sie nicht auf der Kinderlinie liegt.
- Ehebögen zwischen zwei Ankern beginnen und enden oben am Avatar statt in seiner Mitte (U6). Remote-Elternbögen beginnen unter dem Namensblock (U7).
- Drag-and-Drop bleibt erhalten. Nach dem Anwenden der Verschiebungen weichen die Nachbarn in der Zeile nach rechts aus, und `slotPos` folgt den Knoten. So entstehen auch nach einem Ziehen keine Knoten-Überlappungen.

Messgrundlage geändert: Als „gestrichelt“ gelten jetzt nur noch die Klassen, die `styles.css` wirklich strichelt (`hypothetical`, `edge-spouse-remote`). `edge-parent-remote` ist laut CSS durchgezogen und zählt seit A3.T4 mit. Der Vorher-Stand ist mit dieser Regel nachgemessen und bleibt unverändert: 12 Linien-Überlappungen, 3 Kreuzungen.

Kreuzungen sind von 3 auf 12 gestiegen. Das ist die Kehrseite der getrennten Spuren: Vorher lagen die Schienen kollinear übereinander und zählten als Überlappung, nicht als Kreuzung. Jetzt kreuzen sich die Schienen sichtbar, bleiben aber unterscheidbar. Die meisten Kreuzungen hängen an den langen Satelliten-Schienen (U3) und an den Lücken (U10). Beide sind nicht Teil dieses Tasks.

## Fuzz-Lauf (A3.T4)

`node scripts/fuzz_layout.js 300` prüft die Seeds 1 bis 300. Jeder Baum läuft einmal wie gelegt und einmal nach einem simulierten Ziehen eines Knotens (dx aus dem Seed, ±50 bis 300 px), also 600 Bäume mit 7144 Knoten:

| Messgröße | vorher (Layout A3.T3) | nachher |
|---|---|---|
| Knoten-Ueberlappungen | 163 (alle nach Ziehen) | 0 |
| Linien-Ueberlappungen | 1584 (16 kollinear, 1568 durch Knoten) | 0 |
| Kreuzungen (nur Güte) | 233 | 359 |

Der Generator ist jetzt deterministisch (`makeTree` in `scripts/layout_harness.mjs`, IDs aus dem Seed). Ein Seed liefert also immer denselben Baum.

## Automatische Ausrichtung (A3.T5)

Läuft beim Laden in `computeLayout()` (`public/stammbaum.js`) ohne Klick, vor den Drag-and-Drop-Verschiebungen:

- Geschwister nach Schwerpunkt: Geburtsreihenfolge bleibt die Regel. Ein Geschwister, dessen Slot mit einem anderen Wurzel-Teilbaum verbunden ist (Eltern des Ehepartners, Ehe oder Eltern über Teilbäume hinweg), rückt auf die Seite, auf der dieser Teilbaum steht. Schlüssel = mittlere Richtung (-1 links, +1 rechts) in der Wurzel-Reihenfolge. Eine stabile Sortierung hält bei gleichem Schlüssel die Geburtsreihenfolge.
- Kompaktierung nach Tidy-Tree (Reingold-Tilford, siehe `docs/recherche/layout-github.md`, Empfehlung 2): Von unten nach oben bekommt jeder Teilbaum eine Kontur (je Zeile linker und rechter Rand). Er rückt an seinen linken Nachbarn heran, bis die Konturen den Abstand halten (32 px Geschwister, 56 px Familien). Dann werden die Kinder wieder unter den Eltern zentriert. Platz für die Upstream-Paare über ihrem Kind ist Teil der Kontur.
- Kinder, deren Eltern nur Satelliten sind, zählen als Teil des Elternteilbaums und nicht zur Wurzelreihe. Ein Knoten links vom Rand (Upstream-Paar) verschiebt den Baum nach rechts, statt abgeschnitten zu werden.
- Deterministisch: Es gibt keinen Zufall, nur Daten und feste Gleichstand-Regeln (Geburtsjahr, x, id). Die Bewertung läuft ohne die gespeicherten Drags. Die manuellen `posOverrides` (dx) kommen danach unverändert dazu. Tests: `tests/layout_lines.test.mjs`, „Ausrichtung: …“.

### Güte-Tabelle (Kopie der echten Daten, 64 Personen, Stand 2026-12-25)

Aufruf: `node scripts/test_layout_overlaps.js --db $TMPDIR/copy.db` (Exit 0). „Vorher“ ist der Stand nach A3.T4 (direkt vor dieser Änderung). Der Stand A3.T3 steht zum Vergleich daneben.

| Messgröße | A3.T3 | Vorher (A3.T4) | Nachher (A3.T5) |
|---|---|---|---|
| Knoten-Ueberlappungen | 0 | 0 | 0 |
| Linien-Ueberlappungen | 12 | 0 | 0 |
| Kreuzungen | 3 | 12 | 7 |
| Breite | 6190 px | 6190 px | 4454 px |

Kreuzungen vorher: 12
Kreuzungen nachher: 7
Breite vorher: 6190 px
Breite nachher: 4454 px

Die Höhe bleibt gleich: Es gibt dieselben Generationszeilen, also passt der Baum auf dem Telefon (390x844) weiter in der Höhe. Er wird schmaler und lässt sich weiter horizontal schieben.

### Fuzz und Beispielbäume

| Messgröße | Vorher (A3.T4) | Nachher (A3.T5) |
|---|---|---|
| Fuzz 300 Seeds mit Drag (600 Bäume): Knoten- / Linien-Ueberlappungen | 0 / 0 | 0 / 0 |
| Fuzz 300 Seeds mit Drag: Kreuzungen | 359 | 215 |
| Seeds 1-100 ohne Drag: Kreuzungen (Test-Schwelle ≤ 20) | 24 | 10 |
| Seeds 1-100 ohne Drag: Breite gesamt (Test-Schwelle ≤ 88000 px) | 94779 px | 85502 px |
| Beispiel `crossFamilies` (Einheirat aus Nachbarfamilie): Kreuzungen | 2 | 0 |
| Beispiel `staggered` (Teilbäume in verschiedenen Generationen breit): Breite (Schwelle ≤ 1100 px) | 1320 px | 1008 px |
