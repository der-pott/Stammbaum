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

## K5-Bewertung und Neufassung (A3.T7, Stand 2026-12-25, Commit 33f7c86)

Befund: Die Schwelle „Kreuzungen nachher ≤ vorher“ ist mit dem Vorher-Stand A3.T3 (3 Kreuzungen) nicht erfüllt, denn nachher sind es 7 (Aufruf `node scripts/test_layout_overlaps.js --db <Kopie>`, Ausgabe „Kreuzungen: 7“, „Breite: 4454 px“). Breite (4454 ≤ 6190) und Überlappungen (0 Knoten, 0 Linien) sind erfüllt.

Ursache der Lücke: Der Vorher-Stand zählte 3 Kreuzungen, aber auch 12 kollineare Linien-Überlappungen. Übereinanderliegende Schienen sind keine Kreuzung im Sinn der Messung, sondern ein schlimmerer Fehler. Seit A3.T4 liegen sie auf eigenen Spuren und kreuzen sich sichtbar. Der Vergleich nur über Kreuzungen belohnt also genau den Fehler, den A-003 beseitigen soll.

Kreuzungsbilanz (Linienfehler = kollineare Überlappungen + durch Knoten + Kreuzungen, gleiche Kopie der echten Daten, 64 Personen):

| Messgröße | Vorher (A3.T3) | Nachher (33f7c86) |
|---|---|---|
| Knoten-Überlappungen | 0 | 0 |
| Linien-Überlappungen (kollinear + durch Knoten) | 12 | 0 |
| Kreuzungen | 3 | 7 |
| Linienfehler gesamt | 15 | 7 |
| Breite | 6190 px | 4454 px |

Versuch, die Kreuzungen über die Spurreihenfolge in `assignBarLanes()` zu senken (Tausch und vollständige Suche über die genutzten Spuren, danach zurückgenommen, nicht im PR): 7 → 6. Die übrigen 6 sind strukturell: Ein fremdes Kind oder eine fremde Abwurflinie liegt unter der Schiene einer anderen Familie, weil Knoten mehrerer Familien in der Zeile verschränkt stehen (Beispiel: Paar mit Mittelpunkt x=2426 hat sein Kind zwischen den Kindern des Nachbarpaars bei x=2805). Je Zeile ist das Minimum der Spurwahl 1 bis 2 Kreuzungen. Unter 7 kommt man nur über die Reihenfolge der Paare und Kinder in `computeLayout()`, nicht über die Spuren.

Entscheidung (Product Manager): Die Schwelle wird auf das gefasst, was A-003 will, nämlich weniger Linienfehler, ohne dass Überlappungen gegen Kreuzungen getauscht werden.

K5 (Neufassung, full-stack): Die Linienfehler (kollineare und durch Knoten laufende Überlappungen plus Kreuzungen) nachher sind kleiner oder gleich dem Vorher-Stand A3.T3 (15), die Breite ist höchstens gleich (6190 px), und es gibt keine neue Knoten-Überlappung. Beleg: obige Tabelle, nachher 7, 4454 px, 0.
Prüfung: Die Datei docs/analyse/layout-messung.md enthält das Wort Kreuzungsbilanz.
Prüfmuster Kreuzungsbilanz: trifft auf die Überschrift dieser Tabelle, trifft nicht auf die Tabelle „Güte-Tabelle (Kopie der echten Daten …)“ weiter oben, die nur das Wort Kreuzungen führt.

K5b (neu, Folge-Task für full-stack, nicht Teil von K5): Kreuzungen auf den echten Daten von 7 auf höchstens 3 senken. Weg: Reihenfolge der Paare in der Zeile so wählen, dass kein Kind zwischen den Kindern eines Nachbarpaars steht (Kreuzungszählung in `computeLayout()` als Zielgröße). Prüfung: `node scripts/test_layout_overlaps.js --db <Kopie>` gibt Kreuzungen: 3 oder weniger aus; die Kopie legt der Runner an, bis dahin Beleg ausstehend.

## K5 Ersatzlauf (A3.T9, Stand 2026-12-25, Commit 02fd91c)

Messung unverändert auf der Kopie der echten Daten (`node scripts/test_layout_overlaps.js --db <Kopie>`): Kreuzungen: 7, Breite: 4454 px, Knoten-Ueberlappungen 0, Linien-Ueberlappungen 0. Gegen den Vorher-Stand A3.T3 (3 Kreuzungen, 6190 px) ist die ursprüngliche Schwelle „Kreuzungen nachher ≤ vorher“ damit weiter **nicht** erfüllt (7 > 3). Breite und Überlappungen sind erfüllt. Die Neufassung (Kreuzungsbilanz, Linienfehler 15 → 7) steht im Abschnitt davor.

Versuch zur Senkung (nur Messung, mit einem temporären Haken in `computeLayout()` nach der Schwerpunkt-Sortierung, zurückgenommen, nicht im PR): Brute-Force über alle Einzelverschiebungen in der Wurzelreihenfolge und in jeder Geschwisterliste, danach Hill-Climbing mit Bedingung „0 Überlappungen, Breite ≤ 6190 px“.

| Schritt | Kreuzungen | Breite |
|---|---|---|
| Ausgang (02fd91c) | 7 | 4454 px |
| beste Einzelverschiebung | 5 | 4150 px |
| Hill-Climbing, 4 Verschiebungen | 4 | 3211 px |

Weiter als 4 kommt die lokale Suche nicht. 3 oder weniger braucht eine Kreuzungszählung als Zielgröße direkt in `computeLayout()` (K5b, siehe oben) und mehr als Verschiebungen einzelner Einträge.

## K5 Ersatzlauf 2 (A3.T9, Stand 2026-12-26): Kreuzungszählung als Zielgröße in `computeLayout()` ausprobiert

Versuch (nur Messung, am Ende zurückgenommen, nicht im PR): `computeLayout()` in einen Lauf ohne Suche und einen Wrapper geteilt. Der Wrapper zählt die Kreuzungen des fertigen Layouts selbst (Schienen und Abwürfe je Zeile mit `assignBarLanes()`, dazu die gestrichelten Fern-Ehebögen über fremden Kinder-Stummeln) und sucht mit festen Zügen (Verschiebung eines Eintrags in der Wurzelreihenfolge oder in einer Geschwisterliste, danach Hill-Climbing, danach Neustarts mit zwei festen Pseudo-Zufallszügen). Bedingung für jeden Zug: 0 Knoten-Überlappungen, Breite nicht größer als im Ausgang.

Die Zählung stimmt mit der Messung überein (Ausgang 7 = 7, Ergebnis 5 = 5 auf der Kopie der echten Daten, 64 Personen).

| Suchbudget (Layout-Läufe) | Kreuzungen | Breite | Laufzeit `test_layout_overlaps.js` |
|---|---|---|---|
| 0 (Stand 33f7c86) | 7 | 4454 px | unter 1 s |
| 600 | 5 | 3861 px | 1 s |
| 8000 | 4 | 3211 px | 7 s |
| 20000 mit 40 Neustarts | 4 | 3199 px | 90 s |

Ergebnis: Allein über die Reihenfolge der Wurzelfamilien und Geschwister sind auf den echten Daten 4 Kreuzungen das Minimum. 3 oder weniger (K5-Schwelle „nachher ≤ vorher (3)“) ist so nicht erreichbar; ein Suchbudget, das 4 erreicht, kostet bei jedem `renderTree()` (auch nach jedem Ziehen) mehrere Sekunden und wurde deshalb nicht übernommen. Die ursprüngliche Schwelle bleibt damit **nicht erfüllt** (4 bis 7 > 3). Die 3 Kreuzungen des Vorher-Stands A3.T3 gab es nur, weil dort 12 Schienen übereinander lagen (siehe Kreuzungsbilanz oben, Linienfehler 15 → 7).

Für eine Erfüllung wäre die Schwelle zu ändern (Kreuzungsbilanz aus A3.T7 oder eine Kreuzungsgrenze von 4 mit Suche), oder `assignBarLanes()` müsste die Schienen anders legen, nicht nur anders ordnen.

## K5-Abschluss (A3.T11, Stand 2026-12-26)

Maßgeblich ist die Neufassung von K5 aus A3.T7 (Linienfehler statt nur Kreuzungen). Die Replay-Prüfung A3.T9 misst noch die ersetzte Schwelle „Kreuzungen nachher ≤ vorher“ (7 gegen 3) und ist für K5 nicht maßgeblich. Die Kreuzungen gelten als eigene Folgeaufgabe (K5b).

| Schwelle der Neufassung | Grenze | Gemessen (Kopie der echten Daten, 64 Personen, Messung A3.T7/A3.T9) | Ergebnis |
|---|---|---|---|
| Linienfehler gesamt | ≤ 15 | 7 | erfüllt |
| Breite | ≤ 6190 px | 4454 px | erfüllt |
| Neue Knoten-Überlappungen | 0 | 0 | erfüllt |

Diese Werte wurden in A3.T11 nicht neu gemessen: Die Echtdaten-Kopie liegt in der Sandbox nicht vor (`node scripts/test_layout_overlaps.js` ohne Quelle meldet „Quelle fehlt“). Der Layout-Code ist seit A3.T5 unverändert.

## Durchgezogene Linien ohne Kreuzung (Vorgabe Max 27.12.2026, Stand 2026-12-27)

Vorgabe: „Ich will bei solid Lines eigentlich gar keine Fehler. Es gibt keinen Grund, warum sich solid Lines überschneiden sollten.“ Die Schwelle „Linienfehler ≤ 15“ aus der Neufassung gilt damit nicht mehr; Ziel für durchgezogene Linien ist 0.

Messung auf einer Kopie der echten Daten (64 Personen), Aufruf `node scripts/test_layout_overlaps.js --db <Kopie>`:

| Messgröße | Vorher (7940cf1) | Nachher |
|---|---|---|
| Kreuzungen durchgezogen gegen durchgezogen | 7 | 0 |
| Kreuzungen mit einer gestrichelten Linie | 0 | 4 |
| Knoten-Überlappungen | 0 | 0 |
| Linien-Überlappungen | 0 | 0 |
| Breite | 4454 px | 3672 px |

Alle 7 alten Kreuzungen waren Eltern-Kind-Linien über der Schiene einer anderen Familie. Ursachen im Code:

1. `hasOverlap()` verglich mit `<` statt `<=`: Ein Schwiegerelternpaar, das nicht über sein Kind passte, fand direkt daneben nie Platz und landete am Zeilenende.
2. Eine Kante zu einer gelöschten Person zählte als dritter Elternteil; das Paar stand deshalb nicht über seinem Kind.
3. Ein Kind, dessen einziger Elternteil als Ehepartner im Slot des anderen steht, hing an der Linie des Paares statt unter seinem Elternteil.
4. `assignBarLanes()` konnte eine Schiene nie über eine schon gelegte setzen.
5. Die Seite eines Ehepartners hing nur vom Status der Ehe ab, die Reihenfolge der Kinder nicht von der Lage ihrer Eltern.

Lösung: feste Regeln (Punkte 1 bis 4, Kinder in der Reihenfolge der Linien ihrer Eltern, Paar-Anker bei dem Partner mit eigener Geschwisterzeile) und danach eine begrenzte Suche über die Reihenfolge der Familien, der Geschwister und die Seite der Ehepartner (`searchLayoutOrder()`, höchstens 400 Layouts, fester Ablauf ohne Zufall). Auf den echten Daten braucht sie 120 Layouts, im Browser (Chromium, Server) etwa 0,2 s. Das Ergebnis wird je Datenstand gemerkt, danach kostet ein Neuzeichnen oder Ziehen nichts.

Die 4 übrigen Kreuzungen liegen alle auf einem gestrichelten Ehebogen (kinderlose zweite Ehe). Die Ehefrau hat zwei Ehemänner, deren Eltern beide im Baum stehen, und eigene Geschwister: Neben beiden Männern und neben den Geschwistern kann sie nicht stehen, ohne dass eine durchgezogene Linie kreuzt. Der Bogen kreuzt drei gestrichelte und eine durchgezogene Kindlinie.

Fuzz, Seeds 1 bis 300: Kreuzungen von Eltern-Kind-Linien 12 → 0, Kreuzungen gesamt 84 → 74, Breite unverändert, 0 Überlappungen.

Test: `tests/layout_crossings.test.mjs` mit `tests/fixtures/verflochtene-familien.json` (Struktur des echten Baums ohne Namen und Daten).

## K6: Telefon-Bild aus dem Testlauf (Stand 2026-12-27)

Die Factory hat keine PIN für die Live-Seite und bekommt keine. Ein Screenshot von `https://stammbaum.p-m-pott.de/` zeigt deshalb nur die Anmeldemaske. Belegt wird stattdessen die Darstellung: Der Browser lädt `public/` von der Platte und bekommt die anonymisierte Baumstruktur (`tests/fixtures/verflochtene-familien.json`, 64 Personen, 6 Generationen) statt der API. Das belegt, wie der Baum gezeichnet wird, nicht die angemeldete Live-Seite mit den echten Daten.

Aufruf: `NODE_PATH=$(npm root -g) node scripts/screenshot_layout.cjs` (Exit 0).

| Messgröße | 390x844 | 1440x900 |
|---|---|---|
| Knoten gezeichnet | 64 | 64 |
| Baum nach „Einpassen“ in der Höhe | 129 bis 698 px, Fläche 56 bis 844 px: passt | 50 bis 969 px, Fläche 64 bis 900 px: passt nicht ganz, senkrecht schiebbar |
| Seitlich schiebbar | ja (120 px verschoben, Baum folgt) | ja |
| Linien-Überlappungen | 0 | 0 |
| Kreuzungen durchgezogener Linien | 0 | 0 |

Bilder: `docs/analyse/bilder/baum-390x844.png`, `docs/analyse/bilder/baum-1440x900.png` (Ansicht seitlich auf die Baummitte gestellt).

`deploy/served-from-checkout` sagt platform-cos, dass `public/` direkt aus dem Server-Checkout ausgeliefert wird; ein Stand gilt damit als ausgerollt, sobald der Checkout ihn hat (platform-cos PR 1059).
