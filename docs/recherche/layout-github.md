# GitHub-Recherche: Stammbaum-Layouts und Kanten-Routing

Task A3.T2, Anforderung A-003, Kriterium K4. Zum NORTHSTAR-Erfolgskriterium 2
„Der Baum ist lesbar. Das Layout hat keine überlappenden Knoten.“

Methode: `gh api` (Repo-Metadaten, Lizenz, letzter Commit, Dateilisten) und die
öffentlichen READMEs bzw. Doku-Dateien. Stand der Abfrage: 2026-12-25. Kein
Firecrawl, kein Code ausgeführt. Was ich nicht in Quelle oder README gesehen
habe, steht als „nicht geprüft“.

Abgrenzung „Keine Build-Pipeline im Frontend“: „ohne Build nutzbar“ heißt hier:
eine fertige Browser-Datei (UMD/ESM) lässt sich als statische Datei in
`public/` legen und per `<script>` bzw. `import` laden, ohne npm/Bundler im
Projekt.

## Übersicht

| Repo | Lizenz | Letzter Commit | Ohne Build in `public/`? |
|---|---|---|---|
| donatso/family-chart | MIT | 2026-04-08 | Bedingt (npm-Paket; fertige Browserdatei im Repo nicht gesehen) |
| ErikGartner/dTree | MIT | 2024-05-14 | Ja (`dist/dTree.min.js` per CDN), aber veraltet (D3 v4) |
| PeWu/topola | Apache-2.0 | 2026-12-23 | Nein (reines ESM-npm-Paket, `files: ["dist"]`, nur über npm) |
| erikbrinkman/d3-dag | MIT | 2026-12-01 | Ja (UMD per unpkg) |
| kieler/elkjs (ELK) | EPL-2.0 | 2026-12-07 | Ja (`elk.bundled.js`, globale Variable `ELK`) |
| d3/d3-hierarchy | ISC | 2026-11-03 | Ja (kleines ESM/UMD-Modul) |
| dagrejs/dagre | MIT | 2026-12-11 | Wahrscheinlich ja (nicht geprüft, README nennt keinen Browser-Pfad) |
| BALKANGraph/FamilyTreeJS | keine LICENSE-Datei im Repo | 2026-08-05 | Ja (`familytree.js` im Repo), aber Lizenz ungeklärt |

## Pro Repo

### 1. family-chart
- Link: https://github.com/donatso/family-chart
- Lizenz: MIT (`LICENSE.txt`). Es gibt eine kostenpflichtige „Premium“-Variante
  (family-chart-premium) mit Zusatzfunktionen; der MIT-Teil ist davon getrennt.
- Letzter Commit: 2026-04-08. 811 Sterne.
- Ansatz Paare/Kinder: Datenmodell mit `rels.spouses` (Array, also mehrere
  Ehen möglich) und `rels.children` (docs/data-format.md). Gezeichnet wird auf
  Basis von D3-Hierarchie; Ehepartner stehen als Karten nebeneinander, Kinder
  hängen darunter. Wie genau die Kinderlinie bei mehreren Ehen geführt wird,
  habe ich nicht im Quelltext geprüft.
- Linien-Überlappung: nicht geprüft; kein dokumentierter Kreuzungs-Algorithmus.
  Der Baum zeigt je Fokusperson nur einen Ausschnitt (Vorfahren + Nachkommen),
  dadurch entstehen konstruktionsbedingt weniger Überlappungen.
- Ohne Build: Quelle ist TypeScript mit rollup/vite (`rollup.config.js`,
  `vite.config.js`); Installation laut README über npm. Eine fertige
  Browserdatei im Repo gesehen: nein. Nutzbar nur mit vorherigem Vendor-Schritt
  über das npm-Paket. Außerdem D3 als Abhängigkeit.

### 2. dTree
- Link: https://github.com/ErikGartner/dTree
- Lizenz: MIT. Letzter Commit: 2024-05-14 (über 2 Jahre alt). 559 Sterne.
- Ansatz Paare/Kinder: Daten als Knoten mit `marriages` (Liste, je Ehe ein
  `spouse` und eigene `children`), also mehrere Ehen pro Person. Option
  `hideMarriageNodes` / `marriageNodeSize`: die Ehe ist ein eigener kleiner
  Zwischenknoten, von dem die Kinder abgehen. Das ist die klassische
  „Familienknoten“-Idee.
- Linien-Überlappung: Keine eigene Behandlung dokumentiert; Layout baut auf
  der D3-Baumberechnung. Konfigurierbar sind Knotengrößen und Abstände
  (`nodeSize`, Callback für den Ebenenabstand).
- Ohne Build: ja, `https://cdn.jsdelivr.net/npm/d3-dtree@2.4.1/dist/dTree.min.js`.
  Braucht aber D3 v4 und lodash v4 (README). Das ist veraltet; wartungsarm.

### 3. Topola
- Link: https://github.com/PeWu/topola (Viewer: https://github.com/PeWu/topola-viewer)
- Lizenz: Apache-2.0. Letzter Commit: 2026-12-23 (aktiv). 124 Sterne.
- Ansatz Paare/Kinder: Topola 4 trennt Layout und Zeichnung: `topola/core`
  enthält ein browserfreies `computeLayout`; `topola/toolkit` hat
  `createCoupleAssembler` (Paar als zusammengesetzter Knoten). Diagrammarten:
  Sanduhr (Vorfahren und/oder Nachkommen, Richtung wählbar) und „Relatives“
  (Nachkommen inkl. wiederverheirateter Vorfahren, angelehnt an den
  GenealogyJ-Bericht). Wiederverheiratung wird also ausdrücklich behandelt.
- Linien-Überlappung: nicht aus README ableitbar; das Layout liegt in
  `src/core/`. Nicht im Quelltext geprüft. Vom Projekt selbst werden
  Visual-Regression-Tests (Playwright-Screenshots) geführt.
- Ohne Build: nein. Reines ESM-npm-Paket mit Subpath-Exports und TypeScript.
  Als Ideenquelle und Referenz am nächsten an unserem Problem, als Abhängigkeit
  nur mit Vendor-Schritt.

### 4. d3-dag
- Link: https://github.com/erikbrinkman/d3-dag
- Lizenz: MIT. Letzter Commit: 2026-12-01. 1541 Sterne.
- Ansatz: Sugiyama (Schichten, Kreuzungsminimierung, Koordinatenzuweisung),
  daneben Zherebko und Grid. README nennt „optimal edge crossing minimization“
  (`decrossOpt`, ILP-basiert, laut README nur für kleine Graphen) sowie
  `decrossTwoLayer`, Qualitätsstufen fast/medium/slow. Kein Familiengraph-Wissen:
  Ehepartner müssten wir selbst als Familienknoten (Zwischenknoten) modellieren,
  damit der Graph ein DAG mit Ebenen bleibt.
- Linien-Überlappung: Kreuzungen werden minimiert, nicht ausgeschlossen. Kanten
  sind Kurven/Polylinien; orthogonales Routing liefert d3-dag nicht (nicht in
  der README gefunden).
- Ohne Build: ja, UMD über `https://unpkg.com/d3-dag@1.1.0` (README),
  Datei lässt sich vendorn. Braucht für Zeichnung nichts weiter (liefert nur
  Koordinaten).

### 5. ELK / elkjs
- Link: https://github.com/kieler/elkjs (Java-Original: https://github.com/eclipse-elk/elk)
- Lizenz: EPL-2.0 (`LICENSE.md`; GitHub zeigt „NOASSERTION“). Schwaches Copyleft:
  Änderungen an ELK selbst müssten offengelegt werden, die Nutzung als
  unveränderte Datei in `public/` ist unproblematisch. Rechtliche Bewertung
  nicht geprüft.
- Letzter Commit: 2026-12-07 (elkjs), 2026-12-21 (elk). 2965 Sterne.
- Ansatz: Algorithmus `layered` (Sugiyama-Variante mit Ports, Kreuzungs-
  minimierung, Schleifen/Self-Loops). Edge-Routing „ORTHOGONAL“ ist eine
  Option des Layered-Algorithmus (aus ELK-Wissen; in der elkjs-README nicht
  eigens gezeigt, vor Einsatz zu bestätigen). Kantenabstände und Bündelung
  werden vom Router erzeugt, die Ports der Knoten sind festlegbar. Das kommt
  unserem Ziel „orthogonal und überlappungsfrei“ am nächsten. Auch hier: Paare
  müssen wir selbst als Familienknoten abbilden.
- Linien-Überlappung: ELK trennt parallele Segmente in eigene Spuren
  (Abstandsoptionen); das ist der Hauptgrund für die Empfehlung unten.
  Garantie „null Überlappung“ gibt es nicht, nur Minimierung.
- Ohne Build: ja. `elk.bundled.js` (README: „ready to be dropped into a
  browser's `<script>` tag“, globales `ELK`). Alternativ `elk-api.js` +
  Web-Worker `elk-worker.js`. Dateigröße nicht gemessen (erfahrungsgemäß
  groß, über 1 MB; vor Einsatz messen).

### 6. d3-hierarchy (Tidy Tree, Buchheim/Walker)
- Link: https://github.com/d3/d3-hierarchy
- Lizenz: ISC. Letzter Commit: 2026-11-03. 1286 Sterne.
- Ansatz: `d3.tree()` berechnet in `src/tree.js` laut Quellkommentar „using
  Buchheim et al.’s algorithm“, also Walkers Verfahren in linearer Zeit: gleiche
  Ebene, Teilbäume werden ohne Überlappung dicht gepackt, Elternknoten über den
  Kindern zentriert. Eingabe ist ein echter Baum (ein Elternteil je Knoten),
  also kein Familiengraph. Ehepartner/mehrere Ehen/Mehrfachverwandtschaft
  (Ahnenschwund) muss man vor der Berechnung in einen Baum umformen (z. B.
  Paar als ein Knoten, Kinder je Familie).
- Linien-Überlappung: Knoten überlappen nicht (Separation per Funktion
  einstellbar, `defaultSeparation`); Kanten sind nur Eltern→Kind, daher
  keine Kreuzungen innerhalb des Baums. Kreuzungen entstehen erst durch
  Zusatzkanten (zweite Ehe, Ahnengleichheit), die der Algorithmus nicht kennt.
- Ohne Build: ja, kleines Modul, per ESM/UMD vendorbar (README: d3js.org).

### 7. dagre (Ergänzung)
- Link: https://github.com/dagrejs/dagre
- Lizenz: MIT. Letzter Commit: 2026-12-11. 5897 Sterne.
- Ansatz: Sugiyama für gerichtete Graphen; README erwähnt v3 mit `customOrder`
  und Ordnungsbeschränkungen sowie `rank`-Optionen. Kein orthogonales Routing
  gesehen. Für uns schwächer als d3-dag (Kreuzungsminimierung nur heuristisch)
  und ELK (kein Routing). Browser-Nutzung ohne Build nicht geprüft.

### 8. FamilyTreeJS (BALKAN) (Ergänzung)
- Link: https://github.com/BALKANGraph/FamilyTreeJS
- Lizenz: keine LICENSE-Datei im Repo (Dateiliste: README.md, bower.json,
  familytree.d.ts, familytree.js, package.json). Hersteller ist ein
  kommerzielles Produkt; Bedingungen nicht geprüft. Nicht verwendbar, solange
  die Lizenz ungeklärt ist.
- Letzter Commit: 2026-08-05. Ohne Build technisch ja (fertige JS-Datei). Ansatz
  intern, Quelltext nicht lesbar belegt. Nur der Vollständigkeit halber.

## Querschnitt: wie lösen sie Paare, Kinder und Überlappung?

1. Familienknoten (Union-Knoten): dTree (`marriageNode`), Topola
   (Paar-Assembler) und die klassische Genealogie-Praxis führen die Ehe als
   eigenen Zwischenknoten. Die Kinderlinie geht von diesem Knoten ab, nicht von
   einer Person. Mehrere Ehen = mehrere Familienknoten je Person.
2. Zwei Grundverfahren fürs Layout: (a) Baumlayout (Buchheim/Walker,
   d3-hierarchy, Topola/family-chart arbeiten sinngemäß so je Fokusausschnitt),
   (b) Schichtenlayout (Sugiyama: d3-dag, dagre, ELK) mit Kreuzungs-
   minimierung. (a) ist einfacher und überlappungsfrei, (b) kann den ganzen
   Graph inkl. Mehrfachehen und Ahnenverschmelzung.
3. Orthogonales Routing mit getrennten Spuren hat nur ELK fertig im Angebot;
   bei den anderen ist es Eigenbau.

## Empfehlung

Übernehmen:
1. Familienknoten als Datenmodell-Idee (dTree/Topola). Begründung: löst „jede
   Abzweigung eindeutig lesbar“ am sichersten, weil die Kinderlinie an einem
   Punkt zwischen den Eltern startet, auch bei mehreren Ehen. Kostet keine
   Abhängigkeit.
2. Buchheim/Walker-Tidy-Tree als Kern für den Standardfall, mit d3-hierarchy
   (ISC, klein, ohne Build vendorbar) oder als eigene Umsetzung des Verfahrens.
   Begründung: garantiert überlappungsfreie Knoten in linearer Zeit; passt zu
   Ziel „ohne Nacharbeit“. Paare als ein Knoten (Doppelbox), Nebenehen und
   Ahnenverschmelzung als Zusatzkanten behandeln.
3. Falls die Zusatzkanten zu Kreuzungen führen: ELK `layered` mit orthogonalem
   Routing als zweite Stufe prüfen (`elk.bundled.js` als vendorte Datei in
   `public/`). Begründung: einziger fertiger Router, der parallele Segmente
   trennt. Vorher klären: Dateigröße, EPL-2.0-Bedingungen, ob die Option
   `ORTHOGONAL` mit Familienknoten sauber arbeitet (Prototyp mit realen Daten
   der Familie, nicht mit Spielzeugdaten).
4. Aus Topola die Trennung „browserfreie Layoutberechnung“ von „Zeichnung“
   übernehmen. Begründung: Das Layout wird mit `node:test` ohne Browser
   prüfbar (Knoten-Rechtecke dürfen sich nicht schneiden, Linienabschnitte
   dürfen nicht überlappen). Das ist der Test für NORTHSTAR 2.

Nicht übernehmen:
- family-chart und Topola als Ganzes: beide brauchen npm/ESM-Bundling (laut
  README/Verzeichnis), bringen eigenes Datenmodell und Kartenlayout mit und
  zeigen nur Ausschnitte; ein Umbau von Dossier-Kacheln und Datenmodell wäre
  größer als der Nutzen. Als Referenz zum Nachlesen behalten.
- dTree: letzter Commit 2024, D3 v4 + lodash 4, also Altlast.
- d3-dag und dagre als Primärlayout: gute Kreuzungsminimierung, aber ohne
  Familienwissen und ohne orthogonales Routing; ELK deckt dasselbe ab und mehr.
  d3-dag nur, falls ELK aus Größe oder Lizenz ausscheidet.
- FamilyTreeJS: Lizenz ungeklärt.

Reihenfolge-Vorschlag für die Folge-Tasks: erst Familienknoten + Tidy Tree
(billig, testbar), dann messen, ob Kreuzungen/Überlappungen bleiben, erst dann
ELK-Prototyp.

## Offene Punkte
- Orthogonales Routing in ELK und Größe von `elk.bundled.js` nicht gemessen.
- Layout-Quellcode von Topola und family-chart nicht gelesen (nur Doku/README);
  Aussagen zur Linienführung bei mehreren Ehen sind dort daher nicht belegt.
- dagre: Browserdatei ohne Build nicht geprüft.
