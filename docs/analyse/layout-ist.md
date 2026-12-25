# Layout Ist-Aufnahme: Ursachen der Linien-Überlappungen (A3.T1)

Bezug: NORTHSTAR-Erfolgskriterium 2 „Der Baum ist lesbar. Das Layout hat keine überlappenden Knoten.", Anforderung A-003 K3.
Stand des Codes: Branch `feat/A3.T1-work`, `public/stammbaum.js` (5173 Zeilen). Es wurde **kein Code geändert**.

## 1. Vorgehen und Messmethode

- Lokale Instanz: statischer Server unter `$TMPDIR` (nicht im Repo) liefert `public/` aus und beantwortet `/api/tree` und `/api/auth/me` aus einer **Kopie** von `data/stammbaum.db` (64 Personen, 91 Kanten, ohne gelöschte). Produktion wurde nie angesprochen. `api/` ließ sich nicht starten (kein `node_modules`, kein `better-sqlite3`). Der Baum-Endpunkt wurde deshalb 1:1 aus der DB-Kopie nachgebaut (`SELECT` aus `api/server.js:507-519`). Das Frontend ist unverändert.
- Gerendert wurde mit dem echten `renderTree()` in Chromium (Playwright). Aus dem erzeugten SVG (`#tree g.edges`) wurden alle `line`/`path`-Segmente und aus `g.nodes` die Teilboxen (Avatar-Kreis, Name, Daten, „geb."-Zeile) gelesen und geometrisch ausgewertet:
  - **kollinear**: zwei achsenparallele Segmente verschiedener Kanten auf derselben Linie, Überlappung > 2 px;
  - **durch Knoten**: Segment schneidet Avatar oder Beschriftung eines Knotens (1 px Rand abgezogen);
  - **Kreuzung**: echter Schnitt zweier Segmente verschiedener Kanten;
  - **Zentrierung**: Versatz zwischen Eltern-Abwurf und Mitte der Kinder-Balkenenden;
  - **Lücken**: horizontaler Abstand benachbarter Knoten einer Zeile.
- Fuzz-Fälle: Die `makeTree(seed)`-Funktion aus `scripts/fuzz_layout.js` wurde unverändert übernommen. Nur `Math.random()` (dort nur für das Suffix der IDs, `fuzz_layout.js:13`) wurde durch einen festen LCG ersetzt, damit ein Seed immer denselben Baum liefert: `s=(seed*2654435761)>>>0; r=()=>(s=(s*1664525+1013904223)>>>0, s/2**32)`. Ein „Fuzz-Seed" bezeichnet unten diese Variante. Personen heißen darin `P<n> Fam0…`, `M<n>`, `X<n>` (Ex), `UF<n>`/`UM<n>` (Upstream-Paar).
- Personen-IDs der echten Fälle sind die ersten 8 Zeichen der UUID in der DB-Kopie.
- Die Messskripte liegen bewusst nicht im Repo (Auftrag: kein Code). Sie sind als Folgeauftrag sinnvoll (siehe Abschnitt 5).

### Gesamtbefund

| Datensatz | Knoten-Überlappungen (bestehende Prüfung) | kollinear überlagerte Balken | Kreuzungen | Zentrierungsfehler > 20 px | größte Lücke |
|---|---|---|---|---|---|
| echte Daten (64 Pers.) | **0** | 4 | 3 | 6 | 3117 px (Median 119 px) |
| 300 Fuzz-Seeds (1–300) | **0** | in 4 Seeds | in 8 Seeds | in 32 Seeds | 2638 px |

Die bestehende Prüfung meldet in allen 301 Bäumen „sauber"; die Linien sind es nicht.
Weitere Beobachtung: In 189 von 300 Fuzz-Seeds läuft ein Ehepartner-Bogen (U6) und in 223 von 300 Seeds die Ehelinie eines Upstream-Paares (U8) durch einen Avatar; beides ist meist unter dem Knoten verdeckt.

## 2. Ursachen

Zeilenangaben beziehen sich auf `public/stammbaum.js`.

### Ursache U1: Alle Geschwister-Balken einer Generation liegen auf derselben Höhe

- Fundstelle: `stammbaum.js:2046-2052` (`floorY = parentY + PARENT_LABEL_H`, `barY = round(max(floorY, min(ceilY, floorY+10)))`) und `:2066-2074` (Balken von `min(px, kids)` bis `max(px, kids)`).
- Mechanismus: `barY` hängt nur von der Zeile der Eltern ab, nicht von der Familie. Jede Familie zeichnet ihren Balken auf dieselbe Höhe. Sobald sich die x-Bereiche zweier Balken überschneiden, laufen sie kollinear übereinander. Man sieht nicht mehr, welcher Abwurf zu welchem Balken gehört.
- Fall (echt): Kinder von **Otto Heinrich August Pott (90028813) + Elisabeth Viktoria Pott (428b2ba3)** (Herbert Otto 306 / Günther 1030 / Erhard 1374, Balken y=490, x 306…1374) und die Birth-Linie von **Anna Bertha Gertrud Pott (f3fcaeae)**, geb. Heinicke, Eltern **August Heinicke (51e575eb) + Anna Edith Slatosch (f36ea13b)** (Balken y=490, x 502…2828). Überlappung auf x 502…1374. Anna Bertha wirkt dadurch wie ein Kind von Otto/Elisabeth.
  Dieselbe Linie y=490 trägt außerdem den Balken von **Uri Elsner (74c99775)** zu **Gisela Sehnke (d59569c3)** und **Waldtraut Flegel (743c9cb9)** (x 1848…4764), überlagert mit dem vorigen auf x 1848…2828.
- Fall (Fuzz): Seed 118 (9 Personen), Upstream-Paare `UF3/UM4` und `UF5/UM6`, Überlagerung y=246, x 512…544 (siehe U5).
- Screenshot: `bilder/u1-balken-kollinear-pott-heinicke.png`.

### Ursache U2: Kinder desselben Elternteils werden in getrennte Abwurf-Gruppen zerlegt (zwei Balken, zwei Abwurfpunkte)

- Fundstelle: `stammbaum.js:1993-2004` und `:2013-2027` (Schlüssel `${anchorId}|${other || ''}`), Abwurfpunkt je Gruppe `:2041-2044`.
- Mechanismus: Kinder mit bekanntem zweitem Elternteil bilden eine Gruppe mit Abwurf in der Paarmitte. Kinder desselben Ankers mit nur einem bekannten Elternteil (`other=''`) bilden eine zweite Gruppe mit Abwurf unter dem Anker. Beide Gruppen zeichnen eigene Balken auf demselben `barY` (U1). Die Balken der zwei Gruppen derselben Eltern überlagern sich, die Kinder-Abgänge liegen im Bereich des fremden Balkens.
- Fall (echt) a: **Hans Heinz Flegel (6c370460) + Waldtraut Flegel (743c9cb9)**: Balken mit Abwurf 4666 zu Karin Sommer / Klaus-Peter Flegel (44e71a90) / Birgit Göhre (ae8b5cda), x 4045…5287; zweiter Balken mit Abwurf 4568 (Hans Heinz allein) zu **Beate Radke (fc2ef86c)**, x 4568…6154. Überlagerung y=750, x 4568…5287. Screenshot: `bilder/u2-doppelbalken-flegel.png`.
- Fall (echt) b: **Birgit Göhre (ae8b5cda) + Wolfram Göhre (6f4e9c72)**: Abwurf 5287 (Birgit allein) zu Andrea Göhre (6a099b7f) und Julia Göhre (965c6c2d), Balken x 5062…5389; Abwurf 5384 (Paarmitte) zu Jens-Martin Göhre (53249962) und Beate Göhre (95cf5953), Balken x 5226…5698. Überlagerung y=1010, x 5226…5389. Der Abgang zu Julia liegt auf dem Balken der anderen Gruppe und liest sich als Kind des Paares. Screenshot: `bilder/u3-doppelbalken-goehre.png`.

### Ursache U3: Kinder in der Zeile des angeheirateten Partners bekommen einen sehr langen Inline-Balken zu ihrer Herkunftsfamilie

- Fundstelle: `stammbaum.js:2005-2027` (Zusatzdurchlauf „forced-satellite children"), Erzeugung der Satelliten-Regel `:800-824` und `:836-857`, Gruppierung in Zeilen `:1301-1318`.
- Mechanismus: Wer als angeheiratete Person Satellit im Slot des Partners ist, liegt dort, wo der Partner liegt (Heiratsregel). Seine Eltern liegen in einem ganz anderen Teilbaum. Der Zusatzdurchlauf zeichnet trotzdem einen durchgezogenen Inline-T-Abwurf (statt eines Bogens). Das Ergebnis ist ein Balken über Tausende Pixel, der alle Knoten und Balken der Zwischenzone überlagert. Das ist die häufigste Quelle der kollinearen Überlagerungen in den echten Daten.
- Fall (echt): Balkenlängen 2916 px (Uri Elsner → Gisela Sehnke + Waldtraut Flegel), 2326 px (Heinicke/Slatosch → Anna Bertha Gertrud Pott), 1586 px (Hans Heinz Flegel → Beate Radke), 1083 px (Gisela Sehnke + Erich Sehnke → **Iris-Andrea Pott-Sehnke (5658b02a)**). Im Screenshot U1 sichtbar (Balken läuft rechts aus dem Bild); zusätzlich `bilder/u5-kreuzung-langbalken-flegel.png`: der lange Elsner-Balken endet bei Waldtraut Flegel und liest sich dort wie das Kind von Max und Anna Flegel.
- Screenshots je Echtfall: Elsner-Balken (2916 px) `bilder/u3-satellitenbalken-elsner.png`; Iris-Andrea Pott-Sehnke (1083 px, `M857,750 H1940`) `bilder/u3-satellitenbalken-iris-andrea.png`; Heinicke/Slatosch → Anna Bertha Gertrud Pott (2326 px) `bilder/u1-balken-kollinear-pott-heinicke.png`; Hans Heinz Flegel → Beate Radke (1586 px) `bilder/u2-doppelbalken-flegel.png`.
- Fall (Fuzz): **bewusst keiner.** Der Fuzz-Generator (`fuzz_layout.js:25-83`) legt Kinder immer unter dem Elternpaar an, das sie erzeugt hat; ein Kind, das zugleich angeheiratet ist und eigene Eltern in einem fremden Teilbaum hat, kommt in `makeTree` nicht vor. Der Fall lässt sich mit dem vorhandenen Generator also nicht erzeugen (nicht nur nicht gefunden). Die vier Echtfälle oben sind die alleinigen Fälle für U3.

### Ursache U4: Upstream-Paar-Abwurf nutzt eine andere Balkenhöhe und kreuzt fremde Abwürfe

- Fundstelle: `stammbaum.js:2175-2183` (`barY = round((parentY+18 + childTopY-18)/2)`, Weg `M mx V barY H child.cx V childTopY`), seitliche Verschiebung des Paares `:1484-1519`.
- Mechanismus: Normale Familien nutzen `barY = parentY + 68 (+≤10)` (U1), Upstream-Paare die Mitte der Lücke. Die Höhen unterscheiden sich um etwa 16 px: die Linien laufen parallel und dicht nebeneinander und kreuzen sich. Weil das Paar bei Kollision seitlich verschoben wird (`hasOverlap`-Suche, ggf. bis ans Zeilenende), ist der waagerechte Weg des Abwurfs bis zu 680 px lang und schneidet fremde senkrechte Abwürfe.
- Fall (echt) a: **Josef Slatosch (3f0c40f3) + Karoline Slatosch (c1ef2279) → Ludwig Slatosch (8cf5a897)**: Weg `M3757,154 V246 H3078 V338` schneidet die Abwürfe von **Armin Rosenbaum (1416b37b)** (x 3278) und **Gertrud Rosenbaum (4a500681)** (x 3442) aus dem Balken von **Albert Karl Wilhelm + Maria Helene Rosenbaum (20e5bbd7, 94049bc9)** (Balken y=230). Screenshot: `bilder/u4-kreuzung-upstream-slatosch.png`.
- Fall (echt) b: **Max Flegel (49e91545) + Anna Flegel (8e0ab139) → Hans Heinz Flegel (6c370460)**: der Abwurf `M4589,414 V506 H4568 V598` kreuzt bei x=4589 den langen Balken y=490 aus U3. Screenshot: `bilder/u5-kreuzung-langbalken-flegel.png`.
- Fall (Fuzz): Seed 71 (18 Personen): Abwurf `M102,674 V766 H292 V858` kreuzt den senkrechten Abwurf x=144 (y 750…858) einer anderen Familie. Screenshot: `bilder/f4-kreuzung-upstream-seed71.png`.

### Ursache U5: Upstream-Paar: gleiche Höhe ⇒ zwei Abwürfe kollinear

- Fundstelle: `stammbaum.js:2178` (barY ohne Rücksicht auf andere Upstream-Abwürfe derselben Zeile).
- Mechanismus: Alle Upstream-Abwürfe einer Zeile teilen dasselbe `barY`. Liegen die waagerechten Wege übereinander, sind sie kollinear.
- Fall (Fuzz): Seed 118: `M544,154 V246 H328 V338` und `M944,154 V246 H512 V338`, Überlagerung y=246, x 512…544. Screenshot: `bilder/f2-upstream-balken-seed118.png`. Zugleich im Bild: die Bögen aus U6.

### Ursache U6: Ehepaare ohne gemeinsame Kinder und ohne Eltern werden als gestrichelter Fernbogen statt als Ehelinie gezeichnet, und Bögen enden in Avatar-Mitte

- Fundstellen: Ankerwahl `stammbaum.js:826-864` (jede Person ohne Eltern und ohne anker-tragenden Partner wird eigener Anker, Satellit wird nur, wer mit einem **bereits** feststehenden Anker verheiratet ist); Bogen `:1946-1981` (`M na.cx,y1 Q mx,my nb.cx,y2`, Kontrollpunkt `my = ... - 30`).
- Mechanismus: Zwei Ehepartner ohne Eltern und ohne gemeinsames Kind sind beide Anker. Es gibt keinen Slot und damit keine Ehelinie (`drawSpouseSegment`, `:1881-1914`), sondern einen Bogen. Der Bogen startet und endet in der Avatar-Mitte, läuft also durch beide Avatare und krümmt sich nur 30 px, wo Beschriftung und Herz hinkommen.
- Fall (Fuzz): Seed 34 (2 Personen: `P0 Fam0` ↔ `M1 Fam0`, verheiratet, keine Kinder): Weg `M144,116 Q236,86 328,116`. Screenshot: `bilder/f1-ehepaar-bogen-seed34.png`. Seed 118 zeigt zusätzlich den Bogen zur geschiedenen Ex-Frau (`P0 Fam0` ↔ `X2 Fam0`, `M328,376 Q420,346 512,376`).
- Fall (echt): **Ludwig Slatosch (8cf5a897) ↔ Anna Edith Slatosch (f36ea13b)**: zwei Anker (Ludwig hat Eltern, Anna Edith ist Satellit bei August Heinicke), Bogen `M3078,376 Q3000.75,346 2923.5,376`. Screenshot: `bilder/u6-bogen-slatosch-echt.png` (Bogen rot markiert, beginnt und endet in den Avatar-Mitten).

### Ursache U7: Remote-Elternbogen startet im eigenen Namensblock und ist ein freier Bézier quer durch die Zeile

- Fundstelle: `stammbaum.js:2110-2117` (`M sx,sy C sx,sy+100 ex,ey-100 ex,ey`), Aufruf `:2132`, `:2143` mit `fromY = anchor.y + AVATAR_R*2`.
- Mechanismus: Der Bogen beginnt direkt unter dem Avatar und läuft zuerst senkrecht nach unten, also durch den eigenen Namens- und Datenblock. Der normale Abwurf startet dagegen erst unter dem Label (`:1991`, `:2058`). Außerdem kann der Bogen jeden Knoten und Balken kreuzen, weil er unabhängig von Zeilen und Balkenhöhen läuft.
- Fall (Fuzz): Seed 230 (11 Personen): Bögen `M592,412 C592,512 144,500 144,600` und `…684,500 684,600` laufen durch den Namen von `M1 Fam0` (gemessen in den Seeds 119, 122, 173, 230, 254, 257). Screenshot: `bilder/f3-remote-bogen-label-seed230.png`.

### Ursache U8: Ehelinie bei Upstream-Paaren läuft von Mitte zu Mitte der Avatare

- Fundstelle: `stammbaum.js:2158-2162` (`M anchor.cx,y H sat.cx`) im Gegensatz zu `:1894-1895` (`xL = left.cx + AVATAR_R`, `xR = right.cx - AVATAR_R`).
- Mechanismus: Die Linie beginnt und endet in der Avatar-Mitte, nicht am Avatarrand. Sie ist unter den Knoten gezeichnet und daher meist verdeckt, aber geometrisch eine Linie durch fremde Flächen, und sie liegt für Auswertung und Export (z. B. SVG-Druck ohne gefüllte Avatare) falsch.
- Fall (echt): **Elisabeth Pott (213d77d2) + Herbert Pott (87c874fd)**, Linie `M648,116 H832`; ebenso Josef/Karoline Slatosch, Max/Anna Flegel, Jablonski-Paar. Screenshot: `bilder/u8-ehelinie-mitte-zu-mitte-pott.png` (Linie rot markiert, läuft durch beide Avatare).
- Fall (Fuzz): Seed 118, Upstream-Paar `UF3`/`UM4`, Linie `M452,116 H636`. Screenshot: `bilder/u8-ehelinie-mitte-zu-mitte-seed118.png`. (Häufigkeit: das Muster tritt in 223 von 300 Seeds auf, siehe Abschnitt 1.)

### Ursache U9: Kinder-Mitte und Eltern-Abwurf werden nach verschiedenen Regeln berechnet, daher schiefe Zentrierung

- Fundstellen: Positionierung `stammbaum.js:1310-1341` (`kids = childSlotsOfAnchor`, nur Anker-Kinder; `targetCx` aus dominantem Koelternteil); Zeichnen `:2013-2027` (fügt Satelliten-Kinder hinzu) und `:2041-2044` (Abwurf je Gruppe). Zusätzlich der Resolver `:1622-1637` (verschiebt `row[k..]` nach rechts, ohne Eltern/Kinder mitzuziehen) und `:1656-1667`.
- Mechanismus: Das Layout zentriert nur die Anker-Kinder über der Paarmitte. Der Renderer nimmt Satelliten-Kinder in den Balken auf und wählt je Gruppe einen eigenen Abwurf. Der Resolver verschiebt einzelne Knoten ohne ihre Nachbarn in der Familie. Folge: Abwurf liegt nicht mehr mittig über dem Balken.
- Fall (echt): **Rosenbaum-Balken** (Albert Karl/Maria Helene → Anna Edith Slatosch, Armin, Gertrud): Abwurf 3339, Kinder-Mitte 3183, Versatz +156 px (y=230). Göhre: Versatz 62 px (y=1010, Birgit allein, U2 b). Screenshots: Rosenbaum `bilder/u9-zentrierung-rosenbaum.png` (Abwurf-Stummel bei x=3339 weit rechts der Balkenmitte, Balken rot markiert); Göhre `bilder/u3-doppelbalken-goehre.png`.
- Fall (Fuzz): Seed 280 (71 Personen): vier Balken in Zeile y=750 mit Abwurf am Balkenende statt in der Mitte: `M3912,750 H4396` mit Abwurf `M3912,740 V750` (Kinder-Mitte 4207,5, Versatz −295,5 px), `M5286,750 H5751` (−295,5 px), `M2073,750 H2761` (−136 px), `M3327,750 H3543` (−136 px). Mit Resolver 4 Fehler (bis 295 px); ohne Resolver 0 Fehler, aber 4 Knoten-Überlappungen (gemessen mit `MAX_ITER=0` in einer lokalen Kopie des Codes). Screenshot: `bilder/u9-zentrierung-seed280.png` (Balken `M3912,750 H4396`, Abwurf-Stummel links außen).
- **Offen, nicht belegt:** Die Seeds 173, 122 und 257 (Versatz 388, 305, 282 px) zeigen Zentrierungsfehler unabhängig vom Resolver. Ihre Ursache ist nicht isoliert, sie haben Remote-Bögen und Satelliten-Kinder. Sie gehören **nicht** zu den belegten Fällen von U9 und haben bewusst keinen Screenshot; die Zuordnung zu U3/U7/U9 ist nur eine Vermutung und ist eine Folgeaufgabe.

### Ursache U10: Lücken durch Teilbaum-Breitenreservierung je Wurzel über alle Generationen

- Fundstellen: `stammbaum.js:1031-1051` (`subtreeWidth` = Breite der breitesten Generation des Teilbaums), `:1351-1359` (Wurzeln nebeneinander mit `FAMILY_GAP`), `:1071-1249` (Wurzel-Reihenfolge per Schwerpunkt aus Wurzel-Schätzbreiten), Waisen `:1391-1409` (am rechten Rand je Zeile).
- Mechanismus: Eine Wurzel reserviert in **allen** Zeilen die Breite ihres breitesten Nachkommen-Zeilenstücks. Schmale Zeilen eines Teilbaums lassen dadurch riesige Lücken, in die die Linien der Nachbarfamilien (U3) ungestört, aber lang hineinlaufen.
- Fall (echt): Zeile y=860: **Iris-Andrea Pott-Sehnke (5658b02a)** → **Karin Sommer (17d15cbb)**: 3117 px Lücke; y=1120: Vanessa Markschat → Andreas Sommer: 2949 px; y=600: Erich Sehnke → Hans Heinz Flegel: 2464 px (Median aller Lücken: 119 px, Gesamtbreite 6305 px). Screenshot: `bilder/u6-uebersicht-luecken.png`.

## 3. Warum die bestehende Prüfung nur Knoten und keine Linien misst (Lücke von `test_layout_overlaps`)

1. **Die Metrik ist nur die Knoten-Box-Kollision.** `scripts/test_layout_overlaps.js:92-102` liest `layout.overlaps`. Diese Liste entsteht in `computeLayout()` selbst (`stammbaum.js:1717-1724`) aus `nodesCollide()` (`:1604-1611`): Kreis plus pauschal `LABEL_LINES_EST*LINE_H` = 54 px Beschriftung gegen Kreis plus 54 px. Dieselbe Funktion treibt den Resolver (`:1626-1669`). Resolver und Test messen also dieselbe Größe: der Resolver optimiert genau auf den Messwert, und der Test bestätigt nur den Resolver.
2. **Linien existieren im getesteten Code gar nicht als Geometrie.** `computeLayout()` liefert für Kanten nur `links = [{e, a, b}]` (`:1411-1417`), also Zuordnung ohne Weg. Balkenhöhe `barY`, Abwurfpunkte, Upstream-Wege und Bögen entstehen erst in `renderTree()` (`:1774-2186`) und werden dort direkt als SVG-DOM erzeugt (U1 bis U8 liegen alle in diesem Bereich). Die Prüfung ersetzt `document` durch Stubs (`test_layout_overlaps.js:44-60`) und ruft nur `computeLayout()` auf. `renderTree()` läuft nie, also entsteht keine Linie, die man messen könnte.
3. **Es gibt keine Linienmetrik.** Weder kollineare Überlagerung, noch Schnitt einer Linie mit einem fremden Knoten, noch Kreuzungen, noch Zentrierung oder Lückenbreite werden berechnet. Die Invarianten 2 bis 4 im Kommentar `stammbaum.js:606-632` (Kind-zentriert, Familien-Clustering) sind nirgends als Test hinterlegt.
4. **Das Ergebnis ist am Ist-Stand sichtbar:** In den echten Daten und in 300 Fuzz-Bäumen meldet die Prüfung 0 Überlappungen (hier: `✓ layout clean — 64 nodes, no overlaps`, gelaufen gegen die lokale Instanz mit der DB-Kopie), während Abschnitt 2 in denselben Bäumen kollineare Balken, Kreuzungen und Linien durch Avatare findet.
5. **`scripts/fuzz_layout.js` läuft derzeit gar nicht.** `node scripts/fuzz_layout.js 5` bricht mit `ReferenceError: MutationObserver is not defined` ab (`stammbaum.js:4950` wird beim Laden ausgeführt; die Sandbox in `fuzz_layout.js:93-101` stubbt es nicht, `test_layout_overlaps.js:71` schon). Außerdem nutzt es `Date.now()` als Seed (`:107`), sodass ein Fehlschlag nicht reproduzierbar ist, und prüft ebenfalls nur `layout.overlaps` (`:115`).
6. **Randbefunde:** `test_layout_overlaps.js:21-22` zeigt standardmäßig auf die Produktions-Domain (und trägt dort einen Standard-PIN). Ohne `BASE` läuft der Test also gegen Produktion, im Widerspruch zu G21. Keines der beiden Skripte hängt an `make check` (`Makefile`: nur `tests/*.test.mjs`), die Layout-Regel wird also in keinem automatischen Lauf geprüft.

## 4. Nicht-Befunde (damit klar ist, was geprüft wurde und sauber war)

- Gerade Balken und Abwürfe laufen in den echten Daten **nicht** durch Namens- oder Datenblöcke von Knoten (Messung an allen 64 Knoten, 0 Treffer). Nur die Bögen aus U7 treffen Beschriftungen (Fuzz).
- Ehelinien in Slots (`:1881-1914`) laufen nur zwischen den Avataren. 0 Treffer.

## 5. Folgerungen für die Umsetzung (nicht Teil dieses Tasks)

- Eine Linien-Prüfung muss die Wege aus dem Renderer (oder einer aus ihm herausgelösten reinen Funktion) liefern, damit ein Test sie ohne DOM messen kann. Sie muss mindestens Kollinearität, Linie↔Knoten und Kreuzungen zählen. Die hier verwendete Auswertung (SVG aus Chromium) kann als Vorlage dienen.
- Reihenfolge nach Wirkung in den echten Daten: U3 und U2 (Ursache der meisten kollinearen Balken), U1/U4 (Balkenhöhen je Familie), U10 (Lücken), dann U6/U7/U8/U9.

## 6. Reproduktion

- Echte Fälle: DB-Kopie von `data/stammbaum.db`, Stammbaum-Ansicht öffnen. Die Personen sind über die ID-Präfixe oben auffindbar. Die Pixelmaße (y=490, x=502 …) gelten für das Layout ohne manuelle Positions-Overrides (`state.posOverrides` leer) und ohne neu angelegte Personen. Bei geänderter DB verschieben sich die Zahlen, die Namen und Ursachen bleiben.
- Fuzz-Fälle: `makeTree(seed)` aus `scripts/fuzz_layout.js` mit dem festen LCG aus Abschnitt 1, Seeds 34, 71, 118, 230, 280.

## 7. Screenshots (`docs/analyse/bilder/`)

| Datei | Ursache | Fall |
|---|---|---|
| `u1-balken-kollinear-pott-heinicke.png` | U1, U3 | Pott/Heinicke, y=490 |
| `u2-doppelbalken-flegel.png` | U2, U3 | Flegel, y=750 (auch Hans Heinz → Beate Radke) |
| `u3-doppelbalken-goehre.png` | U2, U9 | Göhre, y=1010 |
| `u3-satellitenbalken-elsner.png` | U3 | Elsner-Balken `M1848,490 H4764` |
| `u3-satellitenbalken-iris-andrea.png` | U3 | Iris-Andrea Pott-Sehnke `M857,750 H1940` |
| `u4-kreuzung-upstream-slatosch.png` | U4 | Slatosch/Rosenbaum, y=246 |
| `u5-kreuzung-langbalken-flegel.png` | U3, U4 | Max/Anna Flegel → Hans Heinz, Elsner-Balken |
| `u6-uebersicht-luecken.png` | U10, U3 | Gesamtbaum, Lücken und lange Balken |
| `u6-bogen-slatosch-echt.png` | U6 | Ludwig/Anna Edith Slatosch, Bogen (echt) |
| `u8-ehelinie-mitte-zu-mitte-pott.png` | U8 | Elisabeth/Herbert Pott `M648,116 H832` (echt) |
| `u8-ehelinie-mitte-zu-mitte-seed118.png` | U8 | Fuzz-Seed 118, `UF3`/`UM4` `M452,116 H636` |
| `u9-zentrierung-rosenbaum.png` | U9 | Rosenbaum-Balken, Versatz +156 px (echt) |
| `u9-zentrierung-seed280.png` | U9 | Fuzz-Seed 280, Balken `M3912,750 H4396`, −295,5 px |
| `f1-ehepaar-bogen-seed34.png` | U6 | Fuzz-Seed 34 |
| `f2-upstream-balken-seed118.png` | U5, U6 | Fuzz-Seed 118 |
| `f3-remote-bogen-label-seed230.png` | U7 | Fuzz-Seed 230 |
| `f4-kreuzung-upstream-seed71.png` | U4 | Fuzz-Seed 71 |

Abdeckung: jede Ursache U1 bis U10 hat mindestens einen bebilderten Fall; jeder genannte Echt- und Fuzz-Fall hat ein Bild, mit zwei ausdrücklich ausgewiesenen Ausnahmen: U3 hat keinen Fuzz-Fall (Generator kann ihn nicht erzeugen), und die Seeds 173/122/257 sind als offen ausgewiesen. Alle Bilder stammen aus dem unveränderten Frontend gegen die lokale DB-Kopie; rot gestrichelte Linien und Beschriftungen sind nachträglich als Markierung eingefügt (nicht Teil der App).
