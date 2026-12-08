# CLAUDE.md: GdE-Klausursimulator (Elektrostatik)

## Zweck
Browser-Seite, die die Portfolioprüfung "Grundlagen der Elektrotechnik" (TU Berlin, Prof. Völker, Elektrostatik bis Kapitel 1.17) am Laptop simuliert. Jeder Durchlauf erzeugt neue, zufällige Aufgaben. Ich übe damit für die echte Prüfung am Donnerstag (10.12.2026).

Ich bin Felix, 1. Semester Elektrotechnik. Sprache der Seite und aller Erklärungen: **Deutsch**.

## Prüfungsformat (Annahme, im Code an einer Stelle konfigurierbar)
- 60 Minuten, 10 Multiple-Choice-Fragen (genau eine richtige Antwort) + 10 Rechenaufgaben.
- Alles auf **einer** Seite, scrollbar, mit Timer oben.
- Bei Rechenaufgaben zählt nur das **Endergebnis** (Zahl), nicht der Rechenweg.
- Erlaubt: Taschenrechner und mein Cheat Sheet. Die Seite enthält deshalb **keine** Formelsammlung.
- Konstanten stehen oben auf der Seite: ε₀ = 8,854·10⁻¹² As/(Vm), 1/(4πε₀) = 8,988·10⁹ Vm/As, e = 1,602·10⁻¹⁹ As.

## Harte Regeln
1. **Keine Abhängigkeiten, kein Build-Schritt, kein Netzwerk.** Läuft offline durch Doppelklick auf `index.html` (file://). Deshalb **klassische `<script>`-Tags, keine ES-Module** (Chrome blockiert Module über file://).
2. Reines HTML, CSS, JavaScript. Kein Framework.
3. Intern **immer SI** (m, kg, s, A, As, V). Umrechnung nur bei Anzeige und Eingabe.
4. Die richtige Lösung wird **im Code berechnet**, nie von Hand eingetragen.
5. Zufall über einen **seedbaren** Zufallsgenerator (z. B. mulberry32). Der Seed steht im URL-Hash (`#seed=12345`), damit ich dieselbe Klausur wiederholen kann. Ohne Hash wird ein neuer Seed erzeugt.
6. Zufällige Eingabewerte sind "glatte" Werte (z. B. 2 nC, 4 cm, 50 cm², 3 mm, ε_r ∈ {2, 3, 4, 5}), die Ergebnisse dürfen krumm sein. Die Aufgabentexte nutzen absichtlich **gemischte Einheiten** (cm, mm, nAs, µAs, pF, cm²). Die Umrechnung ist Teil der Prüfung.
7. Jede Rechenaufgabe fragt nach **einer Zahl**, die **Einheit wählt man selbst** aus einer Liste (wie in der echten Klausur; die Liste enthält auch Einheiten anderer Größen). Mehrteilige Aufgaben werden in mehrere Eingabefelder aufgeteilt.
8. Ergebnisse in **E-Notation mit 4 signifikanten Stellen** (z. B. `2,247E-5`), Dezimalkomma oder Punkt. Falsche Schreibweise zählt als falsch (`CONFIG.answerFormat.strict`, abschaltbar).
9. Bewertung: relative Toleranz **1 %** (zentral konfigurierbar). Eine Aufgabe ist richtig oder falsch, keine Teilpunkte.
10. Code einfach und gut kommentiert halten. Ich will ihn verstehen und prüfen können. Lieber 3 klare Zeilen als 1 clevere.

## Dateistruktur
```
gde-klausursim/
  CLAUDE.md
  index.html
  style.css
  js/rng.js        seedbarer Zufall, Hilfsfunktionen (pick, randInt, shuffle)
  js/physics.js    reine Formelfunktionen (SI), siehe unten
  js/tasks.js      Aufgaben-Generatoren (MC und Rechnen)
  js/grade.js      Eingabe parsen, vergleichen, Fehlerdiagnose
  js/ui.js         Seite, Timer, Auswertung
  tests/run.js     Node-Tests (node tests/run.js)
```
`rng.js`, `physics.js`, `tasks.js` und `grade.js` müssen auch in Node laufen (`if (typeof module !== 'undefined') module.exports = ...`), damit die Tests sie laden können.

## Physik (physics.js)
Eine Funktion pro Formel, Eingaben und Ausgaben in SI, über jeder Funktion ein Kommentar mit der Formel und der Einheit. Nur Formeln aus dem Stoff bis 1.17:

- Coulomb: F = Q₁Q₂ / (4πε₀ε_r r²), Feld E = Q / (4πε₀ε_r r²) mit Einheitsvektor, Superposition (Vektoren).
- Gauß: ∮D·dA = Q_ein. Kugel (4πr²), Zylinder (2πρl, Deckel null), unendliche Platte (E = σ/(2ε)). Homogene Raumladung: innen E = ϱr/(3ε), außen E = Q/(4πεr²). Linienladung E = λ/(2περ).
- Potential: φ = Q/(4πεr), Spannung U = φ₁ − φ₂, Arbeit W = qU, Linienladung U = λ/(2πε) · ln(ρ₂/ρ₁).
- Kapazität: Platte C = εA/d, Kugel C = 4πε · r_i r_a / (r_a − r_i), Zylinder C = 2πεl / ln(r_a/r_i).
- Schichtung: Feld **durch** die Grenzfläche → Reihe, D stetig. Feld **entlang** der Grenzfläche → Parallel, E stetig.
- Abgeklemmt (Q fest, D fest) vs. an der Quelle (U fest, E fest) beim Einschieben eines Dielektrikums oder Ändern des Abstands.
- Energie: W = ½CU² = Q²/(2C) = ½QU, Energiedichte w = ½εE², Plattenkraft F = Q²/(2εA) = ½QE.
- **1.16 und 1.17 sind nicht gegen mein Skript geprüft.** An diesen Stellen im Code `// SKRIPT-CHECK` setzen, damit ich sie gegen mein Skript halten kann (insbesondere Richtung der Grenzflächenkraft: Richtung des Mediums mit kleinerem ε).

## Aufgabentypen (mindestens diese, jeder als eigener Generator)
Rechnen: Coulomb-Kraft; Feld einer Punktladung (Betrag und Komponenten); Superposition zweier Ladungen (Vektor); Gauß Kugel innen/außen; Gauß Zylinder/Linienladung; Potential und Arbeit; Spannung bei Linienladung; Plattenkondensator mit Dielektrikum (C, Q, E, W); Schichtung (Reihe); Schichtung (parallel); Kugelkondensator; Zylinderkondensator; Energie und Kraft (abgeklemmt, Abstand ändern); Dielektrikum einschieben (abgeklemmt vs. Quelle, Zahlenwert).
Multiple Choice: mindestens 25 Vorlagen, darunter Einheiten, "Wie ändert sich X, wenn Y mit Faktor n geändert wird" (parametrisiert, Faktor zufällig), Faraday-Käfig/Influenz, φ = 0 ⇏ E = 0, Reihe/Parallel, Gauß-Aussagen, Energiedichte, Grenzflächenkraft. Die Reihenfolge der Antworten ist zufällig, genau eine ist richtig.

Eine Klausur besteht aus 10 MC und 10 Rechenaufgaben, **ohne doppelte Typen** innerhalb einer Klausur.

## Modi
1. **Klausurmodus:** 60-Minuten-Timer, kein Feedback bis "Abgeben" (oder Zeitende), danach Auswertung mit Punktzahl.
2. **Übungsmodus:** wähle einen Aufgabentyp, bekomme eine Aufgabe, sofortige Prüfung, danach "Lösungsweg anzeigen" (Schritte mit Zwischenwerten und Einheiten) und "Neue Aufgabe".

## Fehlerdiagnose (grade.js), mein wichtigstes Feature
Wenn eine Antwort falsch ist, vergleiche sie mit typischen Fehlern und zeige einen Hinweis:
- Faktor 10^n daneben (Exponent, cm/m, pF/nF, cm² statt m²).
- Kehrwert der Lösung (1/x).
- Faktor 2, 4, ½, ¼, π, 4π (Quadrat vergessen, (2a)² vs 2a², Kugel- vs Zylinderfläche).
- Nur eine Ladung statt Q₁Q₂ (Feld statt Kraft).
- Falsches Vorzeichen.
- RAD/DEG (nur bei Winkeln).
Die Auswertung zeigt am Ende, **welche Fehlerarten** wie oft vorkamen. Die Statistik wird in `localStorage` gespeichert (in try/catch, die Seite muss auch ohne funktionieren).

## Tests (tests/run.js, `node tests/run.js`)
Feste Referenzaufgaben mit bekannten Ergebnissen. Toleranz 0,5 %. Vor jeder Änderung an physics.js oder tasks.js laufen lassen.

| Aufgabe | Eingabe | Erwartet |
|---|---|---|
| Coulomb | Q₁ = Q₂ = 3 nAs, d = 6 cm | F = 2,247·10⁻⁵ N |
| Feld Punktladung | Q = 5 nAs, P(3 cm, 4 cm) | E = 1,798·10⁴ V/m, E_x = 1,079·10⁴, E_y = 1,438·10⁴ |
| Superposition | +2 nAs bei (−2 cm, 0), −2 nAs bei (2 cm, 0), P(0, 2 cm) | E_x = 3,178·10⁴ V/m, E_y = 0 |
| Gauß Kugel | ϱ = 5 µAs/m³, R = 2 cm | Q = 1,676·10⁻¹⁰ As, E(1 cm) = 1882 V/m, E(4 cm) = 941 V/m |
| Linienladung | λ = 2 nAs/m | E(5 cm) = 719 V/m, U(5→10 cm) = 24,9 V |
| Potential | Q = 10 nAs, q = 2 nAs, 10 cm → 20 cm | φ₁ = 898,8 V, φ₂ = 449,4 V, W = 8,988·10⁻⁷ J |
| Plattenkondensator | A = 50 cm², d = 1 mm, ε_r = 4, U = 100 V | C = 177,1 pF, Q = 17,71 nAs, E = 100 kV/m, W = 0,885 µJ |
| Schichtung (Reihe) | A = 100 cm², d = 2 mm, Hälfte ε_r = 3, U = 100 V | C = 66,4 pF, E_Luft = 75 kV/m, E_Diel = 25 kV/m |
| Kugelkondensator | r_i = 2 cm, r_a = 5 cm, U = 1 kV | C = 3,709 pF, E_max = 83,3 kV/m |
| Energie/Kraft | Q = 20 nAs, A = 100 cm², d: 1 mm → 3 mm | F = 2,259·10⁻³ N, ΔW = 4,518·10⁻⁶ J |

Zusätzlich ein Test, der **1000 zufällige Klausuren** erzeugt und prüft: keine Exception, keine NaN/Infinity, genau eine richtige MC-Antwort pro Frage, alle Ergebnisse in einem plausiblen Bereich (nicht 0, nicht größer als 10¹⁵).

## Design
Ruhig und sachlich, wie eine Prüfungsseite am Laptop. Heller Hintergrund, gut lesbar, Eingabefelder mit Einheitenlabel daneben. Nach dem Abgeben: richtig grün, falsch rot mit Hinweis und Musterlösung. Funktioniert auch im Dunkelmodus. Ich nutze es am Laptop, Handy ist unwichtig.

## Arbeitsweise mit mir
- Erst planen, dann bauen. In **kleinen Schritten** arbeiten, nach jedem Schritt lauffähig und getestet.
- Wenn du eine Formel einsetzt, nenne kurz die Quelle (Name der Regel). Ich prüfe sie gegen mein Skript.
- Frag nicht nach, wenn etwas Konventionelles gefragt ist. Triff die Wahl und schreib sie in einem Satz auf.
- Zeit ist knapp: Prüfung am Donnerstag. Zuerst ein **lauffähiges Minimum** (Klausurmodus mit 5 Aufgabentypen und 10 MC), dann ausbauen.
