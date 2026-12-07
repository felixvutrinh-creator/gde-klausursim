// statements.js: Datenbanken für die MC-Fragen.
//   STATEMENTS   Aussagenbank (wahr/falsch) für "Welche Aussage ist falsch/wahr?" und Kombinationsfragen
//   UNIT_BANK    Größen mit Einheit und Darstellung in SI-Basiseinheiten
//   CONVERSIONS  Umrechnungen in SI (Präfixe, Flächen, Volumen, zusammengesetzte Einheiten)
//   FORMULAS     richtige Formeln und dimensionsfalsche Varianten (Dimensionsprobe)
//
// Nur Daten und kleine Hilfsfunktionen, keine Zufallsauswahl (die macht tasks.js).
// skriptCheck: true = gegen das Skript prüfen (Vorzeichen-/Richtungskonventionen).

var Statements = (function () {

  // Bruch wie in tasks.js (nur Optik)
  function fr(num, den) {
    return '<span class="frac"><span class="num">' + num + '</span><span class="den">' + den + '</span></span>';
  }

  // Themen und die zwei Themengruppen (für zwei getrennte Fragetypen je Klausur)
  var THEMES = ['leiter', 'feld', 'potential', 'kondensator', 'dielektrikum', 'gauss', 'energie', 'einheiten'];
  var GROUPS = {
    A: ['leiter', 'feld', 'potential', 'gauss'],
    B: ['kondensator', 'dielektrikum', 'energie', 'einheiten']
  };

  // =====================================================================
  //  Aussagenbank
  // =====================================================================
  // Eintrag: { id, text, wahr, thema, erklaerung, skriptCheck? }
  var STATEMENTS = [
    // ---------- Leiter ----------
    { id: 'l1', thema: 'leiter', wahr: true, text: 'Im Inneren eines Leiters ist in der Elektrostatik E = 0.',
      erklaerung: 'Sonst würden sich die freien Ladungsträger bewegen; im Gleichgewicht verschwindet das Feld im Leiter.' },
    { id: 'l2', thema: 'leiter', wahr: true, text: 'Die Oberfläche eines Leiters ist eine Äquipotentialfläche.',
      erklaerung: 'Im und am Leiter gibt es keine Tangentialkomponente von E, also hat der ganze Leiter dasselbe Potential.' },
    { id: 'l3', thema: 'leiter', wahr: true, text: 'An der Leiteroberfläche steht E senkrecht zur Oberfläche.',
      erklaerung: 'Eine Tangentialkomponente würde Ladungen entlang der Oberfläche verschieben, im Gleichgewicht gibt es sie nicht.' },
    { id: 'l4', thema: 'leiter', wahr: true, text: 'Im Hohlraum einer geschlossenen metallischen Hülle ist E = 0 (Faraday-Käfig), wenn dort keine Ladung sitzt.',
      erklaerung: 'Influenz: Die Ladungen in der Hülle verschieben sich so, dass das Feld im ladungsfreien Hohlraum verschwindet.' },
    { id: 'l5', thema: 'leiter', wahr: true, text: 'Überschüssige Ladung eines Leiters sitzt im Gleichgewicht auf seiner Oberfläche.',
      erklaerung: 'Gauß mit einer Hüllfläche im Leiterinneren: E = 0, also ist dort keine Ladung eingeschlossen.' },
    { id: 'l6', thema: 'leiter', wahr: true, text: 'Bei Influenz bleibt die Gesamtladung eines isolierten Leiters erhalten.',
      erklaerung: 'Die Ladungen werden nur getrennt (eine Seite +, die andere −), die Summe ändert sich nicht.' },
    { id: 'l7', thema: 'leiter', wahr: false, text: 'Die Ladung eines Leiters verteilt sich gleichmäßig im Volumen.',
      erklaerung: 'Überschüssige Ladung sitzt nur auf der Oberfläche, im Inneren ist E = 0 und damit auch die Ladungsdichte null.' },
    { id: 'l8', thema: 'leiter', wahr: false, text: 'Bei Influenz ändert sich die Gesamtladung des Leiters.',
      erklaerung: 'Influenz trennt nur Ladungen; ein isolierter Leiter behält seine Gesamtladung.' },
    { id: 'l9', thema: 'leiter', wahr: false, text: 'Im Inneren eines geladenen Leiters ist das Potential null.',
      erklaerung: 'Im Leiter ist E = 0, also φ konstant, aber im Allgemeinen nicht null (Kugel: φ = ' + fr('Q', '4πεR') + ').' },
    { id: 'l10', thema: 'leiter', wahr: false, text: 'Eine ungeladene, isolierte Metallkugel wird von einer Punktladung weder angezogen noch abgestoßen.',
      erklaerung: 'Influenz: Die zugewandte Seite lädt sich entgegengesetzt auf und ist näher, daher wird die Kugel angezogen.' },
    { id: 'l11', thema: 'leiter', wahr: false, text: 'Eine äußere Ladung erzeugt im ladungsfreien Hohlraum einer geschlossenen Metallhülle ein elektrisches Feld.',
      erklaerung: 'Faraday-Käfig: Die influenzierten Ladungen schirmen das äußere Feld vollständig ab, im Hohlraum ist E = 0.' },

    // ---------- Feld ----------
    { id: 'f1', thema: 'feld', wahr: true, text: 'Elektrostatische Feldlinien beginnen auf positiven und enden auf negativen Ladungen (oder im Unendlichen).',
      erklaerung: 'Quellen des Feldes sind die Ladungen: + ist Quelle, − ist Senke.' },
    { id: 'f2', thema: 'feld', wahr: true, text: 'Elektrische Feldlinien schneiden sich nie.',
      erklaerung: 'In jedem Punkt hat E genau eine Richtung; an einem Schnittpunkt gäbe es zwei.' },
    { id: 'f3', thema: 'feld', wahr: true, text: 'Bei Superposition addieren sich die Feldstärken der einzelnen Ladungen vektoriell.',
      erklaerung: 'E ist ein Vektor: komponentenweise addieren, nicht die Beträge.' },
    { id: 'f4', thema: 'feld', wahr: true, text: 'Gleichnamige Ladungen stoßen sich ab.',
      erklaerung: 'Coulomb-Gesetz: Bei Q₁Q₂ > 0 zeigt die Kraft vom anderen Körper weg.' },
    { id: 'f5', thema: 'feld', wahr: true, text: 'Die Gesamtladung eines abgeschlossenen Systems bleibt erhalten.',
      erklaerung: 'Ladungserhaltung: Ladung kann nur verschoben oder getrennt, aber nicht erzeugt oder vernichtet werden.' },
    { id: 'f6', thema: 'feld', wahr: true, text: 'Die Feldstärke einer Punktladung nimmt mit ' + fr('1', 'r²') + ' ab.',
      erklaerung: 'E = ' + fr('Q', '4πεr²') + ' (Gauß mit Kugelfläche 4πr²).' },
    { id: 'f7', thema: 'feld', wahr: true, text: 'Die Feldstärke einer langen Linienladung nimmt mit ' + fr('1', 'ρ') + ' ab.',
      erklaerung: 'E = ' + fr('λ', '2περ') + ' (Gauß mit Zylindermantel 2πρl).' },
    { id: 'f8', thema: 'feld', wahr: true, text: 'Das Feld einer unendlich ausgedehnten, homogen geladenen Ebene ist unabhängig vom Abstand zur Ebene.',
      erklaerung: 'E = ' + fr('σ', '2ε') + ' enthält keinen Abstand.' },
    { id: 'f9', thema: 'feld', wahr: false, text: 'Elektrostatische Feldlinien können geschlossen sein.',
      erklaerung: 'Das elektrostatische Feld ist wirbelfrei (∮E·ds = 0); Feldlinien laufen von + nach −.' },
    { id: 'f10', thema: 'feld', wahr: false, text: 'Halbiert man den Abstand zweier Punktladungen, verdoppelt sich die Kraft.',
      erklaerung: 'F ∝ ' + fr('1', 'r²') + ': halber Abstand, vierfache Kraft.' },
    { id: 'f11', thema: 'feld', wahr: false, text: 'Die Feldstärke einer Punktladung nimmt mit ' + fr('1', 'r') + ' ab.',
      erklaerung: 'Das Potential fällt mit ' + fr('1', 'r') + ', die Feldstärke mit ' + fr('1', 'r²') + '.' },
    { id: 'f12', thema: 'feld', wahr: false, text: 'Bei Superposition addiert man die Beträge der einzelnen Feldstärken.',
      erklaerung: 'Feldstärken sind Vektoren und werden komponentenweise addiert.' },
    { id: 'f13', thema: 'feld', wahr: false, text: 'Die Kraft auf eine negative Ladung zeigt in Richtung von E.',
      erklaerung: 'F = qE: Bei q < 0 zeigt die Kraft entgegen E.' },

    // ---------- Potential ----------
    { id: 'p1', thema: 'potential', wahr: true, text: 'In der Elektrostatik ist die Spannung zwischen zwei Punkten wegunabhängig (∮E·ds = 0).',
      erklaerung: 'Das Feld ist wirbelfrei, deshalb hängt ∫E·ds nur von Anfangs- und Endpunkt ab.' },
    { id: 'p2', thema: 'potential', wahr: true, text: 'Feldlinien stehen senkrecht auf Äquipotentialflächen.',
      erklaerung: 'Entlang einer Äquipotentialfläche ist dφ = 0, also hat E dort keine Komponente.' },
    { id: 'p3', thema: 'potential', wahr: true, text: 'Das Potential ist ein Skalar, die Feldstärke ein Vektor.',
      erklaerung: 'φ ist eine Zahl je Ort, E hat Betrag und Richtung.' },
    { id: 'p4', thema: 'potential', wahr: true, text: 'Es gilt E = −grad φ.',
      erklaerung: 'E zeigt in Richtung des stärksten Potentialabfalls.' },
    { id: 'p5', thema: 'potential', wahr: true, text: 'Verschiebt man eine Ladung entlang einer Äquipotentialfläche, verrichtet das Feld keine Arbeit.',
      erklaerung: 'W = q(φ<sub>A</sub> − φ<sub>B</sub>) = 0, da φ<sub>A</sub> = φ<sub>B</sub>.' },
    { id: 'p6', thema: 'potential', wahr: true, text: 'Die Spannung zwischen zwei Punkten hängt nicht von der Wahl des Bezugspunkts für das Potential ab.',
      erklaerung: 'U = φ<sub>1</sub> − φ<sub>2</sub>: Eine Konstante im Potential fällt bei der Differenz weg.' },
    { id: 'p7', thema: 'potential', wahr: false, text: 'Wenn φ = 0 ist, ist auch E = 0.',
      erklaerung: 'Gegenbeispiel: In der Mitte zwischen +Q und −Q ist φ = 0, aber E ≠ 0. E hängt von der Änderung von φ ab.' },
    { id: 'p8', thema: 'potential', wahr: false, text: 'Wenn E = 0 ist, ist auch φ = 0.',
      erklaerung: 'Gegenbeispiel: Im geladenen Leiter ist E = 0, aber φ ist eine Konstante ungleich 0.' },
    { id: 'p9', thema: 'potential', wahr: false, text: 'Das Potential einer Punktladung fällt mit ' + fr('1', 'r²') + ' ab.',
      erklaerung: 'φ = ' + fr('Q', '4πεr') + ' fällt mit ' + fr('1', 'r') + '; mit ' + fr('1', 'r²') + ' fällt die Feldstärke.' },
    { id: 'p10', thema: 'potential', wahr: false, text: 'Die Arbeit des elektrostatischen Feldes entlang eines geschlossenen Weges ist ungleich null.',
      erklaerung: 'Wirbelfreiheit: ∮E·ds = 0, also ist auch die Arbeit q∫E·ds auf jedem geschlossenen Weg null.' },
    { id: 'p11', thema: 'potential', wahr: false, text: 'Die Spannung zwischen zwei Punkten hängt von der Wahl des Bezugspunkts für das Potential ab.',
      erklaerung: 'Nur das Potential hängt vom Bezugspunkt ab; bei der Differenz U = φ<sub>1</sub> − φ<sub>2</sub> fällt die Konstante weg.' },
    { id: 'p12', thema: 'potential', wahr: false, text: 'Eine positive Ladung bewegt sich, nur unter dem Einfluss des Feldes, zu höherem Potential.',
      erklaerung: 'Die Kraft qE zeigt bei q > 0 in Richtung von E, also zu niedrigerem Potential.' },

    // ---------- Kondensator ----------
    { id: 'k1', thema: 'kondensator', wahr: true, text: 'Bei Reihenschaltung von Kondensatoren tragen alle dieselbe Ladung.',
      erklaerung: 'Die Ladung wird durch die Kette "durchgereicht" (Influenz auf den verbundenen Platten).' },
    { id: 'k2', thema: 'kondensator', wahr: true, text: 'Bei Parallelschaltung von Kondensatoren liegt an allen dieselbe Spannung.',
      erklaerung: 'Alle sind an dieselben zwei Knoten angeschlossen.' },
    { id: 'k3', thema: 'kondensator', wahr: true, text: 'Die Kapazität hängt nur von Geometrie und Material ab, nicht von Q oder U.',
      erklaerung: 'C = ' + fr('Q', 'U') + ' ist konstant: Doppelte Spannung bedeutet doppelte Ladung.' },
    { id: 'k4', thema: 'kondensator', wahr: true, text: 'Die Kapazität eines Plattenkondensators steigt mit ε<sub>r</sub>.',
      erklaerung: 'C = ' + fr('ε<sub>0</sub>ε<sub>r</sub>A', 'd') + ' ∝ ε<sub>r</sub>.' },
    { id: 'k5', thema: 'kondensator', wahr: true, text: 'Die Gesamtkapazität einer Reihenschaltung ist kleiner als die kleinste Einzelkapazität.',
      erklaerung: fr('1', 'C') + ' = Σ ' + fr('1', 'C<sub>i</sub>') + ' ist größer als jedes einzelne ' + fr('1', 'C<sub>i</sub>') + '.' },
    { id: 'k6', thema: 'kondensator', wahr: true, text: 'Im idealen Plattenkondensator ist das Feld zwischen den Platten homogen.',
      erklaerung: 'Randeffekte vernachlässigt: E = ' + fr('U', 'd') + ' ist überall zwischen den Platten gleich.' },
    { id: 'k7', thema: 'kondensator', wahr: false, text: 'Verdoppelt man den Plattenabstand, verdoppelt sich die Kapazität.',
      erklaerung: 'C = ' + fr('εA', 'd') + ' ∝ ' + fr('1', 'd') + ': Die Kapazität halbiert sich.' },
    { id: 'k8', thema: 'kondensator', wahr: false, text: 'Bei Reihenschaltung addieren sich die Kapazitäten.',
      erklaerung: 'In Reihe addieren sich die Kehrwerte; die Kapazitäten addieren sich bei Parallelschaltung.' },
    { id: 'k9', thema: 'kondensator', wahr: false, text: 'Die Kapazität eines Kondensators ist proportional zur angelegten Spannung.',
      erklaerung: 'C hängt nur von Geometrie und Material ab; Q ist proportional zu U.' },
    { id: 'k10', thema: 'kondensator', wahr: false, text: 'Bei Parallelschaltung tragen alle Kondensatoren dieselbe Ladung.',
      erklaerung: 'Parallel liegt dieselbe Spannung an, die Ladungen Q<sub>i</sub> = C<sub>i</sub>U sind verschieden.' },
    { id: 'k11', thema: 'kondensator', wahr: false, text: 'Vergrößert man die Plattenfläche, sinkt die Kapazität.',
      erklaerung: 'C = ' + fr('εA', 'd') + ' ∝ A: Die Kapazität steigt.' },

    // ---------- Dielektrikum, Grenzflächen ----------
    { id: 'd1', thema: 'dielektrikum', wahr: true, text: 'Die Normalkomponente von D ist an einer Grenzfläche ohne freie Flächenladung stetig.',
      erklaerung: 'Gauß mit einer flachen Dose über der Grenzfläche: D<sub>n1</sub> = D<sub>n2</sub>.' },
    { id: 'd2', thema: 'dielektrikum', wahr: true, text: 'Die Tangentialkomponente von E ist an einer Grenzfläche stetig.',
      erklaerung: 'Wirbelfreiheit (∮E·ds = 0) auf einem schmalen Rechteck über der Grenzfläche: E<sub>t1</sub> = E<sub>t2</sub>.' },
    { id: 'd3', thema: 'dielektrikum', wahr: true, text: 'Wird ein Dielektrikum in einen an der Quelle hängenden Plattenkondensator geschoben, steigt die Ladung auf den Platten.',
      erklaerung: 'U bleibt fest, C steigt, also steigt Q = CU (die Quelle liefert Ladung nach).' },
    { id: 'd4', thema: 'dielektrikum', wahr: true, text: 'Wird ein Dielektrikum in einen abgeklemmten Plattenkondensator geschoben, sinkt die Spannung.',
      erklaerung: 'Q bleibt fest, C steigt, also sinkt U = ' + fr('Q', 'C') + '.' },
    { id: 'd5', thema: 'dielektrikum', wahr: true, skriptCheck: true, text: 'Die Kraft auf die Grenzfläche zwischen zwei Dielektrika zeigt zum Medium mit dem kleineren ε.',
      erklaerung: 'Das Medium mit größerem ε wird in den Feldraum hineingezogen; deshalb wird ein Dielektrikum in den Kondensator gezogen.' },
    { id: 'd6', thema: 'dielektrikum', wahr: true, text: 'Bei gleicher Ladung ist die Feldstärke in einem vollständig gefüllten Plattenkondensator um den Faktor ε<sub>r</sub> kleiner als mit Luft.',
      erklaerung: 'D = ' + fr('Q', 'A') + ' bleibt gleich, E = ' + fr('D', 'ε<sub>0</sub>ε<sub>r</sub>') + ' sinkt um ε<sub>r</sub>.' },
    { id: 'd7', thema: 'dielektrikum', wahr: false, text: 'Ein Dielektrikum erhöht immer die Feldstärke.',
      erklaerung: 'Bei festem Q sinkt E (um ε<sub>r</sub>), bei fester Spannung bleibt E = ' + fr('U', 'd') + ' gleich.' },
    { id: 'd8', thema: 'dielektrikum', wahr: false, text: 'Bei einem abgeklemmten Kondensator bleibt die Spannung beim Einschieben eines Dielektrikums gleich.',
      erklaerung: 'Abgeklemmt bleibt Q fest; C steigt, also sinkt U = ' + fr('Q', 'C') + '.' },
    { id: 'd9', thema: 'dielektrikum', wahr: false, text: 'In einem Plattenkondensator mit Dielektrikum ist D bei gleicher Ladung kleiner als im Vakuum.',
      erklaerung: 'D = ' + fr('Q', 'A') + ' hängt nur von der freien Ladung ab; kleiner ist E.' },
    { id: 'd10', thema: 'dielektrikum', wahr: false, text: 'Bleibt ein Plattenkondensator an der Quelle, sinkt die Feldstärke beim vollständigen Füllen mit einem Dielektrikum.',
      erklaerung: 'U und d bleiben fest, also bleibt E = ' + fr('U', 'd') + ' gleich; D = εE steigt.' },
    { id: 'd11', thema: 'dielektrikum', wahr: false, text: 'Bei Schichtung in Reihe (Feld geht durch die Grenzfläche) ist die Feldstärke in beiden Schichten gleich.',
      erklaerung: 'Gleich ist D; E = ' + fr('D', 'ε') + ' ist im Material mit größerem ε kleiner.' },

    // ---------- Gauß ----------
    { id: 'g1', thema: 'gauss', wahr: true, text: 'Der Fluss von D durch eine geschlossene Fläche ist gleich der eingeschlossenen freien Ladung.',
      erklaerung: 'Gaußsches Gesetz: ∮D·dA = Q<sub>ein</sub>.' },
    { id: 'g2', thema: 'gauss', wahr: true, text: 'Das Gaußsche Gesetz gilt immer, ist aber nur bei Symmetrie praktisch zum Berechnen von E nutzbar.',
      erklaerung: 'Nur bei Symmetrie (Kugel, Zylinder, Ebene) ist D auf der Hüllfläche konstant und lässt sich vor das Integral ziehen.' },
    { id: 'g3', thema: 'gauss', wahr: true, text: 'Liegt eine Ladung außerhalb einer geschlossenen Fläche, ist ihr Gesamtfluss durch diese Fläche null.',
      erklaerung: 'Q<sub>ein</sub> = 0: Was auf einer Seite hineingeht, geht auf der anderen hinaus.' },
    { id: 'g4', thema: 'gauss', wahr: true, text: 'Im Inneren einer homogen geladenen Kugel wächst die Feldstärke linear mit r.',
      erklaerung: 'Eingeschlossene Ladung ∝ r³, Fläche ∝ r², also E = ' + fr('ϱr', '3ε') + '.' },
    { id: 'g5', thema: 'gauss', wahr: true, text: 'Außerhalb einer kugelsymmetrischen Ladungsverteilung ist das Feld so, als säße die Gesamtladung im Mittelpunkt.',
      erklaerung: 'Gauß mit Kugel vom Radius r: E = ' + fr('Q', '4πεr²') + ' mit der gesamten Ladung Q.' },
    { id: 'g6', thema: 'gauss', wahr: false, text: 'Das Gaußsche Gesetz gilt nur bei Kugelsymmetrie.',
      erklaerung: 'Es gilt für jede geschlossene Fläche; Symmetrie braucht man nur zum einfachen Ausrechnen.' },
    { id: 'g7', thema: 'gauss', wahr: false, text: 'Der Fluss durch eine Kugelhülle um eine Punktladung wächst mit dem Radius der Hülle.',
      erklaerung: 'Der Fluss ist gleich Q<sub>ein</sub>: D sinkt mit ' + fr('1', 'r²') + ', die Fläche wächst mit r², das Produkt bleibt gleich.' },
    { id: 'g8', thema: 'gauss', wahr: false, text: 'Bei einem Gauß-Zylinder um eine lange Linienladung trägt der Fluss durch die Deckel zum Ergebnis bei.',
      erklaerung: 'D steht radial, also parallel zu den Deckeln: Der Fluss durch die Deckel ist null.' },
    { id: 'g9', thema: 'gauss', wahr: false, text: 'Ist der Gesamtfluss durch eine geschlossene Fläche null, ist E überall auf der Fläche null.',
      erklaerung: 'Gegenbeispiel: Ladung außerhalb der Fläche. Der Fluss ist null, E auf der Fläche aber nicht.' },

    // ---------- Energie ----------
    { id: 'e1', thema: 'energie', wahr: true, text: 'Die Energie eines Kondensators ist im elektrischen Feld gespeichert (Energiedichte w = ½εE²).',
      erklaerung: 'Integriert man w = ½εE² über den Feldraum, erhält man W = ½CU².' },
    { id: 'e2', thema: 'energie', wahr: true, text: 'Für die Energie eines Kondensators gilt W = ½CU² = ' + fr('Q²', '2C') + ' = ½QU.',
      erklaerung: 'Die drei Formen gehen mit Q = CU ineinander über.' },
    { id: 'e3', thema: 'energie', wahr: true, text: 'Vergrößert man den Plattenabstand eines abgeklemmten Kondensators, steigt die gespeicherte Energie.',
      erklaerung: 'Q fest, C sinkt, W = ' + fr('Q²', '2C') + ' steigt; die Differenz ist die Arbeit beim Auseinanderziehen.' },
    { id: 'e4', thema: 'energie', wahr: true, text: 'Die Kraft zwischen den Platten eines abgeklemmten Plattenkondensators hängt nicht vom Plattenabstand ab.',
      erklaerung: 'F = ' + fr('Q²', '2εA') + ' enthält kein d, und Q bleibt fest.' },
    { id: 'e5', thema: 'energie', wahr: false, text: 'Die Energie eines Kondensators ist W = CU².',
      erklaerung: 'Richtig ist W = ½CU² (beim Aufladen steigt die Spannung von 0 auf U).' },
    { id: 'e6', thema: 'energie', wahr: false, text: 'Die Energiedichte des elektrischen Feldes ist proportional zu E.',
      erklaerung: 'w = ½εE² ist proportional zu E².' },
    { id: 'e7', thema: 'energie', wahr: false, text: 'Schiebt man in einen abgeklemmten Kondensator ein Dielektrikum, steigt die gespeicherte Energie.',
      erklaerung: 'Q fest, C steigt, also sinkt W = ' + fr('Q²', '2C') + ' (das Dielektrikum wird hineingezogen).' },
    { id: 'e8', thema: 'energie', wahr: false, text: 'Vergrößert man den Plattenabstand eines Kondensators an der Quelle, steigt die gespeicherte Energie.',
      erklaerung: 'U fest, C sinkt, also sinkt W = ½CU².' },

    // ---------- Einheiten ----------
    { id: 'u1', thema: 'einheiten', wahr: true, text: '1 V = 1 J/As = 1 W/A.',
      erklaerung: 'Spannung ist Energie pro Ladung (U = ' + fr('W', 'Q') + ') bzw. Leistung pro Strom.' },
    { id: 'u2', thema: 'einheiten', wahr: true, text: '1 F = 1 As/V.',
      erklaerung: 'C = ' + fr('Q', 'U') + '.' },
    { id: 'u3', thema: 'einheiten', wahr: true, text: 'Die relative Dielektrizitätszahl ε<sub>r</sub> ist einheitenlos.',
      erklaerung: 'ε<sub>r</sub> = ' + fr('ε', 'ε<sub>0</sub>') + ' ist ein Verhältnis zweier Größen mit gleicher Einheit.' },
    { id: 'u4', thema: 'einheiten', wahr: true, text: '1 µAs/cm² = 10<sup>−2</sup> As/m².',
      erklaerung: '10<sup>−6</sup> As / 10<sup>−4</sup> m² = 10<sup>−2</sup> As/m².' },
    { id: 'u5', thema: 'einheiten', wahr: true, text: '1 V/m = 1 N/As.',
      erklaerung: 'F = qE ⇒ [E] = N/As; mit 1 N = 1 VAs/m folgt V/m.' },
    { id: 'u6', thema: 'einheiten', wahr: false, text: 'Die relative Dielektrizitätszahl ε<sub>r</sub> hat die Einheit F/m.',
      erklaerung: 'F/m ist die Einheit von ε<sub>0</sub> bzw. ε = ε<sub>0</sub>ε<sub>r</sub>; ε<sub>r</sub> selbst ist einheitenlos.' },
    { id: 'u7', thema: 'einheiten', wahr: false, text: 'Die Einheit der elektrischen Feldstärke E ist V·m.',
      erklaerung: 'Richtig ist V/m (E = ' + fr('U', 'd') + ').' },
    { id: 'u8', thema: 'einheiten', wahr: false, text: 'Die Einheit der Verschiebungsdichte D ist V/m.',
      erklaerung: 'Richtig ist As/m² (∮D·dA = Q); V/m ist die Einheit von E.' },
    { id: 'u9', thema: 'einheiten', wahr: false, text: '1 cm² = 10<sup>−2</sup> m².',
      erklaerung: '1 cm² = (10<sup>−2</sup> m)² = 10<sup>−4</sup> m².' },
    { id: 'u10', thema: 'einheiten', wahr: false, text: '1 mm³ = 10<sup>−6</sup> m³.',
      erklaerung: '1 mm³ = (10<sup>−3</sup> m)³ = 10<sup>−9</sup> m³.' },
    { id: 'u11', thema: 'einheiten', wahr: false, text: '1 pF = 10<sup>−9</sup> F.',
      erklaerung: 'pico = 10<sup>−12</sup>; 10<sup>−9</sup> ist nano.' }
  ];

  // =====================================================================
  //  Einheitenbank
  // =====================================================================
  // dim = Exponenten der SI-Basiseinheiten [kg, m, s, A]
  var UNIT_BANK = [
    { id: 'Q', groesse: 'Ladung', symbol: 'Q', unit: 'As (= C, Coulomb)', si: 'A·s', dim: [0, 0, 1, 1] },
    { id: 'U', groesse: 'Spannung', symbol: 'U', unit: 'V = W/A = J/As', si: 'kg·m²/(A·s³)', dim: [1, 2, -3, -1] },
    { id: 'phi', groesse: 'Potential', symbol: 'φ', unit: 'V = J/As', si: 'kg·m²/(A·s³)', dim: [1, 2, -3, -1] },
    { id: 'E', groesse: 'elektrische Feldstärke', symbol: 'E', unit: 'V/m = N/As', si: 'kg·m/(A·s³)', dim: [1, 1, -3, -1] },
    { id: 'D', groesse: 'Verschiebungsdichte (Flussdichte)', symbol: 'D', unit: 'As/m²', si: 'A·s/m²', dim: [0, -2, 1, 1] },
    { id: 'sigma', groesse: 'Flächenladungsdichte', symbol: 'σ', unit: 'As/m²', si: 'A·s/m²', dim: [0, -2, 1, 1] },
    { id: 'lambda', groesse: 'Linienladungsdichte', symbol: 'λ', unit: 'As/m', si: 'A·s/m', dim: [0, -1, 1, 1] },
    { id: 'rho', groesse: 'Raumladungsdichte', symbol: 'ϱ', unit: 'As/m³', si: 'A·s/m³', dim: [0, -3, 1, 1] },
    { id: 'C', groesse: 'Kapazität', symbol: 'C', unit: 'F = As/V', si: 'A²·s⁴/(kg·m²)', dim: [-1, -2, 4, 2] },
    { id: 'eps0', groesse: 'elektrische Feldkonstante', symbol: 'ε<sub>0</sub>', unit: 'As/(Vm) = F/m', si: 'A²·s⁴/(kg·m³)', dim: [-1, -3, 4, 2] },
    { id: 'W', groesse: 'Energie', symbol: 'W', unit: 'J = Nm = Ws = VAs', si: 'kg·m²/s²', dim: [1, 2, -2, 0] },
    { id: 'P', groesse: 'Leistung', symbol: 'P', unit: 'W = VA = J/s', si: 'kg·m²/s³', dim: [1, 2, -3, 0] },
    { id: 'F', groesse: 'Kraft', symbol: 'F', unit: 'N = kg·m/s²', si: 'kg·m/s²', dim: [1, 1, -2, 0] },
    { id: 'w', groesse: 'Energiedichte', symbol: 'w', unit: 'J/m³ = N/m²', si: 'kg/(m·s²)', dim: [1, -1, -2, 0] },
    { id: 'epsr', groesse: 'relative Dielektrizitätszahl', symbol: 'ε<sub>r</sub>', unit: 'einheitenlos', si: 'einheitenlos (1)', dim: [0, 0, 0, 0] },
    { id: 'angle', groesse: 'Winkel', symbol: 'α', unit: 'einheitenlos (rad)', si: 'einheitenlos (1)', dim: [0, 0, 0, 0] },
    { id: 'solid', groesse: 'Raumwinkel', symbol: 'Ω', unit: 'einheitenlos (sr)', si: 'einheitenlos (1)', dim: [0, 0, 0, 0] }
  ];

  // =====================================================================
  //  Umrechnungsbank
  // =====================================================================
  // Zehnerexponenten der Präfixe
  var PREFIX = { 'p': -12, 'n': -9, 'µ': -6, 'm': -3, 'c': -2, '': 0, 'k': 3, 'M': 6 };

  // Eine Umrechnung "a <text>" -> "a·10^exp <siUnit>".
  // parts: Teile der Einheit [Präfix, Potenz, Grundeinheit], z. B. µAs/cm² = [µ, 1, As], [c, −2, m].
  // kind: 'praefix' (nur Präfix), 'flaeche' (Fläche/Volumen), 'zusammengesetzt' (Bruch)
  var CONVERSIONS = [
    { text: 'pF', siUnit: 'F', parts: [['p', 1, 'F']], kind: 'praefix' },
    { text: 'nF', siUnit: 'F', parts: [['n', 1, 'F']], kind: 'praefix' },
    { text: 'µF', siUnit: 'F', parts: [['µ', 1, 'F']], kind: 'praefix' },
    { text: 'mm', siUnit: 'm', parts: [['m', 1, 'm']], kind: 'praefix' },
    { text: 'cm', siUnit: 'm', parts: [['c', 1, 'm']], kind: 'praefix' },
    { text: 'mm²', siUnit: 'm²', parts: [['m', 2, 'm']], kind: 'flaeche' },
    { text: 'cm²', siUnit: 'm²', parts: [['c', 2, 'm']], kind: 'flaeche' },
    { text: 'mm³', siUnit: 'm³', parts: [['m', 3, 'm']], kind: 'flaeche' },
    { text: 'cm³', siUnit: 'm³', parts: [['c', 3, 'm']], kind: 'flaeche' },
    { text: 'µAs/cm²', siUnit: 'As/m²', parts: [['µ', 1, 'As'], ['c', -2, 'm']], kind: 'zusammengesetzt' },
    { text: 'nAs/mm', siUnit: 'As/m', parts: [['n', 1, 'As'], ['m', -1, 'm']], kind: 'zusammengesetzt' },
    { text: 'kV/cm', siUnit: 'V/m', parts: [['k', 1, 'V'], ['c', -1, 'm']], kind: 'zusammengesetzt' },
    { text: 'mV/µm', siUnit: 'V/m', parts: [['m', 1, 'V'], ['µ', -1, 'm']], kind: 'zusammengesetzt' },
    { text: 'nAs/cm³', siUnit: 'As/m³', parts: [['n', 1, 'As'], ['c', -3, 'm']], kind: 'zusammengesetzt' },
    { text: 'µs', siUnit: 's', parts: [['µ', 1, 's']], kind: 'praefix' },
    { text: 'ms', siUnit: 's', parts: [['m', 1, 's']], kind: 'praefix' },
    { text: 'kV', siUnit: 'V', parts: [['k', 1, 'V']], kind: 'praefix' },
    { text: 'mV', siUnit: 'V', parts: [['m', 1, 'V']], kind: 'praefix' }
  ];

  // Richtiger Zehnerexponent einer Umrechnung: Summe Präfix-Exponent · Potenz
  function conversionExponent(conv) {
    var e = 0;
    for (var i = 0; i < conv.parts.length; i++) e += PREFIX[conv.parts[i][0]] * conv.parts[i][1];
    return e;
  }

  // Typische falsche Exponenten mit Fehlerart:
  //   flaechenfaktor: Potenz der Länge vergessen (cm² wie cm umgerechnet)
  //   praefix:        ein Präfix mit dem Nachbarpräfix verwechselt (10³ daneben)
  //   exponent:       Vorzeichen des Exponenten falsch oder um 1–2 Stellen verzählt
  function conversionMistakes(conv) {
    var right = conversionExponent(conv);
    var list = [];
    function add(e, kind) {
      if (e === right) return;
      for (var i = 0; i < list.length; i++) if (list[i].exp === e) return;
      list.push({ exp: e, kind: kind });
    }
    // Flächenfaktor: |Potenz| > 1 wie 1 behandelt
    var hasPower = conv.parts.some(function (p) { return Math.abs(p[1]) > 1; });
    if (hasPower) {
      var lin = 0;
      for (var i = 0; i < conv.parts.length; i++) lin += PREFIX[conv.parts[i][0]] * Math.sign(conv.parts[i][1]);
      add(lin, 'flaechenfaktor');
    }
    // Präfix verwechselt: ein Teil mit Präfix-Exponent ±3
    for (var j = 0; j < conv.parts.length; j++) {
      add(right + 3 * conv.parts[j][1], 'praefix');
      add(right - 3 * conv.parts[j][1], 'praefix');
    }
    // Exponent falsch: Vorzeichen, ±1, ±2
    add(-right, 'exponent');
    add(right + 1, 'exponent');
    add(right - 1, 'exponent');
    add(right + 2, 'exponent');
    return list;
  }

  // =====================================================================
  //  Formeln für die Dimensionsprobe
  // =====================================================================
  // Jede Größe als Exponenten [kg, m, s, A]; Zahlen (4π, ½, ln) sind dimensionslos.
  var DIM = {
    Q: [0, 0, 1, 1], U: [1, 2, -3, -1], E: [1, 1, -3, -1], D: [0, -2, 1, 1],
    lambda: [0, -1, 1, 1], rho: [0, -3, 1, 1], C: [-1, -2, 4, 2], eps: [-1, -3, 4, 2],
    W: [1, 2, -2, 0], F: [1, 1, -2, 0], w: [1, -1, -2, 0], len: [0, 1, 0, 0], A: [0, 2, 0, 0]
  };

  // Formel: lhs = Größe links; f = { Größe: Potenz } rechts; html = Anzeige.
  // wrong: Varianten, die dimensionsmäßig NICHT stimmen (prüft tests/run.js).
  var FORMULAS = [
    { name: 'Feldstärke der Punktladung', lhs: 'E', html: 'E = ' + fr('Q', '4πεr²'), f: { Q: 1, eps: -1, len: -2 },
      wrong: [
        { html: 'E = ' + fr('Q', '4πεr'), f: { Q: 1, eps: -1, len: -1 } },
        { html: 'E = ' + fr('Qε', '4πr²'), f: { Q: 1, eps: 1, len: -2 } },
        { html: 'E = ' + fr('Q', '4πr²'), f: { Q: 1, len: -2 } }
      ] },
    { name: 'Kapazität des Plattenkondensators', lhs: 'C', html: 'C = ' + fr('εA', 'd'), f: { eps: 1, A: 1, len: -1 },
      wrong: [
        { html: 'C = ' + fr('εd', 'A'), f: { eps: 1, len: 1, A: -1 } },
        { html: 'C = εAd', f: { eps: 1, A: 1, len: 1 } },
        { html: 'C = ' + fr('A', 'εd'), f: { eps: -1, A: 1, len: -1 } }
      ] },
    { name: 'Coulomb-Kraft', lhs: 'F', html: 'F = ' + fr('Q<sub>1</sub>Q<sub>2</sub>', '4πεr²'), f: { Q: 2, eps: -1, len: -2 },
      wrong: [
        { html: 'F = ' + fr('Q<sub>1</sub>Q<sub>2</sub>', '4πεr'), f: { Q: 2, eps: -1, len: -1 } },
        { html: 'F = ' + fr('Q<sub>1</sub>', '4πεr²'), f: { Q: 1, eps: -1, len: -2 } },
        { html: 'F = ' + fr('εQ<sub>1</sub>Q<sub>2</sub>', '4πr²'), f: { Q: 2, eps: 1, len: -2 } }
      ] },
    { name: 'Potential der Punktladung', lhs: 'U', html: 'φ = ' + fr('Q', '4πεr'), f: { Q: 1, eps: -1, len: -1 },
      wrong: [
        { html: 'φ = ' + fr('Q', '4πεr²'), f: { Q: 1, eps: -1, len: -2 } },
        { html: 'φ = ' + fr('Qr', '4πε'), f: { Q: 1, eps: -1, len: 1 } },
        { html: 'φ = ' + fr('Q', '4πr'), f: { Q: 1, len: -1 } }
      ] },
    { name: 'Energie des Kondensators', lhs: 'W', html: 'W = ½CU²', f: { C: 1, U: 2 },
      wrong: [
        { html: 'W = ½CU', f: { C: 1, U: 1 } },
        { html: 'W = ½C²U', f: { C: 2, U: 1 } },
        { html: 'W = ' + fr('C', '2U²'), f: { C: 1, U: -2 } }
      ] },
    { name: 'Energiedichte', lhs: 'w', html: 'w = ½εE²', f: { eps: 1, E: 2 },
      wrong: [
        { html: 'w = ½εE', f: { eps: 1, E: 1 } },
        { html: 'w = ½ε²E²', f: { eps: 2, E: 2 } },
        { html: 'w = ' + fr('E²', '2ε'), f: { eps: -1, E: 2 } }
      ] },
    { name: 'Feld der Linienladung', lhs: 'E', html: 'E = ' + fr('λ', '2περ'), f: { lambda: 1, eps: -1, len: -1 },
      wrong: [
        { html: 'E = ' + fr('λ', '2περ²'), f: { lambda: 1, eps: -1, len: -2 } },
        { html: 'E = ' + fr('λρ', '2πε'), f: { lambda: 1, eps: -1, len: 1 } },
        { html: 'E = ' + fr('λ', '2πρ'), f: { lambda: 1, len: -1 } }
      ] },
    { name: 'Feld in der homogen geladenen Kugel', lhs: 'E', html: 'E = ' + fr('ϱr', '3ε'), f: { rho: 1, len: 1, eps: -1 },
      wrong: [
        { html: 'E = ' + fr('ϱr²', '3ε'), f: { rho: 1, len: 2, eps: -1 } },
        { html: 'E = ' + fr('ϱ', '3εr'), f: { rho: 1, len: -1, eps: -1 } },
        { html: 'E = ' + fr('ϱr', '3'), f: { rho: 1, len: 1 } }
      ] },
    { name: 'Verschiebungsdichte', lhs: 'D', html: 'D = εE', f: { eps: 1, E: 1 },
      wrong: [
        { html: 'D = ' + fr('E', 'ε'), f: { eps: -1, E: 1 } },
        { html: 'D = εE²', f: { eps: 1, E: 2 } },
        { html: 'D = ε²E', f: { eps: 2, E: 1 } }
      ] },
    { name: 'Kraft zwischen den Platten', lhs: 'F', html: 'F = ' + fr('Q²', '2εA'), f: { Q: 2, eps: -1, A: -1 },
      wrong: [
        { html: 'F = ' + fr('Q²', '2εA²'), f: { Q: 2, eps: -1, A: -2 } },
        { html: 'F = ' + fr('Q', '2εA'), f: { Q: 1, eps: -1, A: -1 } },
        { html: 'F = ' + fr('Q²', '2εd'), f: { Q: 2, eps: -1, len: -1 } }
      ] },
    { name: 'Ladung und Kapazität', lhs: 'Q', html: 'Q = CU', f: { C: 1, U: 1 },
      wrong: [
        { html: 'Q = ' + fr('C', 'U'), f: { C: 1, U: -1 } },
        { html: 'Q = CU²', f: { C: 1, U: 2 } },
        { html: 'Q = ' + fr('U', 'C'), f: { C: -1, U: 1 } }
      ] },
    { name: 'Flussdichte der Punktladung', lhs: 'D', html: 'D = ' + fr('Q', '4πr²'), f: { Q: 1, len: -2 },
      wrong: [
        { html: 'D = ' + fr('Q', '4πεr²'), f: { Q: 1, eps: -1, len: -2 } },
        { html: 'D = ' + fr('Q', '4πr'), f: { Q: 1, len: -1 } },
        { html: 'D = ' + fr('Q', '4πr³'), f: { Q: 1, len: -3 } }
      ] },
    { name: 'Kapazität des Zylinderkondensators', lhs: 'C', html: 'C = ' + fr('2πεl', 'ln(r<sub>a</sub>/r<sub>i</sub>)'), f: { eps: 1, len: 1 },
      wrong: [
        { html: 'C = ' + fr('2πε', 'l · ln(r<sub>a</sub>/r<sub>i</sub>)'), f: { eps: 1, len: -1 } },
        { html: 'C = ' + fr('2πl', 'ε · ln(r<sub>a</sub>/r<sub>i</sub>)'), f: { eps: -1, len: 1 } },
        { html: 'C = ' + fr('2πεl²', 'ln(r<sub>a</sub>/r<sub>i</sub>)'), f: { eps: 1, len: 2 } }
      ] }
  ];

  // Dimension der rechten Seite: Summe der Exponenten
  function formulaDim(f) {
    var d = [0, 0, 0, 0];
    for (var key in f) {
      for (var i = 0; i < 4; i++) d[i] += DIM[key][i] * f[key];
    }
    return d;
  }

  function byId(id) {
    for (var i = 0; i < STATEMENTS.length; i++) if (STATEMENTS[i].id === id) return STATEMENTS[i];
    return null;
  }

  return {
    THEMES: THEMES, GROUPS: GROUPS, STATEMENTS: STATEMENTS, byId: byId,
    UNIT_BANK: UNIT_BANK, PREFIX: PREFIX, CONVERSIONS: CONVERSIONS,
    conversionExponent: conversionExponent, conversionMistakes: conversionMistakes,
    DIM: DIM, FORMULAS: FORMULAS, formulaDim: formulaDim
  };
})();

if (typeof module !== 'undefined') module.exports = Statements;
