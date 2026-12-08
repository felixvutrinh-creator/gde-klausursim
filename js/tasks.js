// tasks.js: Aufgaben-Generatoren (Rechenaufgaben und Multiple Choice).
//
// Rechenaufgabe:  CALC[id] = { title, params(rng), build(p) }
//   params(rng) zieht glatte Zufallswerte (intern SI) und die Anzeigeeinheiten.
//   build(p)    ist die Lösungsfunktion: berechnet alles und liefert
//               { text, fields: [...], steps: [...] }.
//   Ein Feld:   { key, label, valueSI, unit, answer, mistakes, isAngle }
//               answer = richtige Zahl in der angezeigten Einheit.
//               mistakes = typische falsche Ergebnisse (SI) für die Fehlerdiagnose.
//
// MC-Frage:      MC[id] = { title, gen(rng) } -> { text, options, correctIndex, explanation }

var CONFIG = (typeof module !== 'undefined') ? require('./config.js') : CONFIG;
var RNG = (typeof module !== 'undefined') ? require('./rng.js') : RNG;
var Phys = (typeof module !== 'undefined') ? require('./physics.js') : Phys;
var Grade = (typeof module !== 'undefined') ? require('./grade.js') : Grade;
var Fig = (typeof module !== 'undefined') ? require('./figures.js') : Fig;
var St = (typeof module !== 'undefined') ? require('./statements.js') : Statements;

var Tasks = (function () {

  var fmt = Grade.fmt;
  var UNITS = Grade.UNITS;
  var NB = ' ';   // geschütztes Leerzeichen zwischen Zahl und Einheit
  var aText = Fig.aText;   // Vielfache von a als Text: 2 -> "2a"

  // ---------- kleine Hilfsfunktionen für Texte ----------

  // SI-Wert in gewünschter Einheit anzeigen: show(0.06, 'cm') -> "6 cm"
  function show(valueSI, unit) {
    return fmt(valueSI / UNITS[unit]) + NB + unit;
  }

  // Wie show, aber mit Vorzeichen "+" bei positiven Werten (für Ladungen)
  function showSigned(valueSI, unit) {
    var s = show(valueSI, unit);
    return valueSI > 0 ? '+' + s : s;
  }

  // Zahl mit SI-Einheit anzeigen: si(2.247e-5, 'N') -> "2,247·10⁻⁵ N"
  function si(value, unit) {
    return fmt(value) + NB + unit;
  }

  // ---------- Mathe-Darstellung (nur Optik, siehe .frac/.sqrt/.int in style.css) ----------

  // Bruch: Zähler über Nenner mit Bruchstrich. frac('Q', '4πε₀r²')
  function frac(num, den) {
    return '<span class="frac"><span class="num">' + num + '</span><span class="den">' + den + '</span></span>';
  }

  // Wurzel mit Strich über dem Radikanden. sqrt('Δx² + Δy²')
  function sqrt(x) {
    return '<span class="sqrt">√<span class="rad">' + x + '</span></span>';
  }

  // Integralzeichen mit unterer und oberer Grenze
  function integral(lower, upper) {
    return '<span class="int">∫<span class="lims"><span>' + upper + '</span><span>' + lower + '</span></span></span>';
  }

  // Text zum Medium
  function mediumText(epsR) {
    if (epsR === 1) return 'im Vakuum';
    return 'in einem Medium mit ε<sub>r</sub>' + NB + '=' + NB + epsR;
  }

  // Ein Eingabefeld anlegen. units: mögliche Einheiten, die lesbarste wird gewählt.
  function field(key, label, valueSI, units, extra) {
    var unit = Grade.chooseUnit(valueSI, units);
    var f = {
      key: key,
      label: label,
      valueSI: valueSI,
      unit: unit,
      answer: valueSI / UNITS[unit],
      isAngle: false,
      mistakes: []
    };
    if (extra) {
      for (var k in extra) f[k] = extra[k];
    }
    return f;
  }

  // Ein typischer Fehler: welcher Wert (SI) dabei herauskommt, Art und Hinweis
  function mistake(valueSI, kind, hint) {
    return { valueSI: valueSI, kind: kind, hint: hint };
  }

  // Ergebniszeile für den Lösungsweg: "|F| = 2,247·10⁻⁵ N = 22,47 µN"
  function resultLine(f, siUnit) {
    var line = f.label + ' = ' + si(f.valueSI, siUnit);
    if (f.unit !== siUnit) line += ' = <b>' + show(f.valueSI, f.unit) + '</b>';
    else line = f.label + ' = <b>' + si(f.valueSI, siUnit) + '</b>';
    return line;
  }

  var CALC = {};
  var MC = {};

  // =====================================================================
  //  RECHENAUFGABEN
  // =====================================================================

  // ---------- Coulomb-Kraft ----------
  CALC.coulomb = {
    title: 'Coulomb-Kraft',
    params: function (rng) {
      return {
        Q1: rng.sign() * rng.pick([1, 2, 3, 4, 5, 6, 8]) * 1e-9,
        Q2: rng.sign() * rng.pick([1, 2, 3, 4, 5, 6, 8]) * 1e-9,
        r: rng.pick([2, 3, 4, 5, 6, 8, 10, 12, 15]) * 1e-2,
        epsR: rng.next() < 0.7 ? 1 : rng.pick([2, 3, 4, 5]),
        rUnit: rng.pick(['cm', 'mm'])
      };
    },
    build: function (p) {
      var epsR = p.epsR || 1;
      var rUnit = p.rUnit || 'cm';
      var F = Phys.coulombForce(p.Q1, p.Q2, p.r, epsR);   // Coulomb-Gesetz
      var Fabs = Math.abs(F);

      var fF = field('F', '|F|', Fabs, ['N', 'mN', 'µN']);
      fF.mistakes.push(mistake(Math.abs(Phys.pointField(p.Q1, p.r, epsR)), 'eine_ladung',
        'Nur eine Ladung eingesetzt? ' + frac('Q', '4πεr²') + ' ist die Feldstärke; für die Kraft braucht man Q₁·Q₂.'));
      fF.mistakes.push(mistake(Math.abs(Phys.pointField(p.Q2, p.r, epsR)), 'eine_ladung',
        'Nur eine Ladung eingesetzt? ' + frac('Q', '4πεr²') + ' ist die Feldstärke; für die Kraft braucht man Q₁·Q₂.'));
      fF.mistakes.push(mistake(Fabs * p.r, 'formel', 'Abstand nicht quadriert? Im Coulomb-Gesetz steht r².'));
      if (epsR !== 1) {
        fF.mistakes.push(mistake(Fabs * epsR, 'formel', 'ε<sub>r</sub> vergessen? Im Medium ist die Kraft um den Faktor ε<sub>r</sub> kleiner.'));
      }

      var text = 'Zwei Punktladungen Q<sub>1</sub> = ' + showSigned(p.Q1, 'nAs') +
        ' und Q<sub>2</sub> = ' + showSigned(p.Q2, 'nAs') + ' befinden sich ' + mediumText(epsR) +
        ' im Abstand r = ' + show(p.r, rUnit) + ' voneinander. Berechnen Sie den Betrag der Kraft zwischen den Ladungen.';

      var steps = [
        'Umrechnen in SI: Q<sub>1</sub> = ' + si(p.Q1, 'As') + ', Q<sub>2</sub> = ' + si(p.Q2, 'As') + ', r = ' + si(p.r, 'm'),
        'Coulomb-Gesetz: |F| = ' + frac('|Q<sub>1</sub>·Q<sub>2</sub>|', '4π ε<sub>0</sub> ε<sub>r</sub> r²'),
        '|F| = ' + frac(si(Math.abs(p.Q1 * p.Q2), 'A²s²'), '4π · ' + si(Phys.EPS0, 'As/(Vm)') + ' · ' + epsR + ' · ' + si(p.r * p.r, 'm²')),
        resultLine(fF, 'N'),
        'Die Kraft ist ' + (F > 0 ? 'abstoßend (gleiche Vorzeichen).' : 'anziehend (verschiedene Vorzeichen).')
      ];
      return { text: text, fields: [fF], steps: steps, figure: Fig.coulomb(p) };
    }
  };

  // ---------- Feld einer Punktladung (Betrag und Komponenten) ----------
  CALC.feld_punkt = {
    title: 'Feld einer Punktladung',
    params: function (rng) {
      var qx = rng.randInt(-2, 2);
      var qy = rng.randInt(-2, 2);
      var px, py;
      do {
        px = rng.randInt(-6, 6);
        py = rng.randInt(-6, 6);
      } while (px === qx || py === qy);   // beide Komponenten ungleich null
      return {
        Q: rng.sign() * rng.pick([1, 2, 3, 4, 5, 6, 8, 10]) * 1e-9,
        qx: qx * 1e-2, qy: qy * 1e-2,
        px: px * 1e-2, py: py * 1e-2
      };
    },
    build: function (p) {
      var dx = p.px - p.qx;
      var dy = p.py - p.qy;
      var r = Math.sqrt(dx * dx + dy * dy);
      var E = Phys.pointField(p.Q, r);                       // Feld einer Punktladung
      var Ev = Phys.pointFieldVec(p.Q, p.qx, p.qy, p.px, p.py);

      var units = ['V/m', 'kV/m', 'MV/m'];
      var fE = field('E', '|E|', Math.abs(E), units);
      fE.mistakes.push(mistake(Math.abs(E) * r, 'formel', 'Abstand nicht quadriert? E = ' + frac('Q', '4πεr²') + '.'));
      // Ex und Ey in derselben Einheit wie |E| abfragen
      var fEx = field('Ex', 'E<sub>x</sub>', Ev.x, [fE.unit]);
      var fEy = field('Ey', 'E<sub>y</sub>', Ev.y, [fE.unit]);
      fEx.mistakes.push(mistake(Ev.y, 'formel', 'x- und y-Komponente vertauscht? E<sub>x</sub> = E · ' + frac('Δx', 'r') + '.'));
      fEy.mistakes.push(mistake(Ev.x, 'formel', 'x- und y-Komponente vertauscht? E<sub>y</sub> = E · ' + frac('Δy', 'r') + '.'));

      var pos = function (x, y) { return '(' + fmt(x / 1e-2) + NB + 'cm | ' + fmt(y / 1e-2) + NB + 'cm)'; };
      var text = 'Eine Punktladung Q = ' + showSigned(p.Q, 'nAs') + ' sitzt im Vakuum im Punkt ' + pos(p.qx, p.qy) +
        ' der x-y-Ebene. Berechnen Sie im Punkt P' + pos(p.px, p.py) +
        ' den Betrag der elektrischen Feldstärke sowie die Komponenten E<sub>x</sub> und E<sub>y</sub> (mit Vorzeichen).';

      var steps = [
        'Verbindungsvektor von Q nach P: Δx = ' + si(dx, 'm') + ', Δy = ' + si(dy, 'm'),
        'Abstand (Pythagoras): r = ' + sqrt('Δx² + Δy²') + ' = ' + si(r, 'm'),
        'Feld einer Punktladung: |E| = ' + frac('|Q|', '4π ε<sub>0</sub> r²'),
        resultLine(fE, 'V/m'),
        'Komponenten über den Einheitsvektor: E<sub>x</sub> = E · ' + frac('Δx', 'r') + ', E<sub>y</sub> = E · ' + frac('Δy', 'r') + ' (E mit Vorzeichen von Q; bei Q < 0 zeigt E zur Ladung hin)',
        resultLine(fEx, 'V/m'),
        resultLine(fEy, 'V/m')
      ];
      return { text: text, fields: [fE, fEx, fEy], steps: steps, figure: Fig.feldPunkt(p) };
    }
  };

  // ---------- Plattenkondensator mit Dielektrikum (C, Q, E, W) ----------
  CALC.platte = {
    title: 'Plattenkondensator mit Dielektrikum',
    params: function (rng) {
      return {
        A: rng.pick([20, 25, 40, 50, 80, 100, 200]) * 1e-4,
        d: rng.pick([0.5, 1, 1.5, 2, 3, 4, 5]) * 1e-3,
        epsR: rng.pick([2, 3, 4, 5, 6]),
        U: rng.pick([50, 100, 150, 200, 250, 500, 1000]),
        AUnit: rng.next() < 0.8 ? 'cm²' : 'mm²'
      };
    },
    build: function (p) {
      var AUnit = p.AUnit || 'cm²';
      var C = Phys.plateCapacitance(p.A, p.d, p.epsR);   // C = εA/d
      var Q = C * p.U;                                    // Q = C·U
      var E = p.U / p.d;                                  // homogenes Feld E = U/d
      var W = Phys.energyCU(C, p.U);                      // W = ½CU²

      var fC = field('C', 'C', C, ['pF', 'nF']);
      fC.mistakes.push(mistake(C / p.epsR, 'formel', 'ε<sub>r</sub> vergessen? C = ' + frac('ε<sub>0</sub> ε<sub>r</sub> A', 'd') + '.'));
      var fQ = field('Q', 'Q', Q, ['pAs', 'nAs', 'µAs']);
      fQ.mistakes.push(mistake(Q / p.epsR, 'formel', 'ε<sub>r</sub> in C vergessen?'));
      var fE = field('E', 'E', E, ['V/m', 'kV/m', 'MV/m']);
      fE.mistakes.push(mistake(E / p.epsR, 'formel', 'Bei fester Spannung gilt E = ' + frac('U', 'd') + ', unabhängig von ε<sub>r</sub>.'));
      var fW = field('W', 'W', W, ['nJ', 'µJ', 'mJ']);
      fW.mistakes.push(mistake(W / p.epsR, 'formel', 'ε<sub>r</sub> in C vergessen?'));

      var text = 'Ein Plattenkondensator hat die Plattenfläche A = ' + show(p.A, AUnit) +
        ' und den Plattenabstand d = ' + show(p.d, 'mm') + '. Der Raum zwischen den Platten ist vollständig mit einem Dielektrikum (ε<sub>r</sub> = ' + p.epsR +
        ') gefüllt. Der Kondensator liegt an der Spannung U = ' + show(p.U, 'V') +
        '. Berechnen Sie Kapazität C, Ladung Q, Feldstärke E und gespeicherte Energie W.';

      var steps = [
        'Umrechnen in SI: A = ' + si(p.A, 'm²') + ', d = ' + si(p.d, 'm'),
        'Plattenkondensator: C = ' + frac('ε<sub>0</sub> ε<sub>r</sub> A', 'd'),
        resultLine(fC, 'F'),
        'Ladung: Q = C · U',
        resultLine(fQ, 'As'),
        'Homogenes Feld: E = ' + frac('U', 'd'),
        resultLine(fE, 'V/m'),
        'Energie: W = ½ C U²',
        resultLine(fW, 'J')
      ];
      return { text: text, fields: [fC, fQ, fE, fW], steps: steps, figure: Fig.platte(p) };
    }
  };

  // ---------- Gauß: homogen geladene Kugel, innen und außen ----------
  CALC.gauss_kugel = {
    title: 'Gauß: geladene Kugel innen/außen',
    params: function (rng) {
      var R = rng.pick([2, 3, 4, 5, 6, 8, 10]) * 1e-2;
      return {
        rho: rng.pick([1, 2, 3, 4, 5, 8, 10]) * 1e-6,
        R: R,
        r1: R * rng.pick([0.25, 0.5, 0.75]),
        r2: R * rng.pick([1.5, 2, 2.5, 3])
      };
    },
    build: function (p) {
      var Q = Phys.sphereCharge(p.rho, p.R);              // Q = ϱ · 4/3 π R³
      var E1 = Phys.sphereFieldInside(p.rho, p.r1);       // innen: E = ϱr/(3ε)
      var E2 = Phys.sphereFieldOutside(Q, p.r2);          // außen: E = Q/(4πεr²)

      var fQ = field('Q', 'Q', Q, ['pAs', 'nAs', 'µAs']);
      fQ.mistakes.push(mistake(p.rho * p.R * p.R * p.R, 'formel', 'Kugelvolumen vergessen? V = ' + frac('4', '3') + ' π R³.'));
      fQ.mistakes.push(mistake(p.rho * 4 * Math.PI * p.R * p.R * p.R, 'formel', 'Kugelvolumen ist ' + frac('4', '3') + ' π R³, nicht 4π R³.'));
      fQ.mistakes.push(mistake(p.rho * 4 * Math.PI * p.R * p.R, 'formel', 'Kugeloberfläche 4πR² statt Volumen ' + frac('4', '3') + 'πR³ genommen?'));
      var fE1 = field('E1', 'E(r<sub>1</sub>)', E1, ['V/m', 'kV/m']);
      fE1.mistakes.push(mistake(Phys.pointField(Q, p.r1), 'formel',
        'Außen-Formel innen benutzt? Innen zählt nur die eingeschlossene Ladung: E = ' + frac('ϱr', '3ε<sub>0</sub>') + '.'));
      var fE2 = field('E2', 'E(r<sub>2</sub>)', E2, ['V/m', 'kV/m']);
      fE2.mistakes.push(mistake(Phys.sphereFieldInside(p.rho, p.r2), 'formel',
        'Innen-Formel außen benutzt? Außen wirkt die Kugel wie eine Punktladung Q.'));

      var text = 'Eine Kugel mit dem Radius R = ' + show(p.R, 'cm') +
        ' ist im Vakuum homogen mit der Raumladungsdichte ϱ = ' + show(p.rho, 'µAs/m³') +
        ' geladen. Berechnen Sie die Gesamtladung Q der Kugel und den Betrag der Feldstärke in den Abständen r<sub>1</sub> = ' +
        show(p.r1, 'cm') + ' und r<sub>2</sub> = ' + show(p.r2, 'cm') + ' vom Kugelmittelpunkt.';

      var steps = [
        'Umrechnen in SI: R = ' + si(p.R, 'm') + ', ϱ = ' + si(p.rho, 'As/m³') + ', r<sub>1</sub> = ' + si(p.r1, 'm') + ', r<sub>2</sub> = ' + si(p.r2, 'm'),
        'Gesamtladung: Q = ϱ · ' + frac('4', '3') + ' π R³',
        resultLine(fQ, 'As'),
        'r<sub>1</sub> < R (innen), Gauß mit Kugel vom Radius r<sub>1</sub>: D · 4πr² = ϱ · ' + frac('4', '3') + 'πr³ ⇒ E = ' + frac('ϱ r', '3 ε<sub>0</sub>'),
        resultLine(fE1, 'V/m'),
        'r<sub>2</sub> > R (außen), Gauß: D · 4πr² = Q ⇒ E = ' + frac('Q', '4π ε<sub>0</sub> r²'),
        resultLine(fE2, 'V/m')
      ];
      return { text: text, fields: [fQ, fE1, fE2], steps: steps, figure: Fig.gaussKugel(p) };
    }
  };

  // ---------- Energie und Kraft: abgeklemmter Kondensator, Abstand ändern ----------
  // SKRIPT-CHECK (Energie, Kraft)
  CALC.energie_kraft = {
    title: 'Energie und Kraft (abgeklemmt, Abstand ändern)',
    params: function (rng) {
      var d1 = rng.pick([0.5, 1, 2]) * 1e-3;
      return {
        Q: rng.pick([5, 10, 20, 25, 40, 50, 100]) * 1e-9,
        A: rng.pick([50, 100, 200, 400]) * 1e-4,
        d1: d1,
        d2: d1 * rng.pick([2, 3, 4])
      };
    },
    build: function (p) {
      var C1 = Phys.plateCapacitance(p.A, p.d1);
      var C2 = Phys.plateCapacitance(p.A, p.d2);
      var W1 = Phys.energyQC(p.Q, C1);            // W = Q²/(2C), Q bleibt fest (abgeklemmt)
      var W2 = Phys.energyQC(p.Q, C2);
      var dW = W2 - W1;                           // aufzuwendende Arbeit
      var F = Phys.plateForce(p.Q, p.A);          // F = Q²/(2ε₀A), unabhängig von d
      var U2 = p.Q / C2;                          // neue Spannung U = Q/C

      var fF = field('F', 'F', F, ['N', 'mN', 'µN']);
      var fW = field('dW', 'ΔW', dW, ['nJ', 'µJ', 'mJ']);
      fW.mistakes.push(mistake(W2, 'formel', 'Nur W<sub>2</sub> berechnet? Gefragt ist ΔW = W<sub>2</sub> − W<sub>1</sub>.'));
      fW.mistakes.push(mistake(-dW, 'vorzeichen', 'Vorzeichen: Beim Auseinanderziehen muss Arbeit hineingesteckt werden, die Energie steigt.'));
      var fU = field('U2', 'U<sub>2</sub>', U2, ['V', 'kV']);
      fU.mistakes.push(mistake(p.Q / C1, 'formel', 'Das ist die Spannung vorher. Bei festem Q steigt U mit d.'));

      var text = 'Ein Luft-Plattenkondensator (A = ' + show(p.A, 'cm²') + ') wurde auf die Ladung Q = ' + show(p.Q, 'nAs') +
        ' aufgeladen und dann von der Quelle getrennt. Der Plattenabstand wird von d<sub>1</sub> = ' + show(p.d1, 'mm') +
        ' auf d<sub>2</sub> = ' + show(p.d2, 'mm') + ' vergrößert. Berechnen Sie die Kraft F zwischen den Platten, die dabei aufzuwendende Arbeit ΔW und die Spannung U<sub>2</sub> nach dem Auseinanderziehen.';

      var steps = [
        'Abgeklemmt ⇒ Q bleibt konstant, damit auch D = ' + frac('Q', 'A') + ' und E = ' + frac('Q', 'ε<sub>0</sub>A') + '.',
        'Plattenkraft: F = ' + frac('Q²', '2 ε<sub>0</sub> A') + ' = ½ Q E (unabhängig von d)',
        resultLine(fF, 'N'),
        'Kapazitäten: C<sub>1</sub> = ' + frac('ε<sub>0</sub>A', 'd<sub>1</sub>') + ' = ' + si(C1, 'F') + ', C<sub>2</sub> = ' + frac('ε<sub>0</sub>A', 'd<sub>2</sub>') + ' = ' + si(C2, 'F'),
        'Energien: W = ' + frac('Q²', '2C') + ' ⇒ W<sub>1</sub> = ' + si(W1, 'J') + ', W<sub>2</sub> = ' + si(W2, 'J'),
        resultLine(fW, 'J') + ' (Kontrolle: F · Δd = ' + si(F * (p.d2 - p.d1), 'J') + ')',
        'Neue Spannung: U<sub>2</sub> = ' + frac('Q', 'C<sub>2</sub>'),
        resultLine(fU, 'V')
      ];
      return { text: text, fields: [fF, fW, fU], steps: steps, figure: Fig.energieKraft(p) };
    }
  };

  // ---------- Superposition zweier Punktladungen (Vektor) ----------
  CALC.superposition = {
    title: 'Superposition zweier Ladungen',
    params: function (rng) {
      var a = rng.pick([1, 2, 3, 4]);
      return {
        Q1: rng.sign() * rng.pick([1, 2, 3, 4, 5]) * 1e-9, x1: -a * 1e-2, y1: 0,
        Q2: rng.sign() * rng.pick([1, 2, 3, 4, 5]) * 1e-9, x2: a * 1e-2, y2: 0,
        px: rng.randInt(-4, 4) * 1e-2,
        py: rng.randInt(1, 5) * 1e-2
      };
    },
    build: function (p) {
      var charges = [{ Q: p.Q1, x: p.x1, y: p.y1 }, { Q: p.Q2, x: p.x2, y: p.y2 }];
      var E1 = Phys.pointFieldVec(p.Q1, p.x1, p.y1, p.px, p.py);
      var E2 = Phys.pointFieldVec(p.Q2, p.x2, p.y2, p.px, p.py);
      var E = Phys.superposition(charges, p.px, p.py);       // Superposition: E = E1 + E2
      var mag = Math.sqrt(E.x * E.x + E.y * E.y);
      // Keine Komponente soll (fast) null sein, sonst neu würfeln
      if (Math.abs(E.x) < 0.03 * mag || Math.abs(E.y) < 0.03 * mag) return null;
      var alpha = Math.atan2(E.y, E.x);                      // Winkel zur x-Achse in rad

      var fEx = field('Ex', 'E<sub>x</sub>', E.x, ['V/m', 'kV/m', 'MV/m']);
      var fEy = field('Ey', 'E<sub>y</sub>', E.y, [fEx.unit]);
      fEx.mistakes.push(mistake(E1.x, 'formel', 'Nur das Feld von Q<sub>1</sub> berechnet? Beide Felder vektoriell addieren.'));
      fEx.mistakes.push(mistake(E2.x, 'formel', 'Nur das Feld von Q<sub>2</sub> berechnet? Beide Felder vektoriell addieren.'));
      fEy.mistakes.push(mistake(E1.y, 'formel', 'Nur das Feld von Q<sub>1</sub> berechnet? Beide Felder vektoriell addieren.'));
      fEy.mistakes.push(mistake(E2.y, 'formel', 'Nur das Feld von Q<sub>2</sub> berechnet? Beide Felder vektoriell addieren.'));
      var fA = field('alpha', 'α', alpha, ['°'], { isAngle: true, absTol: 0.5 });
      // atan(Ey/Ex) liefert nur −90°…90°: Quadrantenfehler, wenn Ex < 0
      if (E.x < 0) fA.mistakes.push(mistake(Math.atan(E.y / E.x), 'quadrant',
        'atan(E<sub>y</sub>/E<sub>x</sub>) liefert nur −90° … 90°. Bei E<sub>x</sub> < 0 muss man 180° addieren bzw. abziehen.'));

      var pos = function (x, y) { return '(' + fmt(x / 1e-2) + NB + 'cm | ' + fmt(y / 1e-2) + NB + 'cm)'; };
      var text = 'Im Vakuum sitzen die Punktladungen Q<sub>1</sub> = ' + showSigned(p.Q1, 'nAs') + ' bei ' + pos(p.x1, p.y1) +
        ' und Q<sub>2</sub> = ' + showSigned(p.Q2, 'nAs') + ' bei ' + pos(p.x2, p.y2) +
        '. Berechnen Sie im Punkt P' + pos(p.px, p.py) + ' die Komponenten E<sub>x</sub> und E<sub>y</sub> der Gesamtfeldstärke sowie den Winkel α zwischen E und der positiven x-Achse (in Grad, −180° < α ≤ 180°).';

      var r1 = Math.hypot(p.px - p.x1, p.py - p.y1);
      var r2 = Math.hypot(p.px - p.x2, p.py - p.y2);
      var steps = [
        'Feld jeder Ladung: <span class="vec">E</span><sub>i</sub> = ' + frac('Q<sub>i</sub>', '4π ε<sub>0</sub> r<sub>i</sub>²') + ' · ' + frac('P − Ort<sub>i</sub>', 'r<sub>i</sub>'),
        'Q<sub>1</sub>: r<sub>1</sub> = ' + si(r1, 'm') + ' ⇒ <span class="vec">E</span><sub>1</sub> = (' + si(E1.x, 'V/m') + ' | ' + si(E1.y, 'V/m') + ')',
        'Q<sub>2</sub>: r<sub>2</sub> = ' + si(r2, 'm') + ' ⇒ <span class="vec">E</span><sub>2</sub> = (' + si(E2.x, 'V/m') + ' | ' + si(E2.y, 'V/m') + ')',
        'Superposition: <span class="vec">E</span> = <span class="vec">E</span><sub>1</sub> + <span class="vec">E</span><sub>2</sub>',
        resultLine(fEx, 'V/m'),
        resultLine(fEy, 'V/m'),
        'Winkel: α = atan2(E<sub>y</sub>, E<sub>x</sub>) = <b>' + fmt(alpha * 180 / Math.PI) + '°</b> (Betrag |E| = ' + si(mag, 'V/m') + ')'
      ];
      return { text: text, fields: [fEx, fEy, fA], steps: steps, figure: Fig.superposition(p) };
    }
  };

  // ---------- Gauß: Linienladung bzw. geladenes Rohr ----------
  CALC.gauss_zylinder = {
    title: 'Gauß: Zylinder / Linienladung',
    params: function (rng) {
      return {
        variant: rng.pick(['linie', 'rohr']),
        lambda: rng.pick([1, 2, 3, 4, 5, 10]) * 1e-9,
        sigma: rng.pick([10, 20, 50, 100, 200]) * 1e-9,
        R: rng.pick([1, 2, 3]) * 1e-2,
        l: rng.pick([10, 20, 50]) * 1e-2,
        rhoFactor: rng.pick([1.5, 2, 3, 4, 5])
      };
    },
    build: function (p) {
      var variant = p.variant || 'linie';
      var fields, text, steps;
      if (variant === 'linie') {
        var rho = p.R * p.rhoFactor;
        var Qin = p.lambda * p.l;                       // eingeschlossene Ladung
        var E = Phys.lineField(p.lambda, rho);          // E = λ/(2περ)
        var fQ = field('Q', 'Q<sub>ein</sub>', Qin, ['pAs', 'nAs']);
        var fE = field('E', 'E(ρ)', E, ['V/m', 'kV/m']);
        fE.mistakes.push(mistake(Phys.pointField(p.lambda, rho), 'faktor', 'Kugelfläche 4πρ² statt Zylindermantel 2πρl benutzt?'));
        fE.mistakes.push(mistake(Qin / (2 * Math.PI * Phys.EPS0 * rho), 'formel', 'Q statt λ = ' + frac('Q', 'l') + ' eingesetzt? E = ' + frac('λ', '2πε<sub>0</sub>ρ') + '.'));
        text = 'Eine sehr lange, dünne Linienladung trägt die Ladung λ = ' + show(p.lambda, 'nAs/m') +
          ' (Vakuum). Als Hüllfläche wird ein koaxialer Zylinder mit Radius ρ = ' + show(rho, 'mm') + ' und Länge l = ' + show(p.l, 'cm') +
          ' gewählt. Berechnen Sie die eingeschlossene Ladung Q<sub>ein</sub> und den Betrag der Feldstärke auf dem Zylindermantel.';
        steps = [
          'Eingeschlossene Ladung: Q<sub>ein</sub> = λ · l',
          resultLine(fQ, 'As'),
          'Gauß: D · 2πρl = λ l (Deckel: D ⟂ dA, Beitrag null) ⇒ E = ' + frac('λ', '2π ε<sub>0</sub> ρ') + '',
          'ρ = ' + si(rho, 'm'),
          resultLine(fE, 'V/m')
        ];
        fields = [fQ, fE];
      } else {
        var rho2 = p.R * p.rhoFactor;
        var lam = p.sigma * 2 * Math.PI * p.R;          // λ = σ · 2πR
        var E2 = Phys.lineField(lam, rho2);
        var fL = field('lambda', 'λ', lam, ['pAs/m', 'nAs/m', 'µAs/m']);
        fL.mistakes.push(mistake(p.sigma * Math.PI * p.R * p.R, 'formel', 'Kreisfläche πR² statt Umfang 2πR benutzt? λ = σ · 2πR.'));
        var fE2 = field('E', 'E(ρ)', E2, ['V/m', 'kV/m', 'MV/m']);
        text = 'Ein sehr langes, dünnwandiges Metallrohr (Radius R = ' + show(p.R, 'cm') + ') trägt auf seiner Oberfläche die Flächenladung σ = ' +
          show(p.sigma, 'nAs/m²') + ' (Vakuum). Berechnen Sie die Ladung pro Länge λ und den Betrag der Feldstärke im Abstand ρ = ' + show(rho2, 'cm') + ' von der Rohrachse.';
        steps = [
          'Ladung pro Länge: λ = σ · 2πR',
          resultLine(fL, 'As/m'),
          'Gauß mit koaxialem Zylinder (ρ > R): D · 2πρl = λ l ⇒ E = ' + frac('λ', '2π ε<sub>0</sub> ρ') + ' (innen wäre E = 0)',
          resultLine(fE2, 'V/m')
        ];
        fields = [fL, fE2];
      }
      return { text: text, fields: fields, steps: steps, figure: Fig.gaussZylinder(p, p.R * p.rhoFactor) };
    }
  };

  // ---------- Potential und Arbeit ----------
  CALC.potential_arbeit = {
    title: 'Potential und Arbeit',
    params: function (rng) {
      var r1 = rng.pick([2, 4, 5, 10, 20]);
      var r2;
      do { r2 = rng.pick([2, 4, 5, 10, 20, 40]); } while (r2 === r1);
      return {
        Q: rng.sign() * rng.pick([1, 2, 5, 10, 20]) * 1e-9,
        q: rng.sign() * rng.pick([1, 2, 3, 5]) * 1e-9,
        r1: r1 * 1e-2,
        r2: r2 * 1e-2
      };
    },
    build: function (p) {
      var phi1 = Phys.pointPotential(p.Q, p.r1);       // φ = Q/(4πεr)
      var phi2 = Phys.pointPotential(p.Q, p.r2);
      var U12 = phi1 - phi2;
      var W = Phys.work(p.q, U12);                     // W = q·U₁₂

      var f1 = field('phi1', 'φ<sub>1</sub>', phi1, ['V', 'kV']);
      f1.mistakes.push(mistake(Phys.pointField(p.Q, p.r1), 'formel', 'r² statt r? Das ist die Formel der Feldstärke, beim Potential steht r.'));
      var f2 = field('phi2', 'φ<sub>2</sub>', phi2, [f1.unit]);
      f2.mistakes.push(mistake(Phys.pointField(p.Q, p.r2), 'formel', 'r² statt r? Das ist die Formel der Feldstärke, beim Potential steht r.'));
      var fW = field('W', 'W<sub>12</sub>', W, ['nJ', 'µJ', 'mJ']);
      fW.mistakes.push(mistake(p.q * phi1, 'formel', 'Nur q·φ<sub>1</sub>? Die Arbeit hängt von der Spannung U<sub>12</sub> = φ<sub>1</sub> − φ<sub>2</sub> ab.'));

      var text = 'Eine Punktladung Q = ' + showSigned(p.Q, 'nAs') + ' sitzt im Vakuum fest. Eine Probeladung q = ' + showSigned(p.q, 'nAs') +
        ' wird vom Punkt 1 im Abstand r<sub>1</sub> = ' + show(p.r1, 'cm') + ' zum Punkt 2 im Abstand r<sub>2</sub> = ' + show(p.r2, 'cm') +
        ' von Q gebracht. Berechnen Sie die Potentiale φ<sub>1</sub>, φ<sub>2</sub> (Bezug φ(∞) = 0) und die Arbeit W<sub>12</sub>, die das Feld dabei an q verrichtet (mit Vorzeichen).';
      var steps = [
        'Potential einer Punktladung: φ = ' + frac('Q', '4π ε<sub>0</sub> r'),
        resultLine(f1, 'V'),
        resultLine(f2, 'V'),
        'Spannung: U<sub>12</sub> = φ<sub>1</sub> − φ<sub>2</sub> = ' + si(U12, 'V'),
        'Arbeit des Feldes: W<sub>12</sub> = q · U<sub>12</sub>',
        resultLine(fW, 'J') + (W > 0 ? ' (Feld gibt Energie ab)' : ' (Arbeit muss von außen aufgebracht werden)')
      ];
      return { text: text, fields: [f1, f2, fW], steps: steps, figure: Fig.potentialArbeit(p) };
    }
  };

  // ---------- Spannung im Feld einer Linienladung ----------
  CALC.linien_spannung = {
    title: 'Spannung bei Linienladung',
    params: function (rng) {
      var r1 = rng.pick([1, 2, 5]);
      return {
        lambda: rng.pick([1, 2, 3, 5, 10, 20]) * 1e-9,
        rho1: r1 * 1e-2,
        rho2: r1 * rng.pick([2, 3, 4, 5, 10]) * 1e-2,
        epsR: rng.next() < 0.7 ? 1 : rng.pick([2, 3, 4])
      };
    },
    build: function (p) {
      var epsR = p.epsR || 1;
      var U = Phys.lineVoltage(p.lambda, p.rho1, p.rho2, epsR);   // U = λ/(2πε) ln(ρ2/ρ1)
      var E1 = Phys.lineField(p.lambda, p.rho1, epsR);

      var fU = field('U', 'U<sub>12</sub>', U, ['V', 'kV']);
      fU.mistakes.push(mistake(U / Math.LN10, 'formel', 'log₁₀ statt ln benutzt? Integration von ' + frac('1', 'ρ') + ' ergibt den natürlichen Logarithmus.'));
      if (epsR !== 1) fU.mistakes.push(mistake(U * epsR, 'formel', 'ε<sub>r</sub> vergessen?'));
      var fE = field('E', 'E(ρ<sub>1</sub>)', E1, ['V/m', 'kV/m']);
      if (epsR !== 1) fE.mistakes.push(mistake(E1 * epsR, 'formel', 'ε<sub>r</sub> vergessen?'));

      var text = 'Eine sehr lange Linienladung λ = ' + show(p.lambda, 'nAs/m') + ' befindet sich ' + mediumText(epsR) +
        '. Berechnen Sie die Feldstärke im Abstand ρ<sub>1</sub> = ' + show(p.rho1, 'mm') + ' und die Spannung U<sub>12</sub> zwischen ρ<sub>1</sub> und ρ<sub>2</sub> = ' + show(p.rho2, 'cm') + '.';
      var steps = [
        'Gauß, Linienladung: E = ' + frac('λ', '2π ε<sub>0</sub> ε<sub>r</sub> ρ'),
        resultLine(fE, 'V/m'),
        'Spannung: U<sub>12</sub> = ' + integral('ρ<sub>1</sub>', 'ρ<sub>2</sub>') + ' E dρ = ' + frac('λ', '2π ε<sub>0</sub> ε<sub>r</sub>') + ' · ln ' + frac('ρ<sub>2</sub>', 'ρ<sub>1</sub>'),
        'ln ' + frac('ρ<sub>2</sub>', 'ρ<sub>1</sub>') + ' = ln(' + fmt(p.rho2 / p.rho1) + ') = ' + fmt(Math.log(p.rho2 / p.rho1)),
        resultLine(fU, 'V')
      ];
      return { text: text, fields: [fE, fU], steps: steps, figure: Fig.linienSpannung(p) };
    }
  };

  // ---------- Geschichteter Kondensator, Feld DURCH die Grenzfläche (Reihe) ----------
  // SKRIPT-CHECK (Grenzfläche: D stetig)
  CALC.schicht_reihe = {
    title: 'Schichtung in Reihe',
    params: function (rng) {
      return {
        A: rng.pick([50, 100, 200]) * 1e-4,
        d1: rng.pick([0.5, 1, 2]) * 1e-3,
        d2: rng.pick([0.5, 1, 2, 3]) * 1e-3,
        epsR: rng.pick([2, 3, 4, 5, 6]),
        U: rng.pick([50, 100, 200, 500])
      };
    },
    build: function (p) {
      var C1 = Phys.plateCapacitance(p.A, p.d1, 1);       // Luftschicht
      var C2 = Phys.plateCapacitance(p.A, p.d2, p.epsR);  // Dielektrikum
      var C = Phys.seriesC(C1, C2);                       // Reihe
      var Q = C * p.U;
      var D = Q / p.A;                                    // D stetig
      var EL = D / Phys.EPS0;
      var ED = D / (Phys.EPS0 * p.epsR);

      var fC = field('C', 'C', C, ['pF', 'nF']);
      fC.mistakes.push(mistake(Phys.parallelC(C1, C2), 'formel', 'Parallel statt Reihe gerechnet? Das Feld geht durch beide Schichten nacheinander: Reihe.'));
      var homog = p.U / (p.d1 + p.d2);
      var fEL = field('EL', 'E<sub>Luft</sub>', EL, ['V/m', 'kV/m', 'MV/m']);
      fEL.mistakes.push(mistake(homog, 'formel', frac('U', 'd') + ' gilt hier nicht: Das Feld ist in den Schichten verschieden groß, stetig ist D.'));
      var fED = field('ED', 'E<sub>Diel</sub>', ED, [fEL.unit]);
      fED.mistakes.push(mistake(homog, 'formel', frac('U', 'd') + ' gilt hier nicht: Das Feld ist in den Schichten verschieden groß, stetig ist D.'));

      var text = 'Ein Plattenkondensator (A = ' + show(p.A, 'cm²') + ') liegt an U = ' + show(p.U, 'V') +
        '. Zwischen den Platten liegen parallel zu den Platten zwei Schichten: eine Luftschicht der Dicke d<sub>1</sub> = ' + show(p.d1, 'mm') +
        ' und ein Dielektrikum (ε<sub>r</sub> = ' + p.epsR + ') der Dicke d<sub>2</sub> = ' + show(p.d2, 'mm') +
        '. Berechnen Sie die Kapazität C und die Feldstärken in der Luft und im Dielektrikum.';
      var steps = [
        'Feld geht DURCH die Grenzfläche ⇒ zwei Kondensatoren in Reihe, D ist stetig.',
        'C<sub>1</sub> = ' + frac('ε<sub>0</sub>A', 'd<sub>1</sub>') + ' = ' + si(C1, 'F') + ', C<sub>2</sub> = ' + frac('ε<sub>0</sub>ε<sub>r</sub>A', 'd<sub>2</sub>') + ' = ' + si(C2, 'F'),
        'Reihe: C = ' + frac('C<sub>1</sub>C<sub>2</sub>', 'C<sub>1</sub> + C<sub>2</sub>'),
        resultLine(fC, 'F'),
        'Q = C U = ' + si(Q, 'As'),
        'D = ' + frac('Q', 'A') + ' = ' + si(D, 'As/m²') + ' (in beiden Schichten gleich)',
        'E<sub>Luft</sub> = ' + frac('D', 'ε<sub>0</sub>') + ': ' + resultLine(fEL, 'V/m'),
        'E<sub>Diel</sub> = ' + frac('D', 'ε<sub>0</sub>ε<sub>r</sub>') + ': ' + resultLine(fED, 'V/m'),
        'Kontrolle: E<sub>Luft</sub>d<sub>1</sub> + E<sub>Diel</sub>d<sub>2</sub> = ' + si(EL * p.d1 + ED * p.d2, 'V')
      ];
      return { text: text, fields: [fC, fEL, fED], steps: steps, figure: Fig.schichtReihe(p) };
    }
  };

  // ---------- Geschichteter Kondensator, Feld ENTLANG der Grenzfläche (parallel) ----------
  // SKRIPT-CHECK (Grenzfläche: E stetig)
  CALC.schicht_parallel = {
    title: 'Schichtung parallel',
    params: function (rng) {
      return {
        A: rng.pick([40, 50, 100, 200]) * 1e-4,
        frac: rng.pick([0.25, 0.5, 0.75]),
        d: rng.pick([0.5, 1, 2, 3]) * 1e-3,
        epsR: rng.pick([2, 3, 4, 5, 6]),
        U: rng.pick([50, 100, 200, 500])
      };
    },
    build: function (p) {
      var AD = p.A * p.frac;                              // Fläche mit Dielektrikum
      var AL = p.A - AD;                                  // Fläche mit Luft
      var CD = Phys.plateCapacitance(AD, p.d, p.epsR);
      var CL = Phys.plateCapacitance(AL, p.d, 1);
      var C = Phys.parallelC(CD, CL);                     // parallel
      var Q = C * p.U;
      var E = p.U / p.d;                                  // E stetig, überall gleich
      var DD = Phys.EPS0 * p.epsR * E;                    // D im Dielektrikum

      var fC = field('C', 'C', C, ['pF', 'nF']);
      fC.mistakes.push(mistake(Phys.seriesC(CD, CL), 'formel', 'Reihe statt parallel? Das Feld läuft entlang der Grenzfläche, beide Teile liegen an derselben Spannung.'));
      var fQ = field('Q', 'Q', Q, ['pAs', 'nAs', 'µAs']);
      var fD = field('D', 'D<sub>Diel</sub>', DD, ['nAs/m²', 'µAs/m²']);
      fD.mistakes.push(mistake(Phys.EPS0 * E, 'formel', 'ε<sub>r</sub> vergessen? Im Dielektrikum ist D = ε<sub>0</sub>ε<sub>r</sub>E.'));

      var text = 'Ein Plattenkondensator (Plattenfläche A = ' + show(p.A, 'cm²') + ', Abstand d = ' + show(p.d, 'mm') + ') liegt an U = ' + show(p.U, 'V') +
        '. ' + fmt(p.frac * 100) + ' % der Plattenfläche sind über die ganze Dicke mit einem Dielektrikum (ε<sub>r</sub> = ' + p.epsR + ') gefüllt, der Rest ist Luft. ' +
        'Berechnen Sie die Kapazität C, die Ladung Q und die Verschiebungsdichte D im Dielektrikum.';
      var steps = [
        'Feld läuft ENTLANG der Grenzfläche ⇒ zwei Kondensatoren parallel, E ist stetig: E = ' + frac('U', 'd') + ' = ' + si(E, 'V/m'),
        'A<sub>Diel</sub> = ' + si(AD, 'm²') + ', A<sub>Luft</sub> = ' + si(AL, 'm²'),
        'C<sub>Diel</sub> = ' + frac('ε<sub>0</sub>ε<sub>r</sub>A<sub>Diel</sub>', 'd') + ' = ' + si(CD, 'F') + ', C<sub>Luft</sub> = ' + frac('ε<sub>0</sub>A<sub>Luft</sub>', 'd') + ' = ' + si(CL, 'F'),
        'Parallel: C = C<sub>Diel</sub> + C<sub>Luft</sub>',
        resultLine(fC, 'F'),
        'Q = C U: ' + resultLine(fQ, 'As'),
        'D<sub>Diel</sub> = ε<sub>0</sub>ε<sub>r</sub>E: ' + resultLine(fD, 'As/m²')
      ];
      return { text: text, fields: [fC, fQ, fD], steps: steps, figure: Fig.schichtParallel(p) };
    }
  };

  // ---------- Kugelkondensator ----------
  CALC.kugelkondensator = {
    title: 'Kugelkondensator',
    params: function (rng) {
      var ri = rng.pick([1, 2, 3, 4, 5]);
      return {
        ri: ri * 1e-2,
        ra: (ri + rng.pick([1, 2, 3, 5])) * 1e-2,
        epsR: rng.next() < 0.6 ? 1 : rng.pick([2, 3, 4]),
        U: rng.pick([100, 200, 500, 1000, 2000])
      };
    },
    build: function (p) {
      var epsR = p.epsR || 1;
      var C = Phys.sphereCapacitance(p.ri, p.ra, epsR);   // C = 4πε r_i r_a/(r_a − r_i)
      var Q = C * p.U;
      var Emax = Phys.pointField(Q, p.ri, epsR);          // größte Feldstärke am Innenradius

      var fC = field('C', 'C', C, ['pF', 'nF']);
      fC.mistakes.push(mistake(4 * Math.PI * Phys.eps(epsR) * p.ri, 'formel', 'Nur die Kapazität einer Einzelkugel 4πεr<sub>i</sub>? Beim Kugelkondensator gilt C = 4πε · ' + frac('r<sub>i</sub>r<sub>a</sub>', 'r<sub>a</sub> − r<sub>i</sub>') + '.'));
      var fE = field('Emax', 'E<sub>max</sub>', Emax, ['V/m', 'kV/m', 'MV/m']);
      fE.mistakes.push(mistake(Phys.pointField(Q, p.ra, epsR), 'formel', 'Feldstärke am Außenradius berechnet? Am größten ist E innen (bei r<sub>i</sub>).'));
      fE.mistakes.push(mistake(p.U / (p.ra - p.ri), 'formel', frac('U', 'd') + ' gilt nur im homogenen Feld. Im Kugelkondensator ist E ∝ ' + frac('1', 'r²') + '.'));

      var text = 'Ein Kugelkondensator besteht aus einer Innenkugel (r<sub>i</sub> = ' + show(p.ri, 'cm') + ') und einer konzentrischen Außenkugel (r<sub>a</sub> = ' +
        show(p.ra, 'cm') + '), der Zwischenraum ist ' + (epsR === 1 ? 'Luft (ε<sub>r</sub> = 1)' : 'mit einem Dielektrikum ε<sub>r</sub> = ' + epsR + ' gefüllt') +
        '. Er liegt an der Spannung U = ' + show(p.U, p.U >= 1000 ? 'kV' : 'V') + '. Berechnen Sie die Kapazität C und die größte Feldstärke E<sub>max</sub>.';
      var steps = [
        'Kugelkondensator: C = 4π ε<sub>0</sub> ε<sub>r</sub> · ' + frac('r<sub>i</sub> r<sub>a</sub>', 'r<sub>a</sub> − r<sub>i</sub>'),
        resultLine(fC, 'F'),
        'Q = C U = ' + si(Q, 'As'),
        'Gauß: E(r) = ' + frac('Q', '4π ε<sub>0</sub> ε<sub>r</sub> r²') + ', am größten bei r = r<sub>i</sub>',
        resultLine(fE, 'V/m')
      ];
      return { text: text, fields: [fC, fE], steps: steps, figure: Fig.kugelkondensator(p, 'U = ' + Fig.val(p.U, p.U >= 1000 ? 'kV' : 'V', p.U >= 1000 ? 1e3 : 1)) };
    }
  };

  // ---------- Zylinderkondensator (Koaxialkabel) ----------
  CALC.zylinderkondensator = {
    title: 'Zylinderkondensator',
    params: function (rng) {
      var ri = rng.pick([0.5, 1, 2, 3]);
      return {
        l: rng.pick([10, 20, 50, 100]) * 1e-2,
        ri: ri * 1e-3,
        ra: ri * rng.pick([2, 3, 4, 5, 10]) * 1e-3,
        epsR: rng.pick([1, 2, 3, 4]),
        U: rng.pick([50, 100, 200, 500, 1000])
      };
    },
    build: function (p) {
      var epsR = p.epsR || 1;
      var C = Phys.cylinderCapacitance(p.l, p.ri, p.ra, epsR);   // C = 2πεl/ln(ra/ri)
      var lambda = C * p.U / p.l;
      var Emax = Phys.lineField(lambda, p.ri, epsR);             // am Innenleiter

      var fC = field('C', 'C', C, ['pF', 'nF']);
      fC.mistakes.push(mistake(C * Math.LN10, 'formel', 'log₁₀ statt ln benutzt?'));
      var fE = field('Emax', 'E<sub>max</sub>', Emax, ['V/m', 'kV/m', 'MV/m']);
      fE.mistakes.push(mistake(Phys.lineField(lambda, p.ra, epsR), 'formel', 'Feldstärke am Außenleiter berechnet? Am größten ist E am Innenleiter.'));
      fE.mistakes.push(mistake(p.U / (p.ra - p.ri), 'formel', frac('U', 'd') + ' gilt nur im homogenen Feld. Im Zylinderkondensator ist E ∝ ' + frac('1', 'ρ') + '.'));

      var text = 'Ein Koaxialkabel der Länge l = ' + show(p.l, 'cm') + ' hat einen Innenleiter mit Radius r<sub>i</sub> = ' + show(p.ri, 'mm') +
        ' und einen Außenleiter mit Innenradius r<sub>a</sub> = ' + show(p.ra, 'mm') + '. Isolation: ' + (epsR === 1 ? 'Luft' : 'ε<sub>r</sub> = ' + epsR) +
        '. Zwischen den Leitern liegt U = ' + show(p.U, 'V') + '. Berechnen Sie die Kapazität C und die größte Feldstärke E<sub>max</sub>.';
      var steps = [
        'Zylinderkondensator: C = ' + frac('2π ε<sub>0</sub> ε<sub>r</sub> l', 'ln(r<sub>a</sub>/r<sub>i</sub>)') + ', ln(' + fmt(p.ra / p.ri) + ') = ' + fmt(Math.log(p.ra / p.ri)),
        resultLine(fC, 'F'),
        'Ladung pro Länge: λ = ' + frac('C U', 'l') + ' = ' + si(lambda, 'As/m'),
        'Gauß: E(ρ) = ' + frac('λ', '2π ε<sub>0</sub> ε<sub>r</sub> ρ') + ', am größten bei ρ = r<sub>i</sub>',
        resultLine(fE, 'V/m') + ' (gleichwertig: E<sub>max</sub> = ' + frac('U', 'r<sub>i</sub> ln(r<sub>a</sub>/r<sub>i</sub>)') + ')'
      ];
      return { text: text, fields: [fC, fE], steps: steps, figure: Fig.zylinderkondensator(p) };
    }
  };

  // ---------- Dielektrikum einschieben: abgeklemmt oder an der Quelle ----------
  // SKRIPT-CHECK (Energie)
  CALC.dielektrikum = {
    title: 'Dielektrikum einschieben (abgeklemmt / Quelle)',
    params: function (rng) {
      return {
        mode: rng.pick(['abgeklemmt', 'quelle']),
        A: rng.pick([50, 100, 200]) * 1e-4,
        d: rng.pick([1, 2, 3, 5]) * 1e-3,
        U0: rng.pick([100, 200, 500, 1000]),
        epsR: rng.pick([2, 3, 4, 5, 6])
      };
    },
    build: function (p) {
      var mode = p.mode || 'abgeklemmt';
      var C0 = Phys.plateCapacitance(p.A, p.d, 1);
      var C1 = Phys.plateCapacitance(p.A, p.d, p.epsR);
      var Q0 = C0 * p.U0;
      var fields, steps, ask;
      var intro = 'Ein Luft-Plattenkondensator (A = ' + show(p.A, 'cm²') + ', d = ' + show(p.d, 'mm') + ') wird an der Spannung U<sub>0</sub> = ' + show(p.U0, 'V') + ' aufgeladen. ';

      if (mode === 'abgeklemmt') {
        // Q bleibt fest
        var U1 = Q0 / C1;
        var E1 = U1 / p.d;
        var W1 = Phys.energyQC(Q0, C1);
        var fU = field('U1', 'U<sub>neu</sub>', U1, ['V', 'kV']);
        fU.mistakes.push(mistake(p.U0 * p.epsR, 'formel', 'Richtung verwechselt: Mit Dielektrikum steigt C, bei festem Q sinkt U = ' + frac('Q', 'C') + '.'));
        fU.mistakes.push(mistake(p.U0, 'formel', 'Abgeklemmt heißt: Q bleibt fest, nicht U.'));
        var fE = field('E1', 'E<sub>neu</sub>', E1, ['V/m', 'kV/m', 'MV/m']);
        fE.mistakes.push(mistake(p.U0 / p.d, 'formel', 'Abgeklemmt: D = ' + frac('Q', 'A') + ' bleibt fest, E = ' + frac('D', 'ε<sub>0</sub>ε<sub>r</sub>') + ' sinkt.'));
        var fW = field('W1', 'W<sub>neu</sub>', W1, ['nJ', 'µJ', 'mJ']);
        fW.mistakes.push(mistake(Phys.energyQC(Q0, C0) * p.epsR, 'formel', 'Bei festem Q gilt W = ' + frac('Q²', '2C') + ': größeres C, kleinere Energie.'));
        ask = 'Danach wird er von der Quelle getrennt und anschließend vollständig mit einem Dielektrikum (ε<sub>r</sub> = ' + p.epsR +
          ') gefüllt. Berechnen Sie die neue Spannung U<sub>neu</sub>, die neue Feldstärke E<sub>neu</sub> und die neue Energie W<sub>neu</sub>.';
        steps = [
          'Vorher: C<sub>0</sub> = ' + frac('ε<sub>0</sub>A', 'd') + ' = ' + si(C0, 'F') + ', Q = C<sub>0</sub>U<sub>0</sub> = ' + si(Q0, 'As'),
          'Abgeklemmt ⇒ Q bleibt fest (und D = ' + frac('Q', 'A') + '). Nachher: C = ε<sub>r</sub>C<sub>0</sub> = ' + si(C1, 'F'),
          'U<sub>neu</sub> = ' + frac('Q', 'C') + ' = ' + frac('U<sub>0</sub>', 'ε<sub>r</sub>') + ': ' + resultLine(fU, 'V'),
          'E<sub>neu</sub> = ' + frac('U<sub>neu</sub>', 'd') + ': ' + resultLine(fE, 'V/m'),
          'W<sub>neu</sub> = ' + frac('Q²', '2C') + ' = ' + frac('W<sub>0</sub>', 'ε<sub>r</sub>') + ': ' + resultLine(fW, 'J')
        ];
        fields = [fU, fE, fW];
      } else {
        // U bleibt fest
        var Q1 = C1 * p.U0;
        var E = p.U0 / p.d;
        var Wq = Phys.energyCU(C1, p.U0);
        var fQ = field('Q1', 'Q<sub>neu</sub>', Q1, ['pAs', 'nAs', 'µAs']);
        fQ.mistakes.push(mistake(Q0 / p.epsR, 'formel', 'Richtung verwechselt: Bei fester Spannung steigt Q = CU mit C.'));
        fQ.mistakes.push(mistake(Q0, 'formel', 'An der Quelle bleibt U fest, nicht Q.'));
        var fE2 = field('E1', 'E<sub>neu</sub>', E, ['V/m', 'kV/m', 'MV/m']);
        fE2.mistakes.push(mistake(E / p.epsR, 'formel', 'An der Quelle ist E = ' + frac('U', 'd') + ' fest, das Dielektrikum ändert E nicht.'));
        var fW2 = field('W1', 'W<sub>neu</sub>', Wq, ['nJ', 'µJ', 'mJ']);
        fW2.mistakes.push(mistake(Phys.energyCU(C0, p.U0) / p.epsR, 'formel', 'Bei fester Spannung gilt W = ½CU²: größeres C, größere Energie.'));
        ask = 'Er bleibt an der Quelle angeschlossen und wird vollständig mit einem Dielektrikum (ε<sub>r</sub> = ' + p.epsR +
          ') gefüllt. Berechnen Sie die neue Ladung Q<sub>neu</sub>, die neue Feldstärke E<sub>neu</sub> und die neue Energie W<sub>neu</sub>.';
        steps = [
          'Vorher: C<sub>0</sub> = ' + frac('ε<sub>0</sub>A', 'd') + ' = ' + si(C0, 'F'),
          'An der Quelle ⇒ U bleibt fest (und damit E = ' + frac('U', 'd') + '). Nachher: C = ε<sub>r</sub>C<sub>0</sub> = ' + si(C1, 'F'),
          'Q<sub>neu</sub> = C U<sub>0</sub>: ' + resultLine(fQ, 'As'),
          'E<sub>neu</sub> = ' + frac('U<sub>0</sub>', 'd') + ': ' + resultLine(fE2, 'V/m'),
          'W<sub>neu</sub> = ½ C U<sub>0</sub>² = ε<sub>r</sub>W<sub>0</sub>: ' + resultLine(fW2, 'J')
        ];
        fields = [fQ, fE2, fW2];
      }
      return { text: intro + ask, fields: fields, steps: steps, figure: Fig.dielektrikum(p) };
    }
  };

  // ---------- Ladungsanordnung auf Quadrat/Dreieck (Werte nur in der Abbildung) ----------
  // Stil der Altklausuren: Feld + Potential im Mittelpunkt oder Kraft auf eine Ladung.
  CALC.anordnung = {
    title: 'Ladungsanordnung (Abbildung)',
    params: function (rng) {
      var shape = rng.pick(['quadrat', 'dreieck']);
      var n = shape === 'quadrat' ? 4 : 3;
      var Q = [];
      for (var i = 0; i < n; i++) Q.push(rng.sign() * rng.pick([1, 2, 3, 4, 5]) * 1e-9);
      var question = rng.pick(['feld', 'kraft']);
      // Beim Quadrat und der Feld-Frage bleibt manchmal eine Ecke leer
      if (shape === 'quadrat' && question === 'feld' && rng.next() < 0.4) Q[rng.randInt(0, 3)] = 0;
      return { shape: shape, a: rng.pick([2, 3, 4, 5, 6]) * 1e-2, Q: Q, question: question };
    },
    build: function (p) {
      var a = p.a;
      var corners;     // Ecken gegen den Uhrzeigersinn, Ursprung im Mittelpunkt M
      var center;
      var rCenter;     // Abstand Ecke–Mittelpunkt
      if (p.shape === 'quadrat') {
        corners = [{ x: -a / 2, y: -a / 2 }, { x: a / 2, y: -a / 2 }, { x: a / 2, y: a / 2 }, { x: -a / 2, y: a / 2 }];
        center = { x: 0, y: 0 };
        rCenter = a / Math.SQRT2;                       // halbe Diagonale
      } else {
        var hgt = a * Math.sqrt(3) / 2;
        corners = [{ x: -a / 2, y: -hgt / 3 }, { x: a / 2, y: -hgt / 3 }, { x: 0, y: 2 * hgt / 3 }];
        center = { x: 0, y: 0 };                        // Schwerpunkt
        rCenter = a / Math.sqrt(3);
      }
      for (var i = 0; i < corners.length; i++) {
        corners[i].Q = p.Q[i];
        corners[i].label = 'Q_' + (i + 1) + (p.Q[i] === 0 ? '' : ' = ' + Fig.qText(p.Q[i]));
      }
      var shapeText = p.shape === 'quadrat' ? 'den Ecken eines Quadrats' : 'den Ecken eines gleichseitigen Dreiecks';
      var units = ['V/m', 'kV/m', 'MV/m'];
      var fields, steps, text, figure;
      var cm = function (v) { return fmt(v / 1e-2) + NB + 'cm'; };

      if (p.question === 'feld') {
        // Superposition aller Felder im Mittelpunkt, Potentiale addieren sich als Skalare
        var E = { x: 0, y: 0 };
        var sumAbs = 0;
        var phi = 0;
        var phiAbs = 0;
        steps = [
          'Abstand jeder Ecke vom Mittelpunkt: r = ' + (p.shape === 'quadrat' ? frac('a', '√2') : frac('a', '√3')) + ' = ' + si(rCenter, 'm'),
          'Feld der Ladung i in M: <span class="vec">E</span><sub>i</sub> = ' + frac('Q<sub>i</sub>', '4π ε<sub>0</sub> r²') + ' · ' + frac('M − Ecke<sub>i</sub>', 'r') + ', Potential φ<sub>i</sub> = ' + frac('Q<sub>i</sub>', '4π ε<sub>0</sub> r')
        ];
        for (var k = 0; k < corners.length; k++) {
          var c = corners[k];
          if (c.Q === 0) continue;
          var Ei = Phys.pointFieldVec(c.Q, c.x, c.y, center.x, center.y);
          var phii = Phys.pointPotential(c.Q, rCenter);
          E.x += Ei.x;
          E.y += Ei.y;
          sumAbs += Math.hypot(Ei.x, Ei.y);
          phi += phii;
          phiAbs += Math.abs(phii);
          steps.push('Q<sub>' + (k + 1) + '</sub> = ' + showSigned(c.Q, 'nAs') + ': <span class="vec">E</span><sub>' + (k + 1) + '</sub> = (' + si(Ei.x, 'V/m') + ' | ' + si(Ei.y, 'V/m') + '), φ<sub>' + (k + 1) + '</sub> = ' + si(phii, 'V'));
        }
        var mag = Math.hypot(E.x, E.y);
        // keine (fast) verschwindenden Ergebnisse
        if (mag === 0 || Math.abs(E.x) < 0.03 * mag || Math.abs(E.y) < 0.03 * mag || Math.abs(phi) < 0.03 * phiAbs) return null;

        var fEx = field('Ex', 'E<sub>x</sub>', E.x, units);
        var fEy = field('Ey', 'E<sub>y</sub>', E.y, [fEx.unit]);
        fEx.mistakes.push(mistake(sumAbs, 'formel', 'Beträge addiert? Feldstärken sind Vektoren: komponentenweise addieren.'));
        fEy.mistakes.push(mistake(sumAbs, 'formel', 'Beträge addiert? Feldstärken sind Vektoren: komponentenweise addieren.'));
        var fPhi = field('phi', 'φ<sub>M</sub>', phi, ['V', 'kV']);
        fPhi.mistakes.push(mistake(phi * rCenter / a, 'formel', 'Abstand Ecke–Mittelpunkt ist ' + (p.shape === 'quadrat' ? 'a/√2 (halbe Diagonale)' : 'a/√3') + ', nicht a.'));
        fPhi.mistakes.push(mistake(phiAbs, 'formel', 'Vorzeichen der Ladungen vergessen? Potentiale addieren sich mit Vorzeichen.'));
        steps.push('Superposition (Vektoren): ' + resultLine(fEx, 'V/m') + ', ' + resultLine(fEy, 'V/m'));
        steps.push('Potentiale addieren sich als Zahlen (mit Vorzeichen): ' + resultLine(fPhi, 'V'));
        fields = [fEx, fEy, fPhi];
        text = 'Punktladungen sitzen im Vakuum auf ' + shapeText + ' (Werte siehe Abbildung). Berechnen Sie im Mittelpunkt M die Komponenten E<sub>x</sub> und E<sub>y</sub> der elektrischen Feldstärke ' +
          'sowie das Potential φ<sub>M</sub> (Bezug φ(∞) = 0). Die Achsenrichtungen sind in der Abbildung angegeben.';
        figure = Fig.anordnung(corners, { x: center.x, y: center.y, label: 'M' }, a,
          { dimFrom: 0, dimTo: 1, origin: center });
      } else {
        // Kraft auf die Ladung in der letzten Ecke (oben rechts bzw. Spitze)
        var t = corners.length - 1;
        var target = corners[t];
        var F = { x: 0, y: 0 };
        var sumAbsF = 0;
        steps = ['Kraft von Ladung i auf Q<sub>' + (t + 1) + '</sub> (Coulomb, vektoriell): <span class="vec">F</span><sub>i</sub> = ' + frac('Q<sub>i</sub> Q<sub>' + (t + 1) + '</sub>', '4π ε<sub>0</sub> r<sub>i</sub>²') + ' · ' + frac('Ziel − Ecke<sub>i</sub>', 'r<sub>i</sub>')];
        for (var j = 0; j < t; j++) {
          var cj = corners[j];
          var rij = Math.hypot(target.x - cj.x, target.y - cj.y);
          // F = Q_ziel · E_i(Ziel)
          var Ej = Phys.pointFieldVec(cj.Q, cj.x, cj.y, target.x, target.y);
          var Fj = { x: target.Q * Ej.x, y: target.Q * Ej.y };
          F.x += Fj.x;
          F.y += Fj.y;
          sumAbsF += Math.hypot(Fj.x, Fj.y);
          steps.push('von Q<sub>' + (j + 1) + '</sub> = ' + showSigned(cj.Q, 'nAs') + ' (r = ' + si(rij, 'm') + '): <span class="vec">F</span> = (' + si(Fj.x, 'N') + ' | ' + si(Fj.y, 'N') + ')');
        }
        var magF = Math.hypot(F.x, F.y);
        if (magF === 0 || Math.abs(F.x) < 0.03 * magF || Math.abs(F.y) < 0.03 * magF) return null;

        var fFx = field('Fx', 'F<sub>x</sub>', F.x, ['N', 'mN', 'µN']);
        var fFy = field('Fy', 'F<sub>y</sub>', F.y, [fFx.unit]);
        fFx.mistakes.push(mistake(sumAbsF, 'formel', 'Beträge addiert? Kräfte sind Vektoren: komponentenweise addieren.'));
        fFy.mistakes.push(mistake(sumAbsF, 'formel', 'Beträge addiert? Kräfte sind Vektoren: komponentenweise addieren.'));
        steps.push('Superposition: ' + resultLine(fFx, 'N') + ', ' + resultLine(fFy, 'N') + ' (Betrag ' + si(magF, 'N') + ')');
        if (p.shape === 'quadrat') steps.splice(1, 0, 'Abstände: Seite a = ' + cm(a) + ', Diagonale a√2 = ' + si(a * Math.SQRT2, 'm'));
        fields = [fFx, fFy];
        text = 'Punktladungen sitzen im Vakuum auf ' + shapeText + ' (Werte siehe Abbildung). Berechnen Sie die Komponenten F<sub>x</sub> und F<sub>y</sub> der Gesamtkraft auf die Ladung Q<sub>' + (t + 1) +
          '</sub>. Die Achsenrichtungen sind in der Abbildung angegeben.';
        figure = Fig.anordnung(corners, null, a, { dimFrom: 0, dimTo: 1, origin: target });
      }
      return { text: text, fields: fields, steps: steps, figure: figure };
    }
  };

  // =====================================================================
  //  Rechenaufgaben nach dem Muster der Altklausuren / Übungsblätter
  // =====================================================================

  // ---------- Ladungsbilanz (Blatt 1) ----------
  var STOFFE = [
    { name: 'Kupfer', sym: 'Cu', M: 63.55e-3, Z: 29 },
    { name: 'Aluminium', sym: 'Al', M: 26.98e-3, Z: 13 },
    { name: 'Eisen', sym: 'Fe', M: 55.85e-3, Z: 26 },
    { name: 'Silber', sym: 'Ag', M: 107.87e-3, Z: 47 },
    { name: 'Gold', sym: 'Au', M: 196.97e-3, Z: 79 },
    { name: 'Zink', sym: 'Zn', M: 65.38e-3, Z: 30 }
  ];

  CALC.ladungsbilanz = {
    title: 'Ladungsbilanz: Elektronen in einer Stoffmenge',
    params: function (rng) {
      var inMg = rng.next() < 0.35;
      return {
        stoff: rng.pick(STOFFE),
        m: inMg ? rng.pick([100, 200, 250, 500]) * 1e-6 : rng.pick([1, 2, 5, 10, 20, 50]) * 1e-3,
        mUnit: inMg ? 'mg' : 'g'
      };
    },
    build: function (p) {
      var s = p.stoff;
      var r = Phys.electronCharge(p.m, s.M, s.Z);    // n = m/M, N = n·N_A, N_e = Z·N, Q = N_e·e
      var fn = field('n', 'n', r.n, ['mol', 'mmol']);
      var fNe = field('Ne', 'N<sub>e</sub>', r.Ne, [''], { bigOk: true });
      fNe.mistakes.push(mistake(r.N, 'formel', 'Ordnungszahl Z vergessen? Jedes Atom hat Z = ' + s.Z + ' Elektronen: N<sub>e</sub> = Z·N.'));
      var fQ = field('Q', '|Q|', r.Q, ['As', 'kAs', 'MAs']);
      fQ.mistakes.push(mistake(r.N * Phys.E_CHARGE, 'formel', 'Z vergessen? Q = Z·N·e, nicht N·e.'));
      fQ.mistakes.push(mistake(r.Ne, 'formel', 'Mit e multipliziert? Q = N<sub>e</sub>·e mit e = 1,602·10<sup>−19</sup> As.'));
      var text = 'Ein Stück ' + s.name + ' (' + s.sym + ', Ordnungszahl Z = ' + s.Z + ', molare Masse M = ' + fmt(s.M * 1e3) + NB + 'g/mol) hat die Masse m = ' +
        show(p.m, p.mUnit) + '. Berechnen Sie die Stoffmenge n, die Anzahl N<sub>e</sub> aller Elektronen im Stück und deren Gesamtladung |Q|. ' +
        '(N<sub>A</sub> = 6,022·10<sup>23</sup> 1/mol)';
      var steps = [
        'Stoffmenge: n = ' + frac('m', 'M') + ' = ' + frac(si(p.m * 1e3, 'g'), fmt(s.M * 1e3) + NB + 'g/mol') + ' = ' + resultLine(fn, 'mol').replace(/^n = /, ''),
        'Anzahl Atome: N = n·N<sub>A</sub> = ' + fmt(r.N),
        'Elektronen: N<sub>e</sub> = Z·N = ' + s.Z + ' · ' + fmt(r.N) + ' = <b>' + fmt(r.Ne) + '</b>',
        'Ladung: |Q| = N<sub>e</sub>·e = ' + resultLine(fQ, 'As').replace(/^\|Q\| = /, '')
      ];
      return { text: text, fields: [fn, fNe, fQ], steps: steps,
        figure: Fig.ladungsbilanz('m = ' + show(p.m, p.mUnit).replace(NB, ' '), s.name + ' (' + s.sym + ')') };
    }
  };

  // ---------- Coulomb gegen Gravitation ----------
  CALC.coulomb_gravitation = {
    title: 'Coulomb-Kraft gegen Gravitation',
    params: function (rng) {
      if (rng.next() < 0.35) {
        return { variant: 'ep', r: rng.pick([1, 2, 3, 5]) * 1e-10 };
      }
      return {
        variant: 'kugeln',
        m: rng.pick([1, 2, 5, 10, 20]) * 1e-3,
        Q1: rng.pick([1, 2, 3, 5, 10]) * 1e-9,
        Q2: rng.sign() * rng.pick([1, 2, 3, 5, 10]) * 1e-9,
        r: rng.pick([5, 10, 20, 50]) * 1e-2
      };
    },
    build: function (p) {
      var m1, m2, Q1, Q2, text, fig;
      if (p.variant === 'ep') {
        m1 = Phys.M_E; m2 = Phys.M_P; Q1 = -Phys.E_CHARGE; Q2 = Phys.E_CHARGE;
        text = 'Ein Elektron und ein Proton haben den Abstand r = ' + show(p.r, 'nm') + '. Berechnen Sie die Beträge der Coulomb-Kraft F<sub>C</sub> und der Gravitationskraft F<sub>G</sub> sowie das Verhältnis F<sub>C</sub>/F<sub>G</sub>. ' +
          '(m<sub>e</sub> = 9,109·10<sup>−31</sup> kg, m<sub>p</sub> = 1,673·10<sup>−27</sup> kg, G = 6,674·10<sup>−11</sup> Nm²/kg²)';
        fig = Fig.gravitation('e: m_e, −e', 'p: m_p, +e', -1, 1, 'r = ' + show(p.r, 'nm').replace(NB, ' '));
      } else {
        m1 = m2 = p.m; Q1 = p.Q1; Q2 = p.Q2;
        text = 'Zwei kleine Kugeln mit je der Masse m = ' + show(p.m, 'g') + ' tragen die Ladungen Q<sub>1</sub> = ' + showSigned(p.Q1, 'nAs') + ' und Q<sub>2</sub> = ' + showSigned(p.Q2, 'nAs') +
          ' und haben den Abstand r = ' + show(p.r, 'cm') + ' (Vakuum). Berechnen Sie die Beträge der Coulomb-Kraft F<sub>C</sub> und der Gravitationskraft F<sub>G</sub> sowie das Verhältnis F<sub>C</sub>/F<sub>G</sub>. ' +
          '(G = 6,674·10<sup>−11</sup> Nm²/kg²)';
        fig = Fig.gravitation('m, Q_1', 'm, Q_2', Q1, Q2, 'r = ' + show(p.r, 'cm').replace(NB, ' '));
      }
      var FC = Math.abs(Phys.coulombForce(Q1, Q2, p.r));     // Coulomb-Gesetz
      var FG = Phys.gravityForce(m1, m2, p.r);              // Gravitationsgesetz
      var ratio = FC / FG;
      var fC = field('FC', 'F<sub>C</sub>', FC, ['N', 'mN', 'µN', 'nN']);
      fC.mistakes.push(mistake(Math.abs(Phys.pointField(Q1, p.r)), 'eine_ladung', 'Nur eine Ladung eingesetzt? Für die Kraft braucht man Q₁·Q₂.'));
      var fG = field('FG', 'F<sub>G</sub>', FG, ['N', 'µN', 'nN', 'pN', 'fN']);
      fG.mistakes.push(mistake(Phys.G_GRAV * m1 * m2 / p.r, 'formel', 'Abstand nicht quadriert? F<sub>G</sub> = ' + frac('Gm<sub>1</sub>m<sub>2</sub>', 'r²') + '.'));
      var fR = field('ratio', 'F<sub>C</sub>/F<sub>G</sub>', ratio, [''], { bigOk: true });
      var steps = [
        'Coulomb: F<sub>C</sub> = ' + frac('|Q<sub>1</sub>Q<sub>2</sub>|', '4πε<sub>0</sub>r²') + ' = ' + resultLine(fC, 'N').replace(/^F<sub>C<\/sub> = /, ''),
        'Gravitation: F<sub>G</sub> = ' + frac('Gm<sub>1</sub>m<sub>2</sub>', 'r²') + ' = ' + resultLine(fG, 'N').replace(/^F<sub>G<\/sub> = /, ''),
        'Verhältnis: ' + frac('F<sub>C</sub>', 'F<sub>G</sub>') + ' = ' + frac('|Q<sub>1</sub>Q<sub>2</sub>|', '4πε<sub>0</sub>Gm<sub>1</sub>m<sub>2</sub>') + ' = <b>' + fmt(ratio) + '</b> (unabhängig vom Abstand, da beide ∝ ' + frac('1', 'r²') + ')'
      ];
      return { text: text, fields: [fC, fG, fR], steps: steps, figure: fig };
    }
  };

  // ---------- Pendel: zwei Ladungen im Abstand 2a ----------
  CALC.pendel = {
    title: 'Geladene Pendel im Abstand 2a',
    params: function (rng) {
      return {
        Q: rng.pick([10, 20, 30, 50, 100]) * 1e-9,
        a: rng.pick([2, 3, 4, 5, 6]) * 1e-2,
        alpha: rng.pick([5, 10, 15, 20, 30])
      };
    },
    build: function (p) {
      var r = 2 * p.a;                                       // Abstand der Kugeln: 2a
      var F = Phys.coulombForce(p.Q, p.Q, r);                // F = Q²/(4πε₀(2a)²)
      var tanA = Math.tan(p.alpha * Math.PI / 180);
      var m = F / (Phys.G_EARTH * tanA);                     // Gleichgewicht: tan α = F/(mg)
      var fF = field('F', 'F', F, ['N', 'mN', 'µN']);
      fF.mistakes.push(mistake(Phys.K * p.Q * p.Q / (2 * p.a * p.a), 'faktor', '(2a)² ≠ 2a²: Der Abstand 2a muss als Ganzes quadriert werden, (2a)² = 4a².'));
      fF.mistakes.push(mistake(Phys.K * p.Q * p.Q / (p.a * p.a), 'formel', 'Abstand der Kugeln ist 2a, nicht a.'));
      fF.mistakes.push(mistake(Phys.K * p.Q / (r * r), 'eine_ladung', 'Nur eine Ladung eingesetzt? Für die Kraft braucht man Q·Q = Q².'));
      var fm = field('m', 'm', m, ['g', 'mg']);
      fm.mistakes.push(mistake(F / (Phys.G_EARTH * Math.sin(p.alpha * Math.PI / 180)), 'formel', 'sin statt tan? Aus dem Kräftedreieck folgt tan α = ' + frac('F', 'm·g') + '.'));
      fm.mistakes.push(mistake(F * tanA / Phys.G_EARTH, 'formel', 'tan α steht im Nenner: m = ' + frac('F', 'g · tan α') + '.'));
      var text = 'Zwei gleiche kleine Kugeln hängen an isolierenden Fäden am selben Punkt. Beide tragen die Ladung Q = ' + show(p.Q, 'nAs') +
        '. Im Gleichgewicht haben sie den Abstand 2a mit a = ' + show(p.a, 'cm') + ', jeder Faden ist um α = ' + p.alpha + '° gegen die Senkrechte ausgelenkt (Luft, g = 9,81 m/s²). ' +
        'Berechnen Sie den Betrag der Kraft F zwischen den Kugeln und die Masse m einer Kugel.';
      var steps = [
        'Abstand der Ladungen: 2a = ' + show(r, 'cm'),
        'Coulomb: F = ' + frac('Q²', '4πε<sub>0</sub>(2a)²') + ' = ' + resultLine(fF, 'N').replace(/^F = /, ''),
        'Kräftegleichgewicht (Gewicht m·g, Fadenkraft, Coulomb-Kraft): tan α = ' + frac('F', 'm·g'),
        'm = ' + frac('F', 'g · tan α') + ' = ' + resultLine(fm, 'kg').replace(/^m = /, '')
      ];
      return { text: text, fields: [fF, fm], steps: steps,
        figure: Fig.pendel('Q', 'a', p.alpha) };
    }
  };

  // ---------- Teilweise gefüllter Kondensator (Füllstand h) ----------
  CALC.teilgefuellt = {
    title: 'Teilweise gefüllter Kondensator (Füllstand)',
    params: function (rng) {
      var H = rng.pick([10, 20]) * 1e-2;
      return {
        b: rng.pick([5, 10, 20]) * 1e-2,
        H: H,
        h: rng.pick(H > 0.15 ? [4, 5, 8, 10, 12, 15] : [2, 3, 4, 5, 6, 8]) * 1e-2,
        d: rng.pick([2, 5, 10]) * 1e-3,
        epsR: rng.pick([2, 3, 4, 5, 10]),
        U: rng.pick([100, 200, 500]),
        ask: rng.pick(['C', 'Q'])
      };
    },
    build: function (p) {
      // Parallelschaltung: gefüllter Teil (Fläche b·h, ε_r) und leerer Teil (Fläche b·(H−h), Luft)
      var C1 = Phys.plateCapacitance(p.b * p.h, p.d, p.epsR);
      var C2 = Phys.plateCapacitance(p.b * (p.H - p.h), p.d, 1);
      var C = Phys.parallelC(C1, C2);
      var Cser = Phys.seriesC(C1, C2);
      var Cfull = Phys.plateCapacitance(p.b * p.H, p.d, p.epsR);
      var C0 = Phys.plateCapacitance(p.b * p.H, p.d, 1);
      var Cwrong = Phys.plateCapacitance(p.b * p.h, p.d, p.epsR) + Phys.plateCapacitance(p.b * p.h, p.d, 1);
      var hints = [
        [Cser, 'formel', 'Reihe statt parallel? Die Grenzfläche (Flüssigkeitsoberfläche) verläuft entlang der Feldlinien, also Parallelschaltung: C = C<sub>1</sub> + C<sub>2</sub>.'],
        [Cfull, 'formel', 'Ganz gefüllt gerechnet? Nur der Teil bis zur Höhe h enthält die Flüssigkeit.'],
        [C0, 'formel', 'Flüssigkeit vergessen? Der untere Teil hat ε<sub>r</sub> = ' + p.epsR + '.'],
        [Cwrong, 'formel', 'Luftteil hat die Höhe H − h, nicht h.']
      ];
      var f;
      if (p.ask === 'C') {
        f = field('C', 'C', C, ['pF', 'nF']);
        hints.forEach(function (h) { f.mistakes.push(mistake(h[0], h[1], h[2])); });
      } else {
        f = field('Q', 'Q', C * p.U, ['pAs', 'nAs', 'µAs']);
        hints.forEach(function (h) { f.mistakes.push(mistake(h[0] * p.U, h[1], h[2])); });
      }
      var text = 'Ein Plattenkondensator steht senkrecht in einem Behälter (Plattenbreite b = ' + show(p.b, 'cm') + ', Plattenhöhe H = ' + show(p.H, 'cm') +
        ', Plattenabstand d = ' + show(p.d, 'mm') + '). Er ist bis zur Höhe h = ' + show(p.h, 'cm') + ' mit einer Flüssigkeit (ε<sub>r</sub> = ' + p.epsR + ') gefüllt, darüber ist Luft. ' +
        (p.ask === 'C' ? 'Berechnen Sie die Kapazität C.' : 'Am Kondensator liegt die Spannung U = ' + show(p.U, 'V') + '. Berechnen Sie die Ladung Q auf einer Platte.');
      var steps = [
        'Die Grenzfläche verläuft entlang der Feldlinien ⇒ zwei Kondensatoren parallel (gleiche Spannung, E stetig).',
        'gefüllt: C<sub>1</sub> = ' + frac('ε<sub>0</sub>ε<sub>r</sub>·b·h', 'd') + ' = ' + si(C1, 'F'),
        'Luft: C<sub>2</sub> = ' + frac('ε<sub>0</sub>·b·(H − h)', 'd') + ' = ' + si(C2, 'F'),
        p.ask === 'C' ? 'C = C<sub>1</sub> + C<sub>2</sub> = ' + resultLine(f, 'F').replace(/^C = /, '')
          : 'C = C<sub>1</sub> + C<sub>2</sub> = ' + si(C, 'F') + '; Q = CU = ' + resultLine(f, 'As').replace(/^Q = /, '')
      ];
      return { text: text, fields: [f], steps: steps,
        figure: Fig.teilgefuellt(p.h / p.H, { eps: 'ε_r = ' + p.epsR, H: 'H', h: 'h', d: 'd', note: 'Breite b in die Bildebene hinein' }) };
    }
  };

  // ---------- Leitende Kugelschale: Influenz und Feld ----------
  CALC.kugelschale = {
    title: 'Leitende Kugelschale: Influenz und Feld',
    params: function (rng) {
      var ri = rng.pick([3, 4, 5]) * 1e-2;
      var ra = ri + rng.pick([1, 2]) * 1e-2;
      var region = rng.pick(['innen', 'aussen']);
      return {
        q: rng.sign() * rng.pick([2, 4, 5, 10]) * 1e-9,
        Qs: rng.pick([-1, 0, 1]) * rng.pick([3, 6, 8, 12]) * 1e-9,
        ri: ri, ra: ra, region: region,
        r: region === 'innen' ? ri - rng.pick([1, 2]) * 1e-2 : ra + rng.pick([2, 5, 10]) * 1e-2
      };
    },
    build: function (p) {
      var Qinner = -p.q;                 // Influenz: Innenseite trägt −q (Gauß in der Wand: Q_ein = 0)
      var Qouter = p.Qs + p.q;           // Rest der Schalenladung sitzt außen
      if (Qouter === 0) return null;      // sonst wäre eine Antwort 0
      var Ein = p.region === 'innen';
      var Qenc = Ein ? p.q : p.q + p.Qs; // eingeschlossene Ladung bei Radius r
      var Er = Phys.pointField(Qenc, p.r);   // Gauß mit Kugel vom Radius r, radial (außen positiv)

      var fI = field('Qi', 'Q<sub>innen</sub>', Qinner, ['nAs']);
      var fA = field('Qa', 'Q<sub>außen</sub>', Qouter, ['nAs']);
      if (p.Qs !== 0) {
        fA.mistakes.push(mistake(p.Qs, 'formel', 'Die Ladung q im Innern influenziert −q auf der Innenseite; damit die Gesamtladung Q<sub>S</sub> bleibt, sitzt außen Q<sub>S</sub> + q.'));
        fA.mistakes.push(mistake(p.Qs - p.q, 'vorzeichen', 'Außen sitzt Q<sub>S</sub> − Q<sub>innen</sub> = Q<sub>S</sub> + q.'));
      }
      var fE = field('Er', 'E<sub>r</sub>', Er, ['V/m', 'kV/m']);
      if (Ein && p.Qs !== 0) fE.mistakes.push(mistake(Phys.pointField(p.q + p.Qs, p.r), 'formel', 'Innerhalb der Schale zählt nur die eingeschlossene Ladung q; die Schalenladung wirkt innen nicht.'));
      if (!Ein && p.Qs !== 0) {
        fE.mistakes.push(mistake(Phys.pointField(p.q, p.r), 'formel', 'Außen ist die gesamte eingeschlossene Ladung q + Q<sub>S</sub> wirksam.'));
        fE.mistakes.push(mistake(Phys.pointField(p.Qs, p.r), 'formel', 'Außen ist die gesamte eingeschlossene Ladung q + Q<sub>S</sub> wirksam, nicht nur Q<sub>S</sub>.'));
      }
      var text = 'Eine leitende Kugelschale (Innenradius r<sub>i</sub> = ' + show(p.ri, 'cm') + ', Außenradius r<sub>a</sub> = ' + show(p.ra, 'cm') + ') trägt insgesamt die Ladung Q<sub>S</sub> = ' +
        (p.Qs === 0 ? '0 (ungeladen)' : showSigned(p.Qs, 'nAs')) + '. In ihrem Mittelpunkt sitzt die Punktladung q = ' + showSigned(p.q, 'nAs') + ' (sonst Vakuum). ' +
        'Berechnen Sie die Ladung auf der Innenseite und auf der Außenseite der Schale (mit Vorzeichen) sowie die radiale Feldstärke E<sub>r</sub> im Punkt P im Abstand r = ' + show(p.r, 'cm') +
        ' vom Mittelpunkt (nach außen positiv).';
      var steps = [
        'Gauß-Kugel in der Metallwand: E = 0 ⇒ eingeschlossene Ladung 0 ⇒ ' + resultLine(fI, 'As').replace(/ = [^=]*?=/, ' = −q ='),
        'Ladungserhaltung der Schale: Q<sub>außen</sub> = Q<sub>S</sub> − Q<sub>innen</sub> = Q<sub>S</sub> + q = <b>' + show(Qouter, 'nAs') + '</b>',
        (Ein ? 'r < r<sub>i</sub>: eingeschlossen ist nur q' : 'r > r<sub>a</sub>: eingeschlossen ist q + Q<sub>S</sub> = ' + show(Qenc, 'nAs')) +
          '; E<sub>r</sub> = ' + frac('Q<sub>ein</sub>', '4πε<sub>0</sub>r²') + ' = ' + resultLine(fE, 'V/m').replace(/^E<sub>r<\/sub> = /, '')
      ];
      return { text: text, fields: [fI, fA, fE], steps: steps,
        figure: Fig.kugelschale(p, ['r_i = ' + show(p.ri, 'cm').replace(NB, ' '), 'r_a = ' + show(p.ra, 'cm').replace(NB, ' '),
          'q = ' + showSigned(p.q, 'nAs').replace(NB, ' '), 'Q_S = ' + (p.Qs === 0 ? '0' : showSigned(p.Qs, 'nAs').replace(NB, ' ')), 'P: r = ' + show(p.r, 'cm').replace(NB, ' ')]) };
    }
  };

  // ---------- Energie in zwei Fällen: abgeklemmt / an der Quelle ----------
  // SKRIPT-CHECK (Energie)
  CALC.energie_zwei_faelle = {
    title: 'Energie beim Einschieben: abgeklemmt und an der Quelle',
    params: function (rng) {
      return {
        A: rng.pick([50, 100, 200]) * 1e-4,
        d: rng.pick([1, 2, 4]) * 1e-3,
        U0: rng.pick([100, 200, 500]),
        epsR: rng.pick([2, 3, 4, 5, 6]),
        f: rng.pick([1, 0.5, 0.25, 0.75])
      };
    },
    build: function (p) {
      var C0 = Phys.plateCapacitance(p.A, p.d, 1);
      // flächenteilig gefüllt = Parallelschaltung: C' = C₀·(1 − f) + C₀·ε_r·f
      var C1 = Phys.parallelC(Phys.plateCapacitance(p.A * (1 - p.f), p.d, 1), Phys.plateCapacitance(p.A * p.f, p.d, p.epsR));
      var W1 = Phys.energyCU(C0, p.U0);                     // W = ½CU²
      var rAb = C0 / C1;                                     // Q fest: W = Q²/(2C) ⇒ W₂/W₁ = C₀/C'
      var rQu = C1 / C0;                                     // U fest: W = ½CU² ⇒ W₂/W₁ = C'/C₀
      var fW = field('W1', 'W<sub>1</sub>', W1, ['nJ', 'µJ', 'mJ']);
      fW.mistakes.push(mistake(C0 * p.U0 * p.U0, 'faktor', 'W = ½CU², der Faktor ½ fehlt.'));
      var fAb = field('rAb', 'W<sub>2</sub>/W<sub>1</sub> (Fall 1)', rAb, ['']);
      var fQu = field('rQu', 'W<sub>2</sub>/W<sub>1</sub> (Fall 2)', rQu, ['']);
      if (p.f !== 1) {
        fAb.mistakes.push(mistake(1 / p.epsR, 'formel', 'Ganz gefüllt gerechnet? Nur der Anteil ' + fmt(p.f) + ' der Fläche enthält das Dielektrikum: C\' = C<sub>0</sub>(1 − f + fε<sub>r</sub>).'));
        fQu.mistakes.push(mistake(p.epsR, 'formel', 'Ganz gefüllt gerechnet? Nur der Anteil ' + fmt(p.f) + ' der Fläche enthält das Dielektrikum: C\' = C<sub>0</sub>(1 − f + fε<sub>r</sub>).'));
      }
      var fillText = p.f === 1 ? 'den ganzen Raum zwischen den Platten ausfüllt'
        : 'den Anteil ' + fmt(p.f * 100) + NB + '% der Plattenfläche über die ganze Dicke d ausfüllt';
      var text = 'Ein Luft-Plattenkondensator (A = ' + show(p.A, 'cm²') + ', d = ' + show(p.d, 'mm') + ') wird auf U<sub>0</sub> = ' + show(p.U0, 'V') +
        ' aufgeladen. Danach wird ein Dielektrikum (ε<sub>r</sub> = ' + p.epsR + ') eingeschoben, das ' + fillText + '. ' +
        'Fall 1: Der Kondensator wurde vorher von der Quelle getrennt. Fall 2: Er bleibt an der Quelle. ' +
        'Berechnen Sie die Energie W<sub>1</sub> vor dem Einschieben und in beiden Fällen das Verhältnis W<sub>2</sub>/W<sub>1</sub> (nachher/vorher).';
      var steps = [
        'C<sub>0</sub> = ' + frac('ε<sub>0</sub>A', 'd') + ' = ' + si(C0, 'F') + '; W<sub>1</sub> = ½C<sub>0</sub>U<sub>0</sub>² = ' + resultLine(fW, 'J').replace(/^W<sub>1<\/sub> = /, ''),
        'nachher (flächenteilig = parallel): C\' = C<sub>0</sub>(1 − f) + C<sub>0</sub>ε<sub>r</sub>f = ' + si(C1, 'F') + ' (f = ' + fmt(p.f) + ')',
        'Fall 1, Q fest: W = ' + frac('Q²', '2C') + ' ⇒ ' + frac('W<sub>2</sub>', 'W<sub>1</sub>') + ' = ' + frac('C<sub>0</sub>', 'C\'') + ' = <b>' + fmt(rAb) + '</b> (Energie sinkt, das Dielektrikum wird hineingezogen)',
        'Fall 2, U fest: W = ½CU² ⇒ ' + frac('W<sub>2</sub>', 'W<sub>1</sub>') + ' = ' + frac('C\'', 'C<sub>0</sub>') + ' = <b>' + fmt(rQu) + '</b> (die Quelle liefert Ladung und Energie nach)'
      ];
      return { text: text, fields: [fW, fAb, fQu], steps: steps, figure: Fig.energieZwei(p.f, 'ε_r = ' + p.epsR) };
    }
  };

  // ---------- Flussdichte und Fluss aus der Ladung ----------
  CALC.flussdichte = {
    title: 'Verschiebungsfluss und Flussdichte',
    params: function (rng) {
      var variant = rng.pick(['wuerfel', 'platte', 'kugel']);
      return {
        variant: variant,
        Q: rng.pick([2, 3, 5, 6, 10, 12, 20]) * 1e-9,
        Qp: rng.pick([0.1, 0.2, 0.5, 1]) * 1e-6,
        a: rng.pick([2, 5, 10]) * 1e-2,
        A: rng.pick([50, 100, 200]) * 1e-4,
        r: rng.pick([2, 5, 10, 20]) * 1e-2,
        epsR: rng.pick([1, 2, 3, 4]),
        dUnit: rng.pick(['µAs/cm²', 'As/m²'])
      };
    },
    build: function (p) {
      var text, fields, steps, fig;
      if (p.variant === 'wuerfel') {
        // Gauß: Gesamtfluss = eingeschlossene Ladung; Symmetrie: je Würfelfläche ein Sechstel
        var fT = field('Psi', 'Ψ<sub>ges</sub>', p.Q, ['nAs']);
        fT.mistakes.push(mistake(p.Q / Phys.EPS0, 'formel', 'Das ist der Fluss von E (Q/ε<sub>0</sub>). Gefragt ist der Fluss von D: Ψ = Q<sub>ein</sub>.'));
        var fS = field('Psi1', 'Ψ<sub>Fläche</sub>', p.Q / 6, ['nAs', 'pAs']);
        fS.mistakes.push(mistake(p.Q / 4, 'faktor', 'Ein Würfel hat 6 Flächen, nicht 4.'));
        text = 'Eine Punktladung Q = ' + show(p.Q, 'nAs') + ' sitzt im Mittelpunkt eines gedachten Würfels mit der Kantenlänge a = ' + show(p.a, 'cm') +
          '. Wie groß ist der Verschiebungsfluss Ψ = ∮D·dA durch die gesamte Würfeloberfläche und durch eine einzelne Würfelfläche?';
        steps = ['Gauß: Ψ<sub>ges</sub> = Q<sub>ein</sub> = <b>' + show(p.Q, 'nAs') + '</b> (unabhängig von a)',
          'Symmetrie: alle 6 Flächen gleich ⇒ Ψ<sub>Fläche</sub> = ' + frac('Q', '6') + ' = <b>' + show(p.Q / 6, fS.unit) + '</b>'];
        fields = [fT, fS];
        fig = Fig.wuerfel('Q', 'a');
      } else if (p.variant === 'platte') {
        var D = p.Qp / p.A;                                   // D = Q/A (Gauß, Feld nur zwischen den Platten)
        var E = D / Phys.eps(p.epsR);                         // E = D/(ε₀ε_r)
        var fD = field('D', 'D', D, [p.dUnit]);
        fD.mistakes.push(mistake(D * Phys.eps(p.epsR), 'formel', 'D = ' + frac('Q', 'A') + ' hängt nicht von ε ab.'));
        fD.mistakes.push(mistake(D / 2, 'faktor', 'Beim Plattenkondensator liegt das ganze Feld zwischen den Platten: D = ' + frac('Q', 'A') + ', nicht ' + frac('Q', '2A') + '.'));
        var fE = field('E', 'E', E, ['V/m', 'kV/m', 'MV/m']);
        if (p.epsR !== 1) fE.mistakes.push(mistake(D / Phys.EPS0, 'formel', 'ε<sub>r</sub> vergessen: E = ' + frac('D', 'ε<sub>0</sub>ε<sub>r</sub>') + '.'));
        text = 'Die Platten eines Plattenkondensators (Fläche A = ' + show(p.A, 'cm²') + ') tragen die Ladungen ±' + show(p.Qp, 'µAs') + '. Zwischen den Platten ist ' +
          (p.epsR === 1 ? 'Luft' : 'ein Dielektrikum mit ε<sub>r</sub> = ' + p.epsR) + '. Berechnen Sie die Verschiebungsdichte D und die Feldstärke E zwischen den Platten.';
        steps = ['Gauß (Dose um eine Platte, Feld nur innen): D = ' + frac('Q', 'A') + ' = ' + si(D, 'As/m²') + (p.dUnit !== 'As/m²' ? ' = <b>' + show(D, p.dUnit) + '</b>' : ''),
          'E = ' + frac('D', 'ε<sub>0</sub>ε<sub>r</sub>') + ' = ' + resultLine(fE, 'V/m').replace(/^E = /, '')];
        fields = [fD, fE];
        fig = Fig.plateCap({ layers: [{ h: 60, diel: p.epsR !== 1, label: p.epsR === 1 ? 'Luft' : 'ε_r = ' + p.epsR }], leftTop: '+Q', leftBottom: '−Q', topLabel: 'Fläche A' });
      } else {
        var Dk = p.Q / (4 * Math.PI * p.r * p.r);             // D = Q/(4πr²)
        var Ek = Dk / Phys.eps(p.epsR);
        var fDk = field('D', 'D', Dk, ['µAs/m²', 'nAs/m²']);
        fDk.mistakes.push(mistake(Dk / Phys.eps(p.epsR), 'formel', 'Das ist E. D = ' + frac('Q', '4πr²') + ' enthält kein ε.'));
        fDk.mistakes.push(mistake(p.Q / (2 * Math.PI * p.r), 'formel', 'Kugelfläche ist 4πr², nicht 2πr (Zylinder).'));
        var fEk = field('E', 'E', Ek, ['V/m', 'kV/m']);
        if (p.epsR !== 1) fEk.mistakes.push(mistake(Dk / Phys.EPS0, 'formel', 'ε<sub>r</sub> vergessen: E = ' + frac('D', 'ε<sub>0</sub>ε<sub>r</sub>') + '.'));
        text = 'Eine Punktladung Q = ' + show(p.Q, 'nAs') + ' befindet sich ' + (p.epsR === 1 ? 'im Vakuum' : 'in einem Medium mit ε<sub>r</sub> = ' + p.epsR) +
          '. Berechnen Sie die Verschiebungsdichte D und die Feldstärke E im Abstand r = ' + show(p.r, 'cm') + '.';
        steps = ['Gauß mit Kugel vom Radius r: D·4πr² = Q ⇒ D = ' + frac('Q', '4πr²') + ' = ' + resultLine(fDk, 'As/m²').replace(/^D = /, ''),
          'E = ' + frac('D', 'ε<sub>0</sub>ε<sub>r</sub>') + ' = ' + resultLine(fEk, 'V/m').replace(/^E = /, '')];
        fields = [fDk, fEk];
        fig = Fig.punktKugel(['Gauß-Kugel um die Ladung', 'Radius r = ' + show(p.r, 'cm').replace(NB, ' '), p.epsR === 1 ? 'Vakuum' : 'ε_r = ' + p.epsR]);
      }
      return { text: text, fields: fields, steps: steps, figure: fig };
    }
  };

  // =====================================================================
  //  Umkehraufgaben und Linienladungen nach dem Muster der Altklausuren
  //  (WiSe 2011/12, Portfoliotests WS 21/22 und WS 24/25)
  // =====================================================================

  // Zahl als reiner Text für Abbildungen: Hochzahlen als Unicode (10²², 10⁻¹⁶) statt <sup>
  function fmtPlain(v) {
    var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '−': '⁻', '-': '⁻' };
    return fmt(v).replace(/<sup>(.*?)<\/sup>/g, function (m, e) {
      return e.split('').map(function (c) { return SUP[c] || c; }).join('');
    });
  }

  // Zahl auf n gültige Ziffern runden (für "gemessene" Werte im Aufgabentext)
  function roundSig(x, n) {
    return Number(x.toPrecision(n));
  }

  // ---------- Drei Ladungen auf einer Linie, Ersatzladung Q_x (Klausur 2012, Aufgabe 3) ----------
  CALC.ersatzladung = {
    title: 'Drei Ladungen auf einer Linie: Kraft und Ersatzladung',
    params: function (rng) {
      return {
        Q1: rng.sign() * rng.pick([1, 2, 3, 4, 6, 8]) * 1e-9,
        Q2: rng.sign() * rng.pick([1, 2, 3, 4]) * 1e-9,
        Q3: rng.sign() * rng.pick([1, 2, 3, 5]) * 1e-9,
        a: rng.pick([2, 3, 4, 5, 10]) * 1e-2
      };
    },
    build: function (p) {
      var a = p.a;
      // Coulomb-Gesetz, x-Komponente: Q1 sitzt 2a links von Q3, Q2 sitzt a links von Q3
      var F1 = Phys.K * p.Q1 * p.Q3 / (4 * a * a);
      var F2 = Phys.K * p.Q2 * p.Q3 / (a * a);
      var F = F1 + F2;
      // Ersatzladung bei x = a: K·Qx·Q3/a² = F  ⇒  Qx = Q1/4 + Q2
      var Qx = F * a * a / (Phys.K * p.Q3);
      if (Math.abs(Qx) < 0.1 * (Math.abs(p.Q1) / 4 + Math.abs(p.Q2))) return null;   // fast null: neu würfeln

      var fF = field('F', 'F<sub>3,x</sub>', F, ['N', 'mN', 'µN']);
      fF.mistakes.push(mistake(Phys.K * p.Q3 * (p.Q1 + p.Q2) / (a * a), 'formel', 'Q<sub>1</sub> ist 2a von Q<sub>3</sub> entfernt, nicht a.'));
      fF.mistakes.push(mistake(Phys.K * p.Q3 * (p.Q1 / (2 * a * a) + p.Q2 / (a * a)), 'faktor', '(2a)² = 4a², nicht 2a².'));
      fF.mistakes.push(mistake(Math.abs(F1) + Math.abs(F2), 'vorzeichen', 'Beträge addiert? Die Kräfte haben Vorzeichen (abstoßend: +x, anziehend: −x).'));
      var fQ = field('Qx', 'Q<sub>x</sub>', Qx, ['pAs', 'nAs', 'µAs']);
      fQ.mistakes.push(mistake(p.Q1 + p.Q2, 'formel', 'Einfach Q<sub>1</sub> + Q<sub>2</sub>? Q<sub>1</sub> ist doppelt so weit weg und wirkt nur mit ' + frac('1', '4') + ' (wegen 1/r²).'));
      fQ.mistakes.push(mistake(p.Q1 / 2 + p.Q2, 'faktor', 'Q<sub>1</sub> wirkt mit ' + frac('a²', '(2a)²') + ' = ' + frac('1', '4') + ', nicht ' + frac('1', '2') + '.'));

      var text = 'Drei Punktladungen liegen im Vakuum auf der x-Achse: Q<sub>1</sub> = ' + showSigned(p.Q1, 'nAs') + ' bei x = 0, Q<sub>2</sub> = ' +
        showSigned(p.Q2, 'nAs') + ' bei x = a und Q<sub>3</sub> = ' + showSigned(p.Q3, 'nAs') + ' bei x = 2a, mit a = ' + show(a, 'cm') + '. ' +
        '<span class="nomath">a)</span> Berechnen Sie die x-Komponente F<sub>3,x</sub> der Gesamtkraft auf Q<sub>3</sub> (positiv = in +x-Richtung). ' +
        '<span class="nomath">b)</span> Q<sub>1</sub> und Q<sub>2</sub> werden durch eine einzige Ladung Q<sub>x</sub> bei x = a ersetzt. Wie groß muss Q<sub>x</sub> sein, damit auf Q<sub>3</sub> dieselbe Kraft (Betrag und Richtung) wirkt?';
      var steps = [
        'Coulomb-Gesetz, alle Ladungen auf einer Linie: F<sub>x</sub> = ' + frac('Q<sub>i</sub> Q<sub>3</sub>', '4πε<sub>0</sub> r²') + ' (positiv = Q<sub>3</sub> wird nach +x geschoben)',
        'von Q<sub>1</sub> (r = 2a = ' + si(2 * a, 'm') + '): F<sub>1</sub> = ' + frac('Q<sub>1</sub> Q<sub>3</sub>', '4πε<sub>0</sub> (2a)²') + ' = ' + si(F1, 'N'),
        'von Q<sub>2</sub> (r = a = ' + si(a, 'm') + '): F<sub>2</sub> = ' + frac('Q<sub>2</sub> Q<sub>3</sub>', '4πε<sub>0</sub> a²') + ' = ' + si(F2, 'N'),
        'Superposition: ' + resultLine(fF, 'N'),
        'Ersatz: ' + frac('Q<sub>x</sub> Q<sub>3</sub>', '4πε<sub>0</sub> a²') + ' = ' + frac('Q<sub>3</sub>', '4πε<sub>0</sub>') + '(' + frac('Q<sub>1</sub>', '4a²') + ' + ' + frac('Q<sub>2</sub>', 'a²') + ') ⇒ Q<sub>x</sub> = ' + frac('Q<sub>1</sub>', '4') + ' + Q<sub>2</sub>',
        resultLine(fQ, 'As')
      ];
      var lab = function (name, Q) { return name + ' = ' + Fig.qText(Q); };
      var figure = Fig.lineRows([
        { title: 'gegeben', items: [{ x: 0, Q: p.Q1, label: lab('Q_1', p.Q1) }, { x: 1, Q: p.Q2, label: lab('Q_2', p.Q2) }, { x: 2, Q: p.Q3, label: lab('Q_3', p.Q3) }],
          dims: [{ from: 0, to: 1, label: 'a' }, { from: 1, to: 2, label: 'a' }] },
        { title: 'Ersatzanordnung', items: [{ x: 1, Q: 0, label: 'Q_x = ?' }, { x: 2, Q: p.Q3, label: lab('Q_3', p.Q3) }],
          dims: [{ from: 1, to: 2, label: 'a' }] }
      ]);
      return { text: text, fields: [fF, fQ], steps: steps, figure: figure };
    }
  };

  // ---------- Ladung so wählen, dass das Potential in P null ist (Portfoliotest WS 24/25) ----------
  CALC.potential_null = {
    title: 'Ladung so wählen, dass φ(P) = 0',
    params: function (rng) {
      return {
        config: rng.pick(['zwischen', 'aussen']),
        a: rng.pick([2, 3, 4, 5, 6]) * 1e-2,
        b: rng.pick([2, 3, 4, 5, 6]) * 1e-2,
        Q2: rng.sign() * rng.pick([2, 3, 4, 5, 6, 8, 10]) * 1e-9
      };
    },
    build: function (p) {
      // Positionen auf der x-Achse: Q1 bei 0
      var xQ2, xP;
      if (p.config === 'zwischen') { xP = p.a; xQ2 = p.a + p.b; }
      else { xQ2 = p.a; xP = p.a + p.b; }
      var r1 = Math.abs(xP), r2 = Math.abs(xP - xQ2);
      // Potentiale addieren sich: φ = K(Q1/r1 + Q2/r2) = 0  ⇒  Q1 = −Q2·r1/r2
      var Q1 = -p.Q2 * r1 / r2;
      // Feld in P mit diesem Q1 (x-Komponente, Superposition)
      var E1 = Phys.K * Q1 * Math.sign(xP - 0) / (r1 * r1);
      var E2 = Phys.K * p.Q2 * Math.sign(xP - xQ2) / (r2 * r2);
      var Ex = E1 + E2;

      var fQ = field('Q1', 'Q<sub>1</sub>', Q1, ['pAs', 'nAs', 'µAs']);
      fQ.mistakes.push(mistake(-p.Q2 * r2 / r1, 'formel', 'Abstände vertauscht? Aus ' + frac('Q<sub>1</sub>', 'r<sub>1</sub>') + ' = −' + frac('Q<sub>2</sub>', 'r<sub>2</sub>') + ' folgt Q<sub>1</sub> = −Q<sub>2</sub> · ' + frac('r<sub>1</sub>', 'r<sub>2</sub>') + '.'));
      fQ.mistakes.push(mistake(-p.Q2 * r1 * r1 / (r2 * r2), 'formel', 'Das wäre die Bedingung E = 0 (mit r²). Für φ = 0 steht r nur einfach im Nenner.'));
      var fE = field('Ex', 'E<sub>x</sub>(P)', Ex, ['V/m', 'kV/m', 'MV/m']);
      fE.mistakes.push(mistake(Math.abs(E1) - Math.abs(E2), 'vorzeichen', 'Richtungen beachten: jedes Feld zeigt von der positiven Ladung weg bzw. zur negativen hin.'));
      fE.mistakes.push(mistake(E1 - E2, 'vorzeichen', 'Richtungen beachten: jedes Feld zeigt von der positiven Ladung weg bzw. zur negativen hin.'));

      var where = p.config === 'zwischen' ? 'Der Punkt P liegt zwischen den Ladungen: a = ' + show(p.a, 'cm') + ' rechts von Q<sub>1</sub>, b = ' + show(p.b, 'cm') + ' links von Q<sub>2</sub>.'
        : 'Q<sub>2</sub> liegt a = ' + show(p.a, 'cm') + ' rechts von Q<sub>1</sub>, der Punkt P liegt b = ' + show(p.b, 'cm') + ' rechts von Q<sub>2</sub>.';
      var text = 'Zwei Punktladungen Q<sub>1</sub> und Q<sub>2</sub> = ' + showSigned(p.Q2, 'nAs') + ' liegen im Vakuum auf der x-Achse. ' + where +
        ' <span class="nomath">a)</span> Wie groß muss Q<sub>1</sub> sein, damit das Potential in P null ist (Bezug φ(∞) = 0)? ' +
        '<span class="nomath">b)</span> Berechnen Sie mit diesem Q<sub>1</sub> die x-Komponente der Feldstärke in P.';
      var steps = [
        'Abstände zu P: r<sub>1</sub> = ' + si(r1, 'm') + ', r<sub>2</sub> = ' + si(r2, 'm'),
        'Potentiale addieren sich als Skalare: φ(P) = ' + frac('1', '4πε<sub>0</sub>') + '(' + frac('Q<sub>1</sub>', 'r<sub>1</sub>') + ' + ' + frac('Q<sub>2</sub>', 'r<sub>2</sub>') + ') = 0',
        'Q<sub>1</sub> = −Q<sub>2</sub> · ' + frac('r<sub>1</sub>', 'r<sub>2</sub>') + ' = ' + resultLine(fQ, 'As').replace(/^Q<sub>1<\/sub> = /, ''),
        'Feld von Q<sub>1</sub> in P: E<sub>1,x</sub> = ' + si(E1, 'V/m') + '; Feld von Q<sub>2</sub>: E<sub>2,x</sub> = ' + si(E2, 'V/m'),
        'Superposition (Vektoren): ' + resultLine(fE, 'V/m'),
        'Merke: φ = 0 in einem Punkt heißt nicht E = 0.'
      ];
      var items = [{ x: 0, Q: 0, label: 'Q_1 = ?' }, { x: xQ2 / p.a, Q: p.Q2, label: 'Q_2 = ' + Fig.qText(p.Q2) }, { x: xP / p.a, point: true, label: 'P' }];
      // Maßstab: Positionen in Vielfachen von a, Maßpfeile mit Beschriftung a und b
      var dims = p.config === 'zwischen' ? [{ from: 0, to: xP / p.a, label: 'a' }, { from: xP / p.a, to: xQ2 / p.a, label: 'b' }]
        : [{ from: 0, to: xQ2 / p.a, label: 'a' }, { from: xQ2 / p.a, to: xP / p.a, label: 'b' }];
      return { text: text, fields: [fQ, fE], steps: steps, figure: Fig.lineRows([{ items: items, dims: dims }]) };
    }
  };

  // ---------- Endliche Linienladung und Punktladung (Klausur 2012, Aufgabe 4) ----------
  CALC.linie_endlich = {
    title: 'Endliche Linienladung: Feld im Aufpunkt und Kompensation',
    params: function (rng) {
      return {
        a: rng.pick([2, 3, 4, 5]) * 1e-2,
        m: rng.pick([1, 1, 2]),             // Linie von −m·a bis +m·a
        k: rng.pick([2, 3, 4]),             // Punktladung bei (k·a, 0)
        lambda: rng.pick([1, 2, 5, 10, 20]) * 1e-9,
        Q: rng.sign() * rng.pick([0.5, 1, 2, 5]) * 1e-9
      };
    },
    build: function (p) {
      var x = p.a;                 // Aufpunkt P = (a, 0)
      var L = p.m * p.a;           // halbe Länge der Linie
      var dQ = (p.k - 1) * p.a;    // Abstand Punktladung–P
      // Coulomb-Integral über die Linie: E_x = λ/(4πε₀) · x · ∫ dy/(x²+y²)^{3/2} von −L bis L = λ L / (2πε₀ x √(x²+L²))
      var root = Math.sqrt(x * x + L * L);
      var Elam = p.lambda * L / (2 * Math.PI * Phys.EPS0 * x * root);
      // Feld der Punktladung in P zeigt (für Q > 0) nach −x, Betrag K·Q/d²
      var EQ = Phys.K * p.Q / (dQ * dQ);
      // Kompensation: λ* L / (2πε₀ x √(x²+L²)) = K Q / d²  ⇒  λ* = Q x √(x²+L²) / (2 L d²)
      var lamStar = p.Q * x * root / (2 * L * dQ * dQ);

      var fE = field('Elam', 'E<sub>λ</sub>(P)', Elam, ['V/m', 'kV/m']);
      fE.mistakes.push(mistake(p.lambda / (2 * Math.PI * Phys.EPS0 * x), 'formel', 'Formel der unendlich langen Linienladung benutzt? Die Linie ist endlich: Faktor ' + frac('L', '√(x² + L²)') + '.'));
      fE.mistakes.push(mistake(Elam / 2, 'faktor', 'Nur eine Hälfte der Linie integriert? Grenzen von −L bis +L.'));
      var fL = field('lam', 'λ*', lamStar, ['pAs/m', 'nAs/m', 'µAs/m']);
      fL.mistakes.push(mistake(p.Q * x / (2 * dQ * dQ), 'formel', 'Formel der unendlich langen Linienladung benutzt? Hier gilt E<sub>λ</sub> = ' + frac('λ L', '2πε<sub>0</sub> x √(x² + L²)') + '.'));
      fL.mistakes.push(mistake(p.Q * x * root / (2 * L * p.k * p.k * p.a * p.a), 'formel', 'Abstand der Punktladung zu P ist ' + (p.k - 1) + 'a, nicht ' + p.k + 'a.'));

      var text = 'Eine gerade Linienladung liegt im Vakuum auf der y-Achse von (0, −' + (p.m === 1 ? '' : p.m) + 'a) bis (0, ' + (p.m === 1 ? '' : p.m) + 'a) mit konstanter Ladungsdichte λ. ' +
        'Im Punkt (' + p.k + 'a, 0) sitzt eine Punktladung Q = ' + showSigned(p.Q, 'nAs') + '. Der Aufpunkt ist P = (a, 0), a = ' + show(p.a, 'cm') + '. ' +
        '<span class="nomath">a)</span> Berechnen Sie den Betrag der Feldstärke, die die Linienladung allein in P erzeugt, für λ = ' + show(p.lambda, 'nAs/m') + '. ' +
        '<span class="nomath">b)</span> Welche Ladungsdichte λ* (mit Vorzeichen) muss die Linie tragen, damit das Gesamtfeld in P verschwindet?';
      var steps = [
        'Element dQ = λ dy bei (0, y): dE = ' + frac('λ dy', '4πε<sub>0</sub>(x² + y²)') + '; die y-Anteile heben sich aus Symmetrie auf, es bleibt dE<sub>x</sub> = ' + frac('λ x dy', '4πε<sub>0</sub>(x² + y²)<sup>3/2</sup>'),
        'E<sub>λ</sub> = ' + frac('λ x', '4πε<sub>0</sub>') + integral('−L', 'L') + frac('dy', '(x² + y²)<sup>3/2</sup>') + ' = ' + frac('λ L', '2πε<sub>0</sub> x √(x² + L²)') +
          ' mit x = a = ' + si(x, 'm') + ', L = ' + si(L, 'm'),
        resultLine(fE, 'V/m') + ' (zeigt für λ > 0 in +x-Richtung)',
        'Punktladung, Abstand zu P: d = ' + (p.k - 1) + 'a = ' + si(dQ, 'm') + ': E<sub>Q</sub> = ' + frac('Q', '4πε<sub>0</sub> d²') + ' = ' + si(Math.abs(EQ), 'V/m') + ' in ' + (p.Q > 0 ? '−x' : '+x') + '-Richtung',
        'E<sub>ges</sub> = 0: ' + frac('λ* L', '2πε<sub>0</sub> x √(x² + L²)') + ' = ' + frac('Q', '4πε<sub>0</sub> d²') + ' ⇒ λ* = ' + frac('Q x √(x² + L²)', '2 L d²'),
        resultLine(fL, 'As/m')
      ];
      var figure = Fig.lineSegmentPoint({ L: p.m, xP: 1, xQ: p.k, lambdaLabel: 'λ', lambdaSign: 1, qSign: p.Q, qLabel: 'Q' });
      return { text: text, fields: [fE, fL], steps: steps, figure: figure };
    }
  };

  // ---------- Füllstand aus gemessener Kapazität (Portfoliotest WS 21/22, WS 24/25) ----------
  CALC.fuellstand_invers = {
    title: 'Füllstand aus gemessener Kapazität',
    params: function (rng) {
      var variant = rng.pick(['stehend', 'liegend']);
      if (variant === 'stehend') {
        var H = rng.pick([10, 20]) * 1e-2;
        return {
          variant: variant, H: H,
          b: rng.pick([5, 10, 20]) * 1e-2,
          d: rng.pick([2, 5, 10]) * 1e-3,
          h: rng.pick(H > 0.15 ? [4, 5, 8, 10, 12, 15] : [2, 3, 4, 5, 6, 8]) * 1e-2,
          epsR: rng.pick([2, 3, 4, 5, 10, 80])
        };
      }
      var H2 = rng.pick([2, 4, 5, 10]) * 1e-2;
      return {
        variant: variant, H: H2,
        A: rng.pick([25, 50, 100, 200]) * 1e-4,
        h: H2 * rng.pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.75]),
        epsR: rng.pick([2, 3, 4, 5, 10])
      };
    },
    build: function (p) {
      var C, Cs, h, C0, fields, steps, text, figure, fC0, fh;
      if (p.variant === 'stehend') {
        // Grenzfläche entlang der Feldlinien ⇒ parallel: C = ε₀ b (ε_r h + H − h) / d
        C = Phys.EPS0 * p.b * (p.epsR * p.h + p.H - p.h) / p.d;
        Cs = roundSig(C / 1e-12, 4) * 1e-12;                       // "gemessener" Wert, wie im Text angezeigt
        h = (Cs * p.d / (Phys.EPS0 * p.b) - p.H) / (p.epsR - 1);   // nach h aufgelöst
        C0 = Phys.EPS0 * p.b * p.H / p.d;
        fC0 = field('C0', 'C<sub>leer</sub>', C0, ['pF', 'nF']);
        fh = field('h', 'h', h, ['cm', 'mm']);
        fh.mistakes.push(mistake((Cs * p.d / (Phys.EPS0 * p.b) - p.H) / p.epsR, 'formel', 'Durch ε<sub>r</sub> statt ε<sub>r</sub> − 1 geteilt? Der Luftanteil H − h steckt auch in C.'));
        fh.mistakes.push(mistake(p.H - h, 'formel', 'Das ist die Höhe des Luftteils. Gefragt ist die Füllhöhe h.'));
        text = 'Ein Plattenkondensator steht senkrecht in einem Behälter (Plattenbreite b = ' + show(p.b, 'cm') + ', Plattenhöhe H = ' + show(p.H, 'cm') +
          ', Plattenabstand d = ' + show(p.d, 'mm') + '). Der Behälter wird mit einer Flüssigkeit (ε<sub>r</sub> = ' + p.epsR + ') gefüllt, man misst die Kapazität C = ' +
          fmt(Cs / 1e-12) + NB + 'pF. Berechnen Sie die Kapazität C<sub>leer</sub> des leeren Kondensators und die Füllhöhe h.';
        steps = [
          'Leer: C<sub>leer</sub> = ' + frac('ε<sub>0</sub> b H', 'd') + ' = ' + resultLine(fC0, 'F').replace(/^C<sub>leer<\/sub> = /, ''),
          'Grenzfläche entlang der Feldlinien ⇒ parallel: C = ' + frac('ε<sub>0</sub> ε<sub>r</sub> b h', 'd') + ' + ' + frac('ε<sub>0</sub> b (H − h)', 'd') + ' = ' + frac('ε<sub>0</sub> b', 'd') + '(H + (ε<sub>r</sub> − 1) h)',
          'nach h auflösen: h = ' + frac(frac('C d', 'ε<sub>0</sub> b') + ' − H', 'ε<sub>r</sub> − 1') + ' = ' + frac(si(Cs * p.d / (Phys.EPS0 * p.b), 'm') + ' − ' + si(p.H, 'm'), String(p.epsR - 1)),
          resultLine(fh, 'm')
        ];
        figure = Fig.teilgefuellt(h / p.H, { eps: 'ε_r = ' + p.epsR, H: 'H', h: 'h = ?', d: 'd', note: 'Breite b in die Bildebene hinein' });
      } else {
        // Platten oben und unten, Flüssigkeitsoberfläche quer zum Feld ⇒ Reihe:
        // 1/C = (H − h)/(ε₀A) + h/(ε₀ε_r A)
        C = Phys.seriesC(Phys.plateCapacitance(p.A, p.H - p.h, 1), Phys.plateCapacitance(p.A, p.h, p.epsR));
        Cs = roundSig(C / 1e-12, 4) * 1e-12;
        h = (p.H - Phys.EPS0 * p.A / Cs) / (1 - 1 / p.epsR);
        C0 = Phys.plateCapacitance(p.A, p.H, 1);
        fC0 = field('C0', 'C<sub>leer</sub>', C0, ['pF', 'nF']);
        fh = field('h', 'h', h, ['cm', 'mm']);
        fh.mistakes.push(mistake(p.H - h, 'formel', 'Das ist die Höhe der Luftschicht. Gefragt ist die Füllhöhe h.'));
        fh.mistakes.push(mistake((Cs * p.H / (Phys.EPS0 * p.A) - 1) * p.H / (p.epsR - 1), 'formel', 'Parallel statt Reihe gerechnet? Die Flüssigkeitsoberfläche liegt quer zum Feld: Schichtung in Reihe.'));
        text = 'Ein quaderförmiger Behälter mit Grundfläche A = ' + show(p.A, 'cm²') + ' und Höhe H = ' + show(p.H, p.H < 0.03 ? 'mm' : 'cm') +
          ' hat Boden und Deckel aus Metall (Kondensatorplatten). Er ist teilweise mit einer Flüssigkeit (ε<sub>r</sub> = ' + p.epsR + ') gefüllt, darüber ist Luft. Gemessen wird C = ' +
          fmt(Cs / 1e-12) + NB + 'pF. Berechnen Sie die Kapazität C<sub>leer</sub> des leeren Behälters und die Füllhöhe h.';
        steps = [
          'Leer: C<sub>leer</sub> = ' + frac('ε<sub>0</sub> A', 'H') + ' = ' + resultLine(fC0, 'F').replace(/^C<sub>leer<\/sub> = /, ''),
          'Flüssigkeitsoberfläche quer zum Feld ⇒ Reihe: ' + frac('1', 'C') + ' = ' + frac('H − h', 'ε<sub>0</sub> A') + ' + ' + frac('h', 'ε<sub>0</sub> ε<sub>r</sub> A'),
          '⇒ ' + frac('ε<sub>0</sub> A', 'C') + ' = H − h (1 − ' + frac('1', 'ε<sub>r</sub>') + ') ⇒ h = ' + frac('H − ε<sub>0</sub>A/C', '1 − 1/ε<sub>r</sub>'),
          'ε<sub>0</sub>A/C = ' + si(Phys.EPS0 * p.A / Cs, 'm'),
          resultLine(fh, 'm')
        ];
        figure = Fig.fuellstandLiegend(h / p.H, { eps: 'ε_r = ' + p.epsR, H: 'H', h: 'h = ?', top: 'Grundfläche A' });
      }
      if (!(h > 0 && h < p.H)) return null;
      fields = [fC0, fh];
      return { text: text, fields: fields, steps: steps, figure: figure };
    }
  };

  // ---------- Linienladungsdichte aus Teilchendichte (Portfoliotests WS 21/22 und WS 24/25) ----------
  var METALLE = [
    { name: 'Kupfer', n: 8.45e22 }, { name: 'Aluminium', n: 18.1e22 }, { name: 'Silber', n: 5.86e22 },
    { name: 'Gold', n: 5.90e22 }, { name: 'Natrium', n: 2.65e22 }
  ];
  var IONEN = [
    { name: '<span class="nomath">H₃⁺</span>-Molekülionen', z: 1, atoms: 3 }, { name: '<span class="nomath">Ca²⁺</span>-Ionen', z: 2, atoms: 1 }, { name: '<span class="nomath">Cl⁻</span>-Ionen', z: -1, atoms: 1 },
    { name: '<span class="nomath">SO₄²⁻</span>-Ionen', z: -2, atoms: 5 }, { name: '<span class="nomath">Al³⁺</span>-Ionen', z: 3, atoms: 1 }
  ];

  CALC.linienladung_dichte = {
    title: 'Linienladungsdichte aus Teilchenzahl oder -dichte',
    params: function (rng) {
      if (rng.next() < 0.5) {
        return { variant: 'draht', metall: rng.pick(METALLE), r: rng.pick([0.5, 1, 1.5, 2]) * 1e-3, l: rng.pick([10, 50, 100]) * 1e-2 };
      }
      return { variant: 'ionen', ion: rng.pick(IONEN), N: rng.pick([1, 2, 5]) * Math.pow(10, rng.pick([14, 15, 16])), l: rng.pick([5, 10, 14.4, 20, 50]) * 1e-2 };
    },
    build: function (p) {
      var e = Phys.E_CHARGE;
      var fields, steps, text, figure;
      if (p.variant === 'draht') {
        var nSI = p.metall.n * 1e6;                         // 1/cm³ -> 1/m³
        var Aq = Math.PI * p.r * p.r;                       // Querschnittsfläche
        var lam = nSI * e * Aq;                             // λ = n·e·A (Betrag)
        var fL = field('lam', '|λ|', lam, ['As/cm']);
        fL.mistakes.push(mistake(nSI * e * Math.PI * 4 * p.r * p.r, 'faktor', 'Durchmesser statt Radius eingesetzt? A = πr².'));
        fL.mistakes.push(mistake(nSI * e * p.r * p.r, 'faktor', 'π vergessen? Kreisfläche A = πr².'));
        fL.mistakes.push(mistake(nSI * e * 2 * Math.PI * p.r, 'formel', 'Umfang 2πr statt Fläche πr² genommen?'));
        var fQ = field('Q', '|Q|', lam * p.l, ['As', 'kAs']);
        fQ.mistakes.push(mistake(nSI * e * Math.PI * 4 * p.r * p.r * p.l, 'faktor', 'Durchmesser statt Radius eingesetzt? A = πr².'));
        text = 'In ' + p.metall.name + ' gibt es n = ' + fmt(p.metall.n) + NB + 'cm<sup>−3</sup> frei bewegliche Elektronen. Ein gerader Draht hat den Radius r = ' + show(p.r, 'mm') +
          '. Berechnen Sie den Betrag der Linienladungsdichte |λ| der freien Elektronen (Ladung pro Länge) und den Betrag ihrer Gesamtladung |Q| in einem Drahtstück der Länge l = ' + show(p.l, 'cm') + '.';
        steps = [
          'Umrechnen in SI: n = ' + fmt(p.metall.n) + NB + 'cm<sup>−3</sup> = ' + fmt(nSI) + NB + 'm<sup>−3</sup> (1 cm³ = 10<sup>−6</sup> m³), r = ' + si(p.r, 'm'),
          'Querschnitt: A = πr² = ' + si(Aq, 'm²'),
          'Ladung pro Länge: |λ| = n · e · A = ' + si(lam, 'As/m') + ' = <b>' + show(lam, 'As/cm') + '</b>',
          'Ladung im Stück: |Q| = |λ| · l = ' + resultLine(fQ, 'As').replace(/^\|Q\| = /, '')
        ];
        figure = Fig.drahtFig('draht', { r: 'r', n: 'n = ' + fmtPlain(p.metall.n) + ' cm⁻³', note: p.metall.name + ', Länge l' });
        fields = [fL, fQ];
      } else {
        var ion = p.ion;
        var Q = p.N * ion.z * e;
        var lamI = Q / p.l;
        var fQi = field('Q', 'Q', Q, ['nAs', 'µAs', 'mAs', 'As']);
        if (Math.abs(ion.z) !== 1) fQi.mistakes.push(mistake(p.N * Math.sign(ion.z) * e, 'formel', 'Ladungszahl vergessen? Jedes Ion trägt ' + ion.z + '·e.'));
        if (ion.atoms > 1) fQi.mistakes.push(mistake(p.N * ion.z * ion.atoms * e, 'formel', 'Atome gezählt? Ein Molekülion trägt insgesamt nur ' + ion.z + '·e, egal aus wie vielen Atomen es besteht.'));
        var fLi = field('lam', 'λ', lamI, ['nAs/m', 'µAs/m', 'mAs/m', 'As/m']);
        fLi.mistakes.push(mistake(Q * p.l, 'formel', 'Mit l multipliziert? λ = ' + frac('Q', 'l') + '.'));
        if (Math.abs(ion.z) !== 1) fLi.mistakes.push(mistake(p.N * Math.sign(ion.z) * e / p.l, 'formel', 'Ladungszahl vergessen? Jedes Ion trägt ' + ion.z + '·e.'));
        if (ion.atoms > 1) fLi.mistakes.push(mistake(p.N * ion.z * ion.atoms * e / p.l, 'formel', 'Ein Molekülion trägt insgesamt nur ' + ion.z + '·e.'));
        text = 'N = ' + fmt(p.N) + ' ' + ion.name + ' sind gleichmäßig auf einer geraden Strecke der Länge l = ' + show(p.l, 'cm') +
          ' verteilt (Ladung je Ion: ' + (ion.z > 0 ? '+' : '−') + (Math.abs(ion.z) === 1 ? '' : Math.abs(ion.z)) + 'e). Berechnen Sie die Gesamtladung Q und die Linienladungsdichte λ (jeweils mit Vorzeichen).';
        steps = [
          'Ladung je Ion: ' + ion.z + ' · e = ' + si(ion.z * e, 'As'),
          'Gesamtladung: Q = N · ' + ion.z + 'e = ' + resultLine(fQi, 'As').replace(/^Q = /, ''),
          'Linienladungsdichte: λ = ' + frac('Q', 'l') + ' mit l = ' + si(p.l, 'm') + ': ' + resultLine(fLi, 'As/m')
        ];
        figure = Fig.drahtFig('ionen', { sign: ion.z, l: 'l = ' + show(p.l, 'cm').replace(NB, ' '), n: 'N = ' + fmtPlain(p.N) + ' Ionen' });
        fields = [fQi, fLi];
      }
      return { text: text, fields: fields, steps: steps, figure: figure };
    }
  };

  // ---------- Ladung auf Liniensegmenten im Raster (Portfoliotest WS 21/22) ----------
  CALC.liniensegment = {
    title: 'Ladung auf Liniensegmenten',
    params: function (rng) {
      var P0 = { x: rng.randInt(-1, 1), y: rng.randInt(-1, 0) };
      var d1, d2;
      do {
        d1 = { x: rng.randInt(-2, 2), y: rng.randInt(-2, 2) };
        d2 = { x: rng.randInt(-2, 2), y: rng.randInt(-2, 2) };
      } while ((d1.x === 0 && d1.y === 0) || (d2.x === 0 && d2.y === 0) ||
               (d1.x * d2.y - d1.y * d2.x === 0) ||                       // nicht auf einer Geraden
               (d1.x === 0 || d1.y === 0) && (d2.x === 0 || d2.y === 0));  // mindestens eine schräge Strecke
      return {
        P0: P0, d1: d1, d2: d2,
        a: rng.pick([2, 5, 10, 20]) * 1e-2,
        l1: rng.sign() * rng.pick([2, 5, 10, 20, 50]) * 1e-9,
        l2: rng.sign() * rng.pick([2, 5, 10, 20, 50]) * 1e-9
      };
    },
    build: function (p) {
      var P1 = { x: p.P0.x + p.d1.x, y: p.P0.y + p.d1.y };
      var P2 = { x: P1.x + p.d2.x, y: P1.y + p.d2.y };
      var L1 = p.a * Math.hypot(p.d1.x, p.d1.y);       // Pythagoras im Raster
      var L2 = p.a * Math.hypot(p.d2.x, p.d2.y);
      var Q = p.l1 * L1 + p.l2 * L2;                    // Q = Σ λ·L
      if (Math.abs(Q) < 0.05 * (Math.abs(p.l1 * L1) + Math.abs(p.l2 * L2))) return null;
      var fL1 = field('L1', 'L<sub>1</sub>', L1, ['mm', 'cm', 'm']);
      fL1.mistakes.push(mistake(p.a * (Math.abs(p.d1.x) + Math.abs(p.d1.y)), 'formel', 'Δx + Δy addiert? Die Länge einer schrägen Strecke ist ' + sqrt('Δx² + Δy²') + '.'));
      var fQ = field('Q', 'Q<sub>ges</sub>', Q, ['pAs', 'nAs', 'µAs']);
      fQ.mistakes.push(mistake(p.l1 * p.a * (Math.abs(p.d1.x) + Math.abs(p.d1.y)) + p.l2 * p.a * (Math.abs(p.d2.x) + Math.abs(p.d2.y)), 'formel',
        'Δx + Δy statt ' + sqrt('Δx² + Δy²') + ' als Länge genommen?'));
      fQ.mistakes.push(mistake(p.l1 * L1, 'formel', 'Nur das erste Segment? Beide Teilladungen addieren.'));
      fQ.mistakes.push(mistake(Math.abs(p.l1 * L1) + Math.abs(p.l2 * L2), 'vorzeichen', 'Vorzeichen der Ladungsdichten beachten.'));
      var pt = function (P) { return '(' + aText(P.x) + ', ' + aText(P.y) + ')'; };
      var text = 'Eine Linienladung besteht aus zwei geraden Segmenten (Vakuum, Raster a = ' + show(p.a, 'cm') + '): Segment 1 von ' + pt(p.P0) + ' nach ' + pt(P1) +
        ' mit λ<sub>1</sub> = ' + showSigned(p.l1, 'nAs/m') + ', Segment 2 von ' + pt(P1) + ' nach ' + pt(P2) + ' mit λ<sub>2</sub> = ' + showSigned(p.l2, 'nAs/m') +
        '. Berechnen Sie die Länge L<sub>1</sub> des ersten Segments und die Gesamtladung Q<sub>ges</sub>.';
      var steps = [
        'Längen im Raster (Pythagoras): L = a · ' + sqrt('Δx² + Δy²'),
        'Segment 1: Δx = ' + aText(p.d1.x) + ', Δy = ' + aText(p.d1.y) + ' ⇒ ' + resultLine(fL1, 'm'),
        'Segment 2: Δx = ' + aText(p.d2.x) + ', Δy = ' + aText(p.d2.y) + ' ⇒ L<sub>2</sub> = ' + si(L2, 'm'),
        'Ladung je Segment: Q<sub>i</sub> = λ<sub>i</sub> L<sub>i</sub>: Q<sub>1</sub> = ' + si(p.l1 * L1, 'As') + ', Q<sub>2</sub> = ' + si(p.l2 * L2, 'As'),
        'Summe: ' + resultLine(fQ, 'As')
      ];
      var xs = [p.P0.x, P1.x, P2.x, 0], ys = [p.P0.y, P1.y, P2.y, 0];
      var cross = p.d1.x * p.d2.y - p.d1.y * p.d2.x;   // > 0: Knick nach links
      var figure = Fig.gridFig({
        xmin: Math.min.apply(null, xs) - 1, xmax: Math.max.apply(null, xs) + 1,
        ymin: Math.min.apply(null, ys) - 1, ymax: Math.max.apply(null, ys) + 1, ticks: true,
        // Beschriftungen auf die Außenseite des Knicks (weg vom jeweils anderen Segment)
        segments: [{ x1: p.P0.x, y1: p.P0.y, x2: P1.x, y2: P1.y, sign: p.l1, label: 'λ_1', side: cross > 0 ? 1 : -1 },
                   { x1: P1.x, y1: P1.y, x2: P2.x, y2: P2.y, sign: p.l2, label: 'λ_2', side: cross > 0 ? 1 : -1 }],
        points: [{ x: p.P0.x, y: p.P0.y, label: 'Start' }]
      });
      return { text: text, fields: [fL1, fQ], steps: steps, figure: figure };
    }
  };

  // =====================================================================
  //  MULTIPLE CHOICE
  // =====================================================================

  // Baut eine MC-Frage: richtige Antwort + falsche, gemischt.
  function makeMC(rng, text, correct, wrongs, explanation) {
    var options = rng.shuffle([correct].concat(wrongs));
    return { text: text, options: options, correctIndex: options.indexOf(correct), explanation: explanation };
  }

  // größter gemeinsamer Teiler (zum Kürzen von Faktoren)
  function gcd(a, b) {
    while (b) {
      var t = b;
      b = a % b;
      a = t;
    }
    return a;
  }

  // Faktor num/den als Text: "wird 4-mal so groß", "sinkt auf 1/4", "bleibt gleich"
  function factorText(num, den) {
    var g = gcd(num, den);
    num = num / g;
    den = den / g;
    if (num === den) return 'bleibt gleich';
    if (den === 1) return 'wird ' + num + '-mal so groß';
    if (num === 1) return 'sinkt auf ' + frac('1', den) + ' des ursprünglichen Werts';
    return 'ändert sich um den Faktor ' + frac(num, den);
  }

  // --- Einheiten ---
  MC.einheit_C = {
    title: 'Einheit der Kapazität',
    gen: function (rng) {
      return makeMC(rng, 'Welche Einheit hat die Kapazität C (1 Farad)?',
        'As/V', ['V/As', 'As·V', 'As/(Vm)'],
        'C = ' + frac('Q', 'U') + ', also [C] = ' + frac('As', 'V') + ' = F.');
    }
  };

  MC.einheit_eps0 = {
    title: 'Einheit von ε₀',
    gen: function (rng) {
      return makeMC(rng, 'Welche Einheit hat die elektrische Feldkonstante ε<sub>0</sub>?',
        'As/(Vm)', ['Vm/As', 'As/V', 'V/(Asm)'],
        'D = ε<sub>0</sub>E ⇒ [ε<sub>0</sub>] = ' + frac('As/m²', 'V/m') + ' = ' + frac('As', 'Vm') + '.');
    }
  };

  MC.einheit_D = {
    title: 'Einheit der Verschiebungsdichte',
    gen: function (rng) {
      return makeMC(rng, 'Welche Einheit hat die elektrische Verschiebungsdichte (Flussdichte) D?',
        'As/m²', ['V/m', 'As/m', 'As/(Vm)'],
        '∮D·dA = Q ⇒ [D] = As/m².');
    }
  };

  // --- "Wie ändert sich X?" (parametrisiert) ---
  MC.faktor_coulomb_abstand = {
    title: 'Coulomb-Kraft bei geändertem Abstand',
    gen: function (rng) {
      var n = rng.pick([2, 3, 4, 5]);
      var bigger = rng.next() < 0.5;
      var text = 'Der Abstand zweier Punktladungen wird ' + (bigger ? 'auf das ' + n + '-fache vergrößert' : 'auf ' + frac('1', n) + ' verkleinert') +
        '. Wie ändert sich der Betrag der Coulomb-Kraft?';
      var correct = bigger ? factorText(1, n * n) : factorText(n * n, 1);
      var wrongs = bigger
        ? [factorText(1, n), factorText(n, 1), factorText(n * n, 1)]
        : [factorText(n, 1), factorText(1, n), factorText(1, n * n)];
      var q = makeMC(rng, text, correct, wrongs, 'F ∝ ' + frac('1', 'r²') + ': Faktor ' + n + ' im Abstand ergibt Faktor ' + (n * n) + ' in der Kraft (umgekehrt).');
      q.figure = Fig.chargesChange({ len: bigger ? 60 : 60 * n, label: bigger ? 'r' : n + 'r' }, { len: bigger ? 60 * n : 60, label: bigger ? n + 'r' : 'r' });
      return q;
    }
  };

  MC.faktor_platte_abstand = {
    title: 'Kapazität bei geändertem Plattenabstand',
    gen: function (rng) {
      var n = rng.pick([2, 3, 4, 5]);
      var text = 'Der Plattenabstand eines Plattenkondensators wird auf das ' + n + '-fache vergrößert. Wie ändert sich die Kapazität?';
      var q = makeMC(rng, text, factorText(1, n), [factorText(n, 1), factorText(1, n * n), factorText(1, 1)],
        'C = ' + frac('εA', 'd') + ' ⇒ C ∝ ' + frac('1', 'd') + '.');
      q.figure = Fig.capChange({ gap: 24, dimLabel: 'd', title: 'vorher' }, { gap: 24 * n, dimLabel: n + 'd', title: 'nachher' });
      return q;
    }
  };

  // SKRIPT-CHECK (Energie)
  MC.faktor_energie_abgeklemmt = {
    title: 'Energie, abgeklemmt, Abstand ändern',
    gen: function (rng) {
      var n = rng.pick([2, 3, 4, 5]);
      var text = 'Ein geladener Plattenkondensator wird von der Quelle getrennt (abgeklemmt). Danach wird der Plattenabstand auf das ' + n +
        '-fache vergrößert. Wie ändert sich die gespeicherte Energie?';
      var q = makeMC(rng, text, factorText(n, 1), [factorText(1, n), factorText(n * n, 1), factorText(1, 1)],
        'Q bleibt fest, C sinkt auf ' + frac('1', n) + '. W = ' + frac('Q²', '2C') + ' ⇒ W wird ' + n + '-mal so groß. Die Differenz ist die beim Auseinanderziehen hineingesteckte Arbeit.');
      q.figure = Fig.capChange({ gap: 24, dimLabel: 'd', source: 'abgeklemmt', title: 'vorher' }, { gap: 24 * n, dimLabel: n + 'd', source: 'abgeklemmt', title: 'nachher' }, 'von der Quelle getrennt: Q bleibt fest');
      return q;
    }
  };

  // --- Konzepte ---
  MC.faraday = {
    title: 'Faraday-Käfig',
    gen: function (rng) {
      var q = makeMC(rng, 'Ein geschlossener, ungeladener Metallkasten steht im Feld einer äußeren Punktladung. Wie groß ist die Feldstärke im (ladungsfreien) Hohlraum im Inneren?',
        'E = 0', ['E ist genauso groß wie ohne Kasten', 'E ist halb so groß wie ohne Kasten', 'E ≠ 0, aber nur parallel zu den Wänden'],
        'Influenz: Die Ladungen im Metall verschieben sich so, dass das Feld im Leiter und im ladungsfreien Hohlraum verschwindet (Faraday-Käfig).');
      q.figure = Fig.faradayFig();
      return q;
    }
  };

  MC.influenz = {
    title: 'Influenz',
    gen: function (rng) {
      var sign = rng.pick(['positive', 'negative']);
      var q = makeMC(rng, 'Eine ungeladene, isoliert aufgestellte Metallkugel wird in die Nähe einer ' + sign + 'n Punktladung gebracht. Was passiert?',
        'Die Kugel wird angezogen.', ['Die Kugel wird abgestoßen.', 'Es wirkt keine Kraft, da die Kugel ungeladen ist.', 'Die Kugel wird nur angezogen, wenn sie geerdet ist.'],
        'Influenz: Auf der zugewandten Seite sammelt sich Ladung mit entgegengesetztem Vorzeichen. Sie ist näher an der Punktladung, daher überwiegt die Anziehung (unabhängig vom Vorzeichen der Punktladung).');
      q.figure = Fig.influenzFig(sign === 'positive');
      return q;
    }
  };

  MC.phi_null = {
    title: 'φ = 0 heißt nicht E = 0',
    gen: function (rng) {
      var q = makeMC(rng, 'Zwei Punktladungen +Q und −Q haben den Abstand d. Im Mittelpunkt zwischen ihnen ist das Potential φ = 0 (Bezug φ(∞) = 0). Was gilt dort für die Feldstärke?',
        'E ≠ 0, E zeigt von +Q nach −Q', ['E = 0, weil φ = 0 ist', 'E = 0, weil sich die beiden Felder aufheben', 'E ≠ 0, E zeigt von −Q nach +Q'],
        'Aus φ = 0 folgt nichts über E (E hängt von der Änderung von φ ab). Beide Teilfelder zeigen in der Mitte von +Q weg und auf −Q zu, sie addieren sich.');
      q.figure = Fig.dipoleFig();
      return q;
    }
  };

  // SKRIPT-CHECK (Grenzfläche)
  MC.schicht_reihe_stetig = {
    title: 'Grenzfläche quer zum Feld',
    gen: function (rng) {
      var q = makeMC(rng, 'In einem Plattenkondensator liegen zwei Dielektrika als Schichten übereinander, das Feld geht senkrecht DURCH die Grenzfläche (Schichtung in Reihe, keine freie Flächenladung). Welche Größe ist an der Grenzfläche stetig?',
        'die Verschiebungsdichte D', ['die Feldstärke E', 'sowohl E als auch D', 'weder E noch D'],
        'Normalkomponente von D ist stetig (Gauß). Dann gilt E = D/ε, im Material mit größerem ε ist E kleiner.');
      q.figure = Fig.layers('reihe', 'ε_1', 'ε_2');
      return q;
    }
  };

  // Faktor-MC: richtiger Faktor und Kandidaten jeweils als [Zähler, Nenner].
  // Kandidaten, die denselben Text ergeben wie die richtige Antwort (oder doppelt sind), fallen weg.
  function factorMC(rng, text, correct, candidates, explanation) {
    var c = factorText(correct[0], correct[1]);
    var wrongs = [];
    for (var i = 0; i < candidates.length; i++) {
      var t = factorText(candidates[i][0], candidates[i][1]);
      if (t !== c && wrongs.indexOf(t) < 0) wrongs.push(t);
    }
    return makeMC(rng, text, c, wrongs.slice(0, 3), explanation);
  }

  // --- weitere Einheiten ---
  MC.einheit_E = {
    title: 'Einheit der Feldstärke',
    gen: function (rng) {
      return makeMC(rng, 'Welche Einheit hat die elektrische Feldstärke E?',
        'V/m', ['V·m', 'As/m²', 'Vs/m'],
        'E = ' + frac('U', 'd') + ' ⇒ [E] = V/m (gleichwertig N/As, da F = qE).');
    }
  };

  MC.einheit_w = {
    title: 'Einheit der Energiedichte',
    gen: function (rng) {
      return makeMC(rng, 'Welche Einheit hat die Energiedichte w des elektrischen Feldes?',
        'J/m³ (= Ws/m³)', ['J/m²', 'W/m³', 'V/m³'],
        'w = ½εE² ⇒ ' + frac('As', 'Vm') + ' · ' + frac('V²', 'm²') + ' = ' + frac('VAs', 'm³') + ' = ' + frac('J', 'm³') + '.');
    }
  };

  // --- weitere "Wie ändert sich X?" (parametrisiert) ---
  // SKRIPT-CHECK (Energie)
  MC.faktor_energie_quelle = {
    title: 'Energie an der Quelle, Abstand ändern',
    gen: function (rng) {
      var n = rng.pick([2, 3, 4, 5]);
      var q = factorMC(rng, 'Ein Plattenkondensator bleibt an einer Spannungsquelle angeschlossen. Der Plattenabstand wird auf das ' + n +
        '-fache vergrößert. Wie ändert sich die gespeicherte Energie?',
        [1, n], [[n, 1], [1, n * n], [1, 1], [n * n, 1]],
        'U bleibt fest, C sinkt auf ' + frac('1', n) + '. W = ½CU² ⇒ W sinkt auf ' + frac('1', n) + '.');
      q.figure = Fig.capChange({ gap: 24, dimLabel: 'd', source: 'quelle', uLabel: 'U', title: 'vorher' }, { gap: 24 * n, dimLabel: n + 'd', source: 'quelle', uLabel: 'U', title: 'nachher' }, 'an der Quelle: U bleibt fest');
      return q;
    }
  };

  MC.faktor_feld_punkt = {
    title: 'Feldstärke einer Punktladung, Q und r ändern',
    gen: function (rng) {
      var a = rng.pick([2, 3, 4]);
      var b = rng.pick([2, 3]);
      var q = factorMC(rng, 'Die Ladung einer Punktladung wird ' + a + '-mal so groß, gleichzeitig wird der Abstand zum Aufpunkt ' + b +
        '-mal so groß. Wie ändert sich der Betrag der Feldstärke im Aufpunkt?',
        [a, b * b], [[a, b], [a * b * b, 1], [b * b, a], [a * a, b], [a, b * b * b]],
        'E = ' + frac('Q', '4πεr²') + ' ⇒ E ∝ ' + frac('Q', 'r²') + ', also Faktor ' + frac(a, b * b) + '.');
      q.figure = Fig.pointChange('Q', 'r', a + 'Q', b + 'r', 70, 70 * b);
      return q;
    }
  };

  MC.faktor_linie_abstand = {
    title: 'Feld einer Linienladung, Abstand ändern',
    gen: function (rng) {
      var n = rng.pick([2, 3, 4, 5]);
      var q = factorMC(rng, 'Der Abstand zu einer langen Linienladung wird auf das ' + n + '-fache vergrößert. Wie ändert sich der Betrag der Feldstärke?',
        [1, n], [[1, n * n], [n, 1], [1, 1]],
        'Gauß mit Zylindermantel 2πρl: E = ' + frac('λ', '2περ') + ' ⇒ E ∝ ' + frac('1', 'ρ') + ' (nicht ' + frac('1', 'ρ²') + ' wie bei der Punktladung).');
      q.figure = Fig.lineChange(n);
      return q;
    }
  };

  MC.faktor_diel_abgeklemmt_U = {
    title: 'Dielektrikum einschieben, abgeklemmt: Spannung',
    gen: function (rng) {
      var e = rng.pick([2, 3, 4, 5, 6]);
      var q = factorMC(rng, 'Ein geladener Luft-Plattenkondensator ist von der Quelle getrennt. Er wird vollständig mit einem Dielektrikum (ε<sub>r</sub> = ' + e +
        ') gefüllt. Wie ändert sich die Spannung zwischen den Platten?',
        [1, e], [[e, 1], [1, 1], [1, e * e]],
        'Q bleibt fest, C wird ' + e + '-mal so groß. U = ' + frac('Q', 'C') + ' sinkt auf ' + frac('1', e) + '.');
      q.figure = Fig.capChange({ gap: 50, source: 'abgeklemmt', title: 'Luft' }, { gap: 50, diel: true, dielLabel: 'ε_r = ' + e, source: 'abgeklemmt', title: 'gefüllt' }, 'von der Quelle getrennt: Q bleibt fest');
      return q;
    }
  };

  MC.faktor_diel_quelle_Q = {
    title: 'Dielektrikum einschieben, an der Quelle: Ladung',
    gen: function (rng) {
      var e = rng.pick([2, 3, 4, 5, 6]);
      var q = factorMC(rng, 'Ein Luft-Plattenkondensator bleibt an einer Spannungsquelle angeschlossen und wird vollständig mit einem Dielektrikum (ε<sub>r</sub> = ' + e +
        ') gefüllt. Wie ändert sich die Ladung auf den Platten?',
        [e, 1], [[1, e], [1, 1], [e * e, 1]],
        'U bleibt fest, C wird ' + e + '-mal so groß. Q = CU wird ' + e + '-mal so groß (die Quelle liefert Ladung nach).');
      q.figure = Fig.capChange({ gap: 50, source: 'quelle', uLabel: 'U', title: 'Luft' }, { gap: 50, diel: true, dielLabel: 'ε_r = ' + e, source: 'quelle', uLabel: 'U', title: 'gefüllt' }, 'an der Quelle: U bleibt fest');
      return q;
    }
  };

  // SKRIPT-CHECK (Energie)
  MC.faktor_diel_abgeklemmt_W = {
    title: 'Dielektrikum einschieben, abgeklemmt: Energie',
    gen: function (rng) {
      var e = rng.pick([2, 3, 4, 5, 6]);
      var q = factorMC(rng, 'Ein geladener Luft-Plattenkondensator ist von der Quelle getrennt. Er wird vollständig mit einem Dielektrikum (ε<sub>r</sub> = ' + e +
        ') gefüllt. Wie ändert sich die gespeicherte Energie?',
        [1, e], [[e, 1], [1, 1], [e * e, 1]],
        'Q fest, W = ' + frac('Q²', '2C') + ' und C wird ' + e + '-mal so groß ⇒ W sinkt auf ' + frac('1', e) + '. (Das Dielektrikum wird dabei in den Kondensator hineingezogen.)');
      q.figure = Fig.capChange({ gap: 50, source: 'abgeklemmt', title: 'Luft' }, { gap: 50, diel: true, dielLabel: 'ε_r = ' + e, source: 'abgeklemmt', title: 'gefüllt' }, 'von der Quelle getrennt: Q bleibt fest');
      return q;
    }
  };

  // SKRIPT-CHECK (Energie)
  MC.faktor_energiedichte = {
    title: 'Energiedichte bei geänderter Feldstärke',
    gen: function (rng) {
      var n = rng.pick([2, 3, 4, 5]);
      return factorMC(rng, 'Die Feldstärke in einem Raumbereich (gleiches Material) wird ' + n + '-mal so groß. Wie ändert sich die Energiedichte w?',
        [n * n, 1], [[n, 1], [1, 1], [1, n], [2 * n, 1]],
        'w = ½εE² ⇒ w ∝ E².');
    }
  };

  // SKRIPT-CHECK (Kraft)
  MC.faktor_kraft_abgeklemmt = {
    title: 'Plattenkraft, abgeklemmt, Abstand ändern',
    gen: function (rng) {
      var n = rng.pick([2, 3, 4, 5]);
      var q = factorMC(rng, 'Ein geladener Plattenkondensator ist von der Quelle getrennt. Der Plattenabstand wird auf das ' + n +
        '-fache vergrößert. Wie ändert sich die Kraft zwischen den Platten?',
        [1, 1], [[1, n], [1, n * n], [n, 1]],
        'F = ' + frac('Q²', '2εA') + ' hängt nicht von d ab. Q bleibt fest ⇒ F bleibt gleich.');
      q.figure = Fig.capChange({ gap: 24, dimLabel: 'd', source: 'abgeklemmt', title: 'vorher' }, { gap: 24 * n, dimLabel: n + 'd', source: 'abgeklemmt', title: 'nachher' }, 'von der Quelle getrennt: Q bleibt fest');
      return q;
    }
  };

  // SKRIPT-CHECK (Energie)
  MC.faktor_energie_spannung = {
    title: 'Energie bei geänderter Spannung',
    gen: function (rng) {
      var n = rng.pick([2, 3, 4, 5]);
      var q = factorMC(rng, 'Die Spannung an einem Kondensator (C fest) wird ' + n + '-mal so groß. Wie ändert sich die gespeicherte Energie?',
        [n * n, 1], [[n, 1], [1, 1], [1, n * n], [2 * n, 1]],
        'W = ½CU² ⇒ W ∝ U².');
      q.figure = Fig.capChange({ gap: 40, source: 'quelle', uLabel: 'U', title: 'vorher' }, { gap: 40, source: 'quelle', uLabel: n + 'U', title: 'nachher' }, 'gleicher Kondensator, C fest');
      return q;
    }
  };

  // SKRIPT-CHECK (Energie)
  MC.faktor_energiedichte_diel = {
    title: 'Energiedichte mit Dielektrikum an der Quelle',
    gen: function (rng) {
      var e = rng.pick([2, 3, 4, 5, 6]);
      var q = factorMC(rng, 'Ein Plattenkondensator bleibt an der Quelle und wird vollständig mit einem Dielektrikum (ε<sub>r</sub> = ' + e +
        ') gefüllt. Wie ändert sich die Energiedichte w im Feldraum?',
        [e, 1], [[1, e], [1, 1], [e * e, 1]],
        'An der Quelle bleibt E = ' + frac('U', 'd') + ' fest. w = ½ε<sub>0</sub>ε<sub>r</sub>E² ⇒ w wird ' + e + '-mal so groß.');
      q.figure = Fig.capChange({ gap: 50, source: 'quelle', uLabel: 'U', title: 'Luft' }, { gap: 50, diel: true, dielLabel: 'ε_r = ' + e, source: 'quelle', uLabel: 'U', title: 'gefüllt' }, 'an der Quelle: U bleibt fest');
      return q;
    }
  };

  MC.gauss_fluss_radius = {
    title: 'Gauß: Fluss bei größerer Hüllfläche',
    gen: function (rng) {
      var n = rng.pick([2, 3, 4]);
      var q = factorMC(rng, 'Eine Punktladung sitzt im Mittelpunkt einer kugelförmigen Hüllfläche. Der Radius der Hüllfläche wird ' + n +
        '-mal so groß. Wie ändert sich der Verschiebungsfluss ∮D·dA durch die Hüllfläche?',
        [1, 1], [[n * n, 1], [1, n * n], [1, n]],
        'Gauß: ∮D·dA = Q<sub>ein</sub>. Die eingeschlossene Ladung ändert sich nicht. (D an der Oberfläche sinkt auf ' + frac('1', n * n) + ', die Fläche wächst um ' + (n * n) + '.)');
      q.figure = Fig.gaussRadiusFig(n);
      return q;
    }
  };

  // --- Zahlenwert-MC (parametrisiert) ---
  MC.reihe_parallel_wert = {
    title: 'Kondensatoren in Reihe / parallel',
    gen: function (rng) {
      var pairs = [[2, 3], [3, 6], [4, 4], [2, 8], [6, 12], [10, 15], [4, 12]];
      var pr = rng.pick(pairs);
      var a = pr[0];
      var b = pr[1];
      var series = rng.next() < 0.5;
      var s = a * b / (a + b);
      var par = a + b;
      // erster Wert = richtige Antwort; für alle Paare oben sind die vier Werte verschieden (Test prüft das)
      var vals = series ? [s, par, (a + b) / 2, a * b] : [par, s, (a + b) / 2, a * b];
      var texts = vals.map(function (v) { return fmt(v) + NB + 'nF'; });
      var q = makeMC(rng, 'Zwei Kondensatoren C<sub>1</sub> = ' + a + NB + 'nF und C<sub>2</sub> = ' + b + NB + 'nF werden ' + (series ? 'in Reihe' : 'parallel') +
        ' geschaltet. Wie groß ist die Gesamtkapazität?',
        texts[0], texts.slice(1),
        series ? 'Reihe: ' + frac('1', 'C') + ' = ' + frac('1', 'C<sub>1</sub>') + ' + ' + frac('1', 'C<sub>2</sub>') + ' ⇒ C = ' + frac('C<sub>1</sub>C<sub>2</sub>', 'C<sub>1</sub> + C<sub>2</sub>') + ', kleiner als die kleinste Einzelkapazität.'
               : 'Parallel: C = C<sub>1</sub> + C<sub>2</sub>.');
      q.figure = Fig.circuitFig(series, a + ' nF', b + ' nF');
      return q;
    }
  };

  MC.elektron_energie = {
    title: 'Energie eines beschleunigten Elektrons',
    gen: function (rng) {
      var U = rng.pick([100, 200, 500, 1000, 2000, 5000]);
      var W = Phys.E_CHARGE * U;
      var t = function (v) { return fmt(v) + NB + 'J'; };
      var q = makeMC(rng, 'Ein Elektron startet aus der Ruhe und durchläuft die Spannung U = ' + fmt(U) + NB + 'V. Welche kinetische Energie hat es danach?',
        t(W), [t(W * 1000), t(Phys.E_CHARGE / U), t(W / 2)],
        'W = q·U = e·U = 1,602·10<sup>−19</sup> As · ' + fmt(U) + ' V.');
      q.figure = Fig.electronFig(fmt(U) + ' V');
      return q;
    }
  };

  // --- weitere Konzeptfragen ---
  // SKRIPT-CHECK (Grenzfläche)
  MC.schicht_parallel_stetig = {
    title: 'Grenzfläche entlang des Feldes',
    gen: function (rng) {
      var q = makeMC(rng, 'In einem Plattenkondensator füllen zwei Dielektrika jeweils einen Teil der Plattenfläche über die ganze Dicke aus; die Grenzfläche verläuft ENTLANG der Feldlinien (Schichtung parallel). Welche Größe ist an der Grenzfläche stetig?',
        'die Feldstärke E', ['die Verschiebungsdichte D', 'sowohl E als auch D', 'weder E noch D'],
        'Tangentialkomponente von E ist stetig. Beide Teile liegen an derselben Spannung, E = ' + frac('U', 'd') + '; D = εE ist im Material mit größerem ε größer.');
      q.figure = Fig.layers('parallel', 'ε_1', 'ε_2');
      return q;
    }
  };

  // SKRIPT-CHECK (Grenzfläche)
  MC.schicht_reihe_feld = {
    title: 'Schichtung in Reihe: wo ist E größer?',
    gen: function (rng) {
      var e = rng.pick([2, 3, 4, 5, 6]);
      var q = makeMC(rng, 'Ein Plattenkondensator enthält zwei Schichten parallel zu den Platten: Luft und ein Dielektrikum mit ε<sub>r</sub> = ' + e + '. Wo ist die Feldstärke größer?',
        'In der Luft, dort ist E ' + e + '-mal so groß wie im Dielektrikum',
        ['Im Dielektrikum, dort ist E ' + e + '-mal so groß wie in der Luft', 'In beiden Schichten ist E gleich groß', 'In der Luft, dort ist E ' + (e * e) + '-mal so groß wie im Dielektrikum'],
        'D ist stetig, E = ' + frac('D', 'ε<sub>0</sub>ε<sub>r</sub>') + ' ⇒ ' + frac('E<sub>Luft</sub>', 'E<sub>Diel</sub>') + ' = ε<sub>r</sub>.');
      q.figure = Fig.layers('reihe', 'Luft', 'ε_r = ' + e);
      return q;
    }
  };

  MC.reihe_kleiner = {
    title: 'Reihenschaltung von Kondensatoren',
    gen: function (rng) {
      return makeMC(rng, 'Mehrere Kondensatoren werden in Reihe geschaltet. Was gilt für die Gesamtkapazität?',
        'Sie ist kleiner als die kleinste Einzelkapazität.', ['Sie ist größer als die größte Einzelkapazität.', 'Sie ist gleich der Summe der Einzelkapazitäten.', 'Sie liegt immer zwischen kleinster und größter Einzelkapazität.'],
        frac('1', 'C') + ' = Σ ' + frac('1', 'C<sub>i</sub>') + ': Jeder Summand allein ist schon ≤ ' + frac('1', 'C') + ', also C ≤ C<sub>i</sub> für alle i. Alle Kondensatoren tragen dieselbe Ladung Q.');
    }
  };

  MC.gauss_aussen = {
    title: 'Gauß: Ladung außerhalb der Hüllfläche',
    gen: function (rng) {
      var q = makeMC(rng, 'Eine Punktladung liegt AUSSERHALB einer geschlossenen Hüllfläche. Wie groß ist der Gesamtfluss ∮D·dA durch die Hüllfläche?',
        'null', ['gleich der Ladung Q', 'Q/2', 'Er hängt von der Form der Hüllfläche ab.'],
        'Gauß: ∮D·dA = Q<sub>ein</sub> = 0. Was auf einer Seite hineingeht, geht auf der anderen wieder hinaus.');
      q.figure = Fig.gaussOutsideFig();
      return q;
    }
  };

  MC.hohlkugel_innen = {
    title: 'Geladene leitende Hohlkugel',
    gen: function (rng) {
      var q = makeMC(rng, 'Eine leitende Hohlkugel trägt die Ladung Q, im Inneren ist keine Ladung. Was gilt im Hohlraum?',
        'E = 0, φ ist konstant (aber nicht null)', ['E = 0 und φ = 0', 'E ist konstant und ungleich null', 'E nimmt zur Mitte hin zu'],
        'Gauß mit Kugel im Innern: Q<sub>ein</sub> = 0 ⇒ E = 0. Wo E = 0 ist, ist φ konstant, und zwar gleich dem Potential der Kugeloberfläche ' + frac('Q', '4πεR') + '.');
      q.figure = Fig.hollowFig();
      return q;
    }
  };

  MC.kugel_innen_r = {
    title: 'Homogen geladene Kugel: Feld innen',
    gen: function (rng) {
      var q = makeMC(rng, 'Eine Kugel ist homogen mit der Raumladungsdichte ϱ geladen. Wie hängt der Betrag der Feldstärke im INNEREN vom Abstand r zum Mittelpunkt ab?',
        'E ∝ r', ['E ∝ ' + frac('1', 'r²'), 'E ist konstant', 'E ∝ ' + frac('1', 'r')],
        'Eingeschlossene Ladung ∝ r³, Hüllfläche ∝ r² ⇒ E = ' + frac('ϱr', '3ε') + '. Außen gilt E ∝ ' + frac('1', 'r²') + '.');
      q.figure = Fig.sphereInsideFig();
      return q;
    }
  };

  // SKRIPT-CHECK (Grenzfläche, Kraft): Richtung der Grenzflächenkraft
  MC.grenzflaechenkraft = {
    title: 'Kraft auf eine Grenzfläche',
    gen: function (rng) {
      var q = makeMC(rng, 'An der Grenzfläche zwischen zwei Dielektrika mit ε<sub>1</sub> > ε<sub>2</sub> wirkt im elektrischen Feld eine Kraft. In welche Richtung zeigt sie?',
        'in Richtung des Mediums mit dem kleineren ε (ε<sub>2</sub>)', ['in Richtung des Mediums mit dem größeren ε (ε<sub>1</sub>)', 'Es wirkt keine Kraft, da keine freie Ladung vorhanden ist.', 'immer parallel zur Grenzfläche'],
        'Die Grenzfläche wird so verschoben, dass das Medium mit größerem ε mehr Raum einnimmt. Deshalb wird ein Dielektrikum in den Kondensator hineingezogen.');
      q.figure = Fig.interfaceFig();
      return q;
    }
  };

  MC.feldlinien_leiter = {
    title: 'Feldlinien an Leiteroberflächen',
    gen: function (rng) {
      return makeMC(rng, 'Unter welchem Winkel treffen elektrische Feldlinien im statischen Fall auf die Oberfläche eines Leiters?',
        'senkrecht', ['tangential', 'unter 45°', 'abhängig von der Ladung des Leiters'],
        'Eine Tangentialkomponente würde Ladungen auf der Oberfläche verschieben. Im Gleichgewicht ist die Oberfläche eine Äquipotentialfläche, E steht senkrecht darauf.');
    }
  };

  MC.aequipotential_arbeit = {
    title: 'Arbeit auf einer Äquipotentialfläche',
    gen: function (rng) {
      var q = makeMC(rng, 'Eine Ladung q wird entlang einer Äquipotentialfläche von A nach B verschoben. Wie groß ist die dabei vom Feld verrichtete Arbeit?',
        'W = 0', ['W = q·E·s', 'W = q·φ<sub>A</sub>', 'abhängig vom Weg'],
        'W = q·(φ<sub>A</sub> − φ<sub>B</sub>) = 0, da φ<sub>A</sub> = φ<sub>B</sub>.');
      q.figure = Fig.equipotentialFig();
      return q;
    }
  };

  MC.e_richtung_phi = {
    title: 'Richtung von E und Potential',
    gen: function (rng) {
      return makeMC(rng, 'In welche Richtung zeigt die elektrische Feldstärke bezogen auf das Potential?',
        'in Richtung des stärksten Potentialabfalls', ['in Richtung des stärksten Potentialanstiegs', 'entlang der Äquipotentialflächen', 'immer zur nächsten negativen Ladung, unabhängig von φ'],
        'E = −grad φ: E zeigt dorthin, wo φ am schnellsten abnimmt, und steht senkrecht auf den Äquipotentialflächen.');
    }
  };

  MC.kapazitaet_abhaengig = {
    title: 'Wovon hängt die Kapazität ab?',
    gen: function (rng) {
      return makeMC(rng, 'Wovon hängt die Kapazität eines Plattenkondensators NICHT ab?',
        'von der angelegten Spannung', ['von der Plattenfläche', 'vom Plattenabstand', 'vom Dielektrikum zwischen den Platten'],
        'C = ' + frac('εA', 'd') + ' hängt nur von Geometrie und Material ab. Bei doppelter Spannung verdoppelt sich die Ladung, C bleibt gleich.');
    }
  };

  // =====================================================================
  //  MC aus den Datenbanken (statements.js): Wahr/Falsch, Kombination,
  //  Dimensionsprobe, Einheiten, Umrechnung, Faktoren aus Formeln
  // =====================================================================

  // Zehnerpotenz als Text: pow10Text(3, -4, 'm²') -> "3·10⁻⁴ m²"
  function pow10Text(a, e, unit) {
    var num = e === 0 ? String(a) : a + '·10<sup>' + (e < 0 ? '−' + (-e) : e) + '</sup>';
    return num + (unit ? NB + unit : '');
  }

  // Dimension [kg, m, s, A] als Einheitentext "kg·m/(A·s³)"
  function dimText(d) {
    var names = ['kg', 'm', 's', 'A'];
    var SUP = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶' };
    var up = [], down = [];
    for (var i = 0; i < 4; i++) {
      if (d[i] === 0) continue;
      var p = Math.abs(d[i]);
      var t = names[i] + (p > 1 ? SUP[p] || '^' + p : '');
      if (d[i] > 0) up.push(t); else down.push(t);
    }
    var top = up.length ? up.join('·') : '1';
    if (!down.length) return top;
    return top + '/' + (down.length > 1 ? '(' + down.join('·') + ')' : down[0]);
  }

  // Aussagen eines Themas mit gegebenem Wahrheitswert
  function statementsOf(thema, wahr) {
    return St.STATEMENTS.filter(function (s) { return s.thema === thema && s.wahr === wahr; });
  }

  // Erklärung zu einer Liste von Aussagen: jede mit "wahr/falsch" und Begründung
  function statementExplanation(list, numbered) {
    return '<ul class="stmt-expl">' + list.map(function (s, i) {
      return '<li>' + (numbered ? '(' + (i + 1) + ') ' : '') + '<b>' + (s.wahr ? 'wahr' : 'falsch') + ':</b> ' + s.text +
        ' <span class="muted">→ ' + s.erklaerung + '</span></li>';
    }).join('') + '</ul>';
  }

  // "Welche Aussage ist falsch / wahr?" aus einer Themengruppe.
  // Die Abweichende (die gesuchte) und die drei anderen kommen bevorzugt aus demselben Thema.
  function statementMC(rng, group, askFalse) {
    var themes = St.GROUPS[group];
    var thema = rng.pick(themes);
    var odd = rng.pick(statementsOf(thema, !askFalse));     // die gesuchte Aussage
    var pool;
    if (rng.next() < 0.75) {
      pool = statementsOf(thema, askFalse);                  // gleiches Thema
    } else {
      pool = [];                                             // gemischt aus der Gruppe
      themes.forEach(function (t) { pool = pool.concat(statementsOf(t, askFalse)); });
    }
    var others = rng.shuffle(pool.slice()).slice(0, 3);
    var q = makeMC(rng, 'Welche der folgenden Aussagen ist <b>' + (askFalse ? 'falsch' : 'wahr') + '</b>?',
      odd.text, others.map(function (s) { return s.text; }),
      statementExplanation([odd].concat(others), false));
    q.statementIds = [odd.id].concat(others.map(function (s) { return s.id; }));
    return q;
  }

  MC.aussage_falsch_A = {
    title: 'Welche Aussage ist falsch? (Leiter, Feld, Potential, Gauß)', cat: 'wahrfalsch',
    gen: function (rng) { return statementMC(rng, 'A', true); }
  };
  MC.aussage_wahr_A = {
    title: 'Welche Aussage ist wahr? (Leiter, Feld, Potential, Gauß)', cat: 'wahrfalsch',
    gen: function (rng) { return statementMC(rng, 'A', false); }
  };
  MC.aussage_falsch_B = {
    title: 'Welche Aussage ist falsch? (Kondensator, Dielektrikum, Energie, Einheiten)', cat: 'wahrfalsch',
    gen: function (rng) { return statementMC(rng, 'B', true); }
  };
  MC.aussage_wahr_B = {
    title: 'Welche Aussage ist wahr? (Kondensator, Dielektrikum, Energie, Einheiten)', cat: 'wahrfalsch',
    gen: function (rng) { return statementMC(rng, 'B', false); }
  };

  // Teilmenge der Nummern als Antworttext: [] -> "keine", alle -> "alle", [2] -> "nur 2", [1,3] -> "nur 1 und 3"
  function subsetText(nums, k) {
    if (nums.length === 0) return 'keine';
    if (nums.length === k) return 'alle';
    if (nums.length === 1) return 'nur ' + nums[0];
    return 'nur ' + nums.slice(0, -1).join(', ') + ' und ' + nums[nums.length - 1];
  }

  // Kombinationsfrage: 3 oder 4 nummerierte Aussagen eines Themas, "Welche sind richtig?"
  // Die richtige Kombination wird aus den Wahrheitswerten berechnet.
  MC.aussage_kombi = {
    title: 'Kombinationsfrage: welche Aussagen sind richtig?', cat: 'wahrfalsch',
    gen: function (rng) {
      var thema = rng.pick(St.THEMES);
      var k = rng.pick([3, 4]);
      var list = rng.shuffle(St.STATEMENTS.filter(function (s) { return s.thema === thema; })).slice(0, k);
      // Bitmaske der wahren Aussagen (Bit i = Aussage i+1)
      var mask = 0;
      for (var i = 0; i < k; i++) if (list[i].wahr) mask |= (1 << i);
      function maskNums(m) {
        var nums = [];
        for (var j = 0; j < k; j++) if (m & (1 << j)) nums.push(j + 1);
        return nums;
      }
      function bits(m) { var c = 0; while (m) { c += m & 1; m >>= 1; } return c; }
      // falsche Kombinationen: zuerst die "nahen" (eine Aussage anders bewertet)
      var others = [];
      for (var m = 0; m < (1 << k); m++) if (m !== mask) others.push({ m: m, dist: bits(m ^ mask), r: rng.next() });
      others.sort(function (a, b) { return a.dist - b.dist || a.r - b.r; });
      var wrongs = others.slice(0, 3).map(function (o) { return subsetText(maskNums(o.m), k); });
      var text = 'Welche der folgenden Aussagen sind <b>richtig</b>?<ol class="stmts">' +
        list.map(function (s) { return '<li>' + s.text + '</li>'; }).join('') + '</ol>';
      var q = makeMC(rng, text, subsetText(maskNums(mask), k), wrongs, statementExplanation(list, true));
      q.statementIds = list.map(function (s) { return s.id; });
      return q;
    }
  };

  // Dimensionsprobe
  MC.dimension = {
    title: 'Dimensionsprobe: welche Formel kann (nicht) stimmen?', cat: 'einheit',
    gen: function (rng) {
      var F = St.FORMULAS;
      var lhsUnit = function (f) { return dimText(St.DIM[f.lhs]); };
      if (rng.next() < 0.5) {
        // eine richtige Formel und ihre drei Fehlervarianten: welche kann stimmen?
        var f = rng.pick(F);
        var expl = 'Einheitenprobe: Links steht ' + dimText(St.DIM[f.lhs]) + '. ' +
          f.wrong.map(function (w) { return w.html + ' ergibt ' + dimText(St.formulaDim(w.f)); }).join('; ') + '.';
        return makeMC(rng, 'Welche der folgenden Formeln für die ' + f.name + ' kann von den Einheiten her stimmen?',
          f.html, f.wrong.map(function (w) { return w.html; }), expl);
      }
      // drei richtige Formeln verschiedener Größen und eine falsche: welche kann NICHT stimmen?
      var picked = rng.shuffle(F.slice()).slice(0, 4);
      var bad = rng.pick(picked[0].wrong);
      var okOnes = picked.slice(1).map(function (f) { return f.html; });
      return makeMC(rng, 'Welche der folgenden Formeln kann von den Einheiten her <b>nicht</b> stimmen? (ε = ε<sub>0</sub>ε<sub>r</sub>)',
        bad.html, okOnes,
        'Rechts ergibt sich ' + dimText(St.formulaDim(bad.f)) + ', links müsste ' + lhsUnit(picked[0]) + ' stehen. Richtig wäre ' + picked[0].html + '.');
    }
  };

  // Einträge der Einheitenbank mit paarweise verschiedener Dimension (ohne die Zielgröße)
  function distinctUnitEntries(rng, target, allowDimensionless) {
    var seen = [JSON.stringify(target.dim)];
    var out = [];
    var pool = rng.shuffle(St.UNIT_BANK.slice());
    for (var i = 0; i < pool.length && out.length < 3; i++) {
      var key = JSON.stringify(pool[i].dim);
      if (seen.indexOf(key) >= 0) continue;
      if (!allowDimensionless && key === '[0,0,0,0]') continue;
      seen.push(key);
      out.push(pool[i]);
    }
    return out;
  }

  MC.einheit_si = {
    title: 'Einheit in SI-Basiseinheiten', cat: 'einheit',
    gen: function (rng) {
      var target = rng.pick(St.UNIT_BANK.filter(function (u) { return u.dim.join() !== '0,0,0,0'; }));
      var wrong = distinctUnitEntries(rng, target, false);
      var q = makeMC(rng, 'Wie lautet die Einheit der Größe "' + target.groesse + '" (' + target.symbol + ') in SI-Basiseinheiten (kg, m, s, A)?',
        target.si, wrong.map(function (u) { return u.si; }),
        target.groesse + ': ' + target.unit + ' = ' + target.si + '. Die anderen Antworten gehören zu ' +
        wrong.map(function (u) { return u.groesse + ' (' + u.symbol + ')'; }).join(', ') + '.');
      q.optionKinds = q.options.map(function (o, i) { return i === q.correctIndex ? null : 'einheit'; });
      return q;
    }
  };

  MC.einheit_groesse = {
    title: 'Einheit einer Größe', cat: 'einheit',
    gen: function (rng) {
      var target = rng.pick(St.UNIT_BANK);
      var wrong = distinctUnitEntries(rng, target, true);
      var q = makeMC(rng, 'Welche Einheit hat die Größe "' + target.groesse + '" (' + target.symbol + ')?',
        target.unit, wrong.map(function (u) { return u.unit; }),
        target.groesse + ': ' + target.unit + (target.si.indexOf('einheitenlos') < 0 ? ' = ' + target.si : '') + '.');
      q.optionKinds = q.options.map(function (o, i) { return i === q.correctIndex ? null : 'einheit'; });
      return q;
    }
  };

  // Umrechnung in SI: "Wie viel sind 3 cm² in m²?"
  MC.umrechnung = {
    title: 'Umrechnung in SI', cat: 'einheit',
    gen: function (rng) {
      var conv = rng.pick(St.CONVERSIONS);
      var a = rng.randInt(1, 9);
      var right = St.conversionExponent(conv);
      // je Fehlerart möglichst einen falschen Exponenten, Rest auffüllen
      var mistakes = rng.shuffle(St.conversionMistakes(conv));
      var chosen = [];
      ['flaechenfaktor', 'praefix', 'exponent'].forEach(function (kind) {
        for (var i = 0; i < mistakes.length; i++) {
          if (mistakes[i].kind === kind && chosen.indexOf(mistakes[i]) < 0) { chosen.push(mistakes[i]); return; }
        }
      });
      for (var j = 0; j < mistakes.length && chosen.length < 3; j++) if (chosen.indexOf(mistakes[j]) < 0) chosen.push(mistakes[j]);
      chosen = chosen.slice(0, 3);
      // Erklärung: je Teil "1 cm = 10⁻² m", mit Potenz der Beitrag zum Exponenten
      function sup(e) { return '10<sup>' + String(e).replace('-', '−') + '</sup>'; }
      var parts = conv.parts.map(function (p) {
        var pe = St.PREFIX[p[0]];
        var t = '1' + NB + p[0] + p[2] + ' = ' + sup(pe) + NB + p[2];
        if (p[1] === 1) return t;
        var where = p[1] < 0 ? 'im Nenner' : '';
        var pow = Math.abs(p[1]);
        return t + ', ' + (where ? where + (pow > 1 ? ' hoch ' + pow : '') : 'hoch ' + pow) + ' ⇒ Beitrag ' + sup(pe * p[1]);
      });
      var expl = '<span class="nomath">' + parts.join('; ') + (conv.parts.length > 1 ? '; Exponenten addieren: ' + sup(right) : '') + '</span>' +
        ' ⇒ ' + a + NB + conv.text + ' = <b>' + pow10Text(a, right, conv.siUnit) + '</b>.';
      var q = makeMC(rng, 'Rechnen Sie ' + a + NB + conv.text + ' in <span class="nomath">' + conv.siUnit + '</span> um.',
        pow10Text(a, right, conv.siUnit), chosen.map(function (m) { return pow10Text(a, m.exp, conv.siUnit); }), expl);
      // Fehlerart je Antwortoption (für Diagnose und SI-Drill)
      q.optionKinds = q.options.map(function (o, i) {
        if (i === q.correctIndex) return null;
        for (var k = 0; k < chosen.length; k++) if (pow10Text(a, chosen[k].exp, conv.siUnit) === o) return chosen[k].kind;
        return 'exponent';
      });
      return q;
    }
  };

  // ---------- Faktoren aus Formeln: Plattenkondensator ----------
  // Zustand eines Plattenkondensators. fixed: 'Q' (abgeklemmt) oder 'U' (an der Quelle).
  // Q0/U0 = Ladung bzw. Spannung, die fest bleibt. Alles in SI.
  // SKRIPT-CHECK (Energie, Kraft): W = ½QU, F = Q²/(2εA), w = ½εE²
  function plateState(A, d, epsR, fixed, value) {
    var C = Phys.plateCapacitance(A, d, epsR);       // C = ε₀ε_r A / d
    var Q = fixed === 'Q' ? value : C * value;        // Q = C·U
    var U = fixed === 'U' ? value : Q / C;            // U = Q/C
    var E = U / d;                                    // homogenes Feld
    return {
      C: C, Q: Q, U: U, E: E,
      D: Q / A,                                       // D = Q/A
      W: 0.5 * Q * U,                                 // W = ½QU
      F: Phys.plateForce(Q, A, epsR),                 // F = Q²/(2εA)
      w: Phys.energyDensity(E, epsR)                  // w = ½εE²
    };
  }

  // Verhältnis -> gekürzter Bruch [Zähler, Nenner] (nur für ganzzahlige Faktoren gedacht)
  function ratioToFrac(r) {
    for (var den = 1; den <= 200; den++) {
      var num = Math.round(r * den);
      if (num > 0 && Math.abs(num / den - r) < 1e-9 * Math.max(1, r)) return [num, den];
    }
    return null;
  }

  var PLATE_NAMES = {
    C: 'die Kapazität C', Q: 'die Ladung Q auf den Platten', U: 'die Spannung U zwischen den Platten',
    E: 'die Feldstärke E zwischen den Platten', D: 'die Verschiebungsdichte D', W: 'die gespeicherte Energie W',
    F: 'die Kraft F zwischen den Platten', w: 'die Energiedichte w im Feld'
  };
  var PLATE_FORMULAS = {
    C: 'C = ' + frac('εA', 'd'), Q: 'Q = CU', U: 'U = ' + frac('Q', 'C'), E: 'E = ' + frac('U', 'd'),
    D: 'D = ' + frac('Q', 'A'), W: 'W = ½QU', F: 'F = ' + frac('Q²', '2εA'), w: 'w = ½εE²'
  };

  // Faktor als kurzer Text für die Erklärung: ×4, ×1/4, unverändert
  function factorShort(fr2) {
    var g = gcd(fr2[0], fr2[1]);
    var n = fr2[0] / g, d = fr2[1] / g;
    if (n === d) return 'unverändert';
    return '×' + (d === 1 ? n : frac(n, d));
  }

  MC.faktor_platte_formel = {
    title: 'Plattenkondensator: Q fest oder U fest, d, A oder ε_r ändern', cat: 'qualitativ',
    gen: function (rng) {
      var fixed = rng.pick(['Q', 'U']);
      var change = rng.pick(['d', 'A', 'eps']);
      var n = rng.pick([2, 3, 4]);
      var up = change === 'eps' ? true : rng.next() < 0.6;      // ε_r: Füllen mit Dielektrikum (×n)
      var asked = rng.pick(['C', 'Q', 'U', 'E', 'D', 'W', 'F', 'w'].filter(function (x) {
        if (x === fixed) return false;                           // die feste Größe zu fragen wäre trivial
        if (x === 'F' && change === 'eps') return false;          // Kraft mit Dielektrikum: nicht eindeutig im Stoff
        return true;
      }));
      var f = up ? n : 1 / n;
      var A0 = 1e-2, d0 = 1e-3, e0 = 1;
      var before = plateState(A0, d0, e0, fixed, fixed === 'Q' ? 1e-8 : 100);
      var after = plateState(change === 'A' ? A0 * f : A0, change === 'd' ? d0 * f : d0, change === 'eps' ? e0 * n : e0, fixed,
        fixed === 'Q' ? 1e-8 : 100);
      var ratio = ratioToFrac(after[asked] / before[asked]);

      var how = up ? 'auf das ' + n + '-fache vergrößert' : 'auf ' + frac('1', n) + ' verkleinert';
      var changeText = change === 'd' ? 'Der Plattenabstand d wird ' + how + '.'
        : change === 'A' ? 'Die Plattenfläche A wird ' + how + '.'
        : 'Der Raum zwischen den Platten (vorher Luft) wird vollständig mit einem Dielektrikum ε<sub>r</sub> = ' + n + ' gefüllt.';
      var fixedText = fixed === 'Q' ? 'Ein geladener Plattenkondensator ist von der Quelle getrennt (Q bleibt fest).'
        : 'Ein Plattenkondensator bleibt an einer Spannungsquelle angeschlossen (U bleibt fest).';

      // alle Faktoren für die Erklärung
      var chain = ['C', 'Q', 'U', 'E', asked].filter(function (x, i, arr) { return arr.indexOf(x) === i; }).map(function (x) {
        return PLATE_FORMULAS[x] + ': ' + factorShort(ratioToFrac(after[x] / before[x]));
      }).join('; ');
      var cands = [[n, 1], [1, n], [n * n, 1], [1, n * n], [1, 1]];
      var q = factorMC(rng, fixedText + ' ' + changeText + ' Wie ändert sich ' + PLATE_NAMES[asked] + '?',
        ratio, cands, (fixed === 'Q' ? 'Q fest. ' : 'U fest. ') + chain + '.');
      if (change !== 'A') {
        var src = fixed === 'Q' ? 'abgeklemmt' : 'quelle';
        var left = { gap: 30, dimLabel: change === 'd' ? 'd' : '', source: src, uLabel: 'U', title: 'vorher' };
        var right = { gap: change === 'd' ? Math.round(30 * f) : 30, dimLabel: change === 'd' ? (up ? n + 'd' : 'd/' + n) : '', source: src, uLabel: 'U', title: 'nachher' };
        if (change === 'eps') { left.gap = right.gap = 50; right.diel = true; right.dielLabel = 'ε_r = ' + n; }
        q.figure = Fig.capChange(left, right, fixed === 'Q' ? 'von der Quelle getrennt: Q bleibt fest' : 'an der Quelle: U bleibt fest');
      }
      return q;
    }
  };

  // ---------- Faktoren aus Formeln: Punktladung / geladene Kugel ----------
  MC.faktor_punkt_formel = {
    title: 'Punktladung und Kugel: Q, r, R oder ε_r ändern', cat: 'qualitativ',
    gen: function (rng) {
      var n = rng.pick([2, 3, 4]);
      var variant = rng.pick(['punkt', 'punkt', 'kugel']);
      var cands = [[n, 1], [1, n], [n * n, 1], [1, n * n], [1, 1]];
      if (variant === 'kugel') {
        // Leitende Kugel (Radius R, Ladung Q fest): Größen an der Oberfläche und in einem festen Punkt P außen
        var asked = rng.pick(['Eo', 'phio', 'EP']);
        var R0 = 0.01, rP = 0.5, Q = 1e-9;
        function vals(R) {
          return { Eo: Phys.pointField(Q, R, 1), phio: Phys.pointPotential(Q, R, 1), EP: Phys.pointField(Q, rP, 1) };
        }
        var ratio = ratioToFrac(vals(R0 * n)[asked] / vals(R0)[asked]);
        var names = { Eo: 'die Feldstärke direkt an der Kugeloberfläche', phio: 'das Potential der Kugel (Bezug φ(∞) = 0)',
          EP: 'die Feldstärke in einem festen Punkt P weit außerhalb der Kugel' };
        return factorMC(rng, 'Eine leitende Kugel trägt die feste Ladung Q. Ihr Radius R wird auf das ' + n + '-fache vergrößert (Q bleibt gleich, P bleibt außerhalb). Wie ändert sich ' + names[asked] + '?',
          ratio, cands,
          'Außen wirkt die Kugel wie eine Punktladung: E = ' + frac('Q', '4πεr²') + ', φ = ' + frac('Q', '4πεr') + '. An der Oberfläche ist r = R, im festen Punkt P hängt nichts von R ab.');
      }
      var change = rng.pick(['Q', 'r', 'eps']);
      var askedP = rng.pick(['F', 'E', 'phi', 'D']);
      var up = change === 'eps' ? true : rng.next() < 0.6;
      var f = up ? n : 1 / n;
      function pv(Q, r, epsR) {
        return {
          F: Math.abs(Phys.coulombForce(Q, 1e-9, r, epsR)),   // Kraft auf eine Probeladung q
          E: Phys.pointField(Q, r, epsR),
          phi: Phys.pointPotential(Q, r, epsR),
          D: Q / (4 * Math.PI * r * r)                          // D = Q/(4πr²), ohne ε
        };
      }
      var b = pv(1e-9, 0.1, 1);
      var a = pv(change === 'Q' ? 1e-9 * f : 1e-9, change === 'r' ? 0.1 * f : 0.1, change === 'eps' ? n : 1);
      var ratioP = ratioToFrac(a[askedP] / b[askedP]);
      var how = up ? 'auf das ' + n + '-fache vergrößert' : 'auf ' + frac('1', n) + ' verkleinert';
      var changeText = change === 'Q' ? 'Die Ladung Q wird ' + how + '.'
        : change === 'r' ? 'Der Abstand r zum Aufpunkt wird ' + how + '.'
        : 'Der Raum um die Ladung (vorher Luft) wird mit einem Medium ε<sub>r</sub> = ' + n + ' gefüllt.';
      var namesP = { F: 'der Betrag der Kraft auf eine Probeladung q im Aufpunkt', E: 'der Betrag der Feldstärke im Aufpunkt',
        phi: 'das Potential im Aufpunkt (Bezug φ(∞) = 0)', D: 'der Betrag der Verschiebungsdichte D im Aufpunkt' };
      var formulas = { F: 'F = ' + frac('Qq', '4πεr²'), E: 'E = ' + frac('Q', '4πεr²'), phi: 'φ = ' + frac('Q', '4πεr'), D: 'D = ' + frac('Q', '4πr²') + ' (ohne ε!)' };
      return factorMC(rng, 'Eine Punktladung Q erzeugt in einem Aufpunkt im Abstand r ein Feld. ' + changeText + ' Wie ändert sich ' + namesP[askedP] + '?',
        ratioP, cands, formulas[askedP] + ' ⇒ ' + factorShort(ratioP) + '.');
    }
  };

  // =====================================================================
  //  MC mit Abbildung nach dem Muster der Altklausuren
  //  (Richtung von Kraft und Feld, Tabelle, Feldlinienbild, Rangfolge, Ersatzschaltbild)
  // =====================================================================

  // Acht Richtungen (0 = +x, dann jeweils 45° gegen den Uhrzeigersinn) als Antworttext
  var DIR_TEXT = [
    '→ in Richtung e<sub>x</sub>', '↗ in Richtung e<sub>x</sub> + e<sub>y</sub>', '↑ in Richtung e<sub>y</sub>', '↖ in Richtung −e<sub>x</sub> + e<sub>y</sub>',
    '← in Richtung −e<sub>x</sub>', '↙ in Richtung −e<sub>x</sub> − e<sub>y</sub>', '↓ in Richtung −e<sub>y</sub>', '↘ in Richtung e<sub>x</sub> − e<sub>y</sub>'
  ];

  // Richtungsindex 0..7 eines Vektors, oder −1, wenn er nicht genau auf einer der acht Richtungen liegt
  function dirIndex(vx, vy) {
    var m = Math.hypot(vx, vy);
    if (m < 1e-12) return -1;
    var ang = Math.atan2(vy, vx) / (Math.PI / 4);        // in Achteln einer Umdrehung
    var k = Math.round(ang);
    if (Math.abs(ang - k) > 1e-9) return -1;
    return ((k % 8) + 8) % 8;
  }

  // Ladung als Vielfaches von Q: 2 -> "+2Q", −1 -> "−Q"
  function qMult(n, name) {
    name = name || 'Q';
    var abs = Math.abs(n);
    return (n > 0 ? '+' : '−') + (abs === 1 ? '' : fmt(abs)) + name;
  }

  // Richtungs-MC aus richtigem Index und Kandidaten für falsche Antworten (je Index 0..7 oder 'null' für E = 0).
  // Antworten in fester Reihenfolge (nach Winkel), damit man sie leicht findet.
  function directionMC(text, correct, candidates, explanation, nullText) {
    var chosen = [correct];
    for (var i = 0; i < candidates.length && chosen.length < 4; i++) {
      if (chosen.indexOf(candidates[i]) < 0) chosen.push(candidates[i]);
    }
    chosen.sort(function (a, b) { return (a === 'null' ? 99 : a) - (b === 'null' ? 99 : b); });
    var options = chosen.map(function (k) { return k === 'null' ? nullText : DIR_TEXT[k]; });
    return { text: text, options: options, correctIndex: chosen.indexOf(correct), explanation: explanation };
  }

  // ---------- Richtung der Gesamtkraft auf eine Ladung im Raster (Portfoliotest WS 21/22) ----------
  MC.richtung_kraft = {
    title: 'Richtung der Gesamtkraft (Abbildung)', cat: 'bild',
    gen: function (rng) {
      var q, others, F, k;
      for (var tries = 0; tries < 2000; tries++) {
        q = rng.sign();
        var n = rng.next() < 0.6 ? 2 : 3;
        others = [];
        while (others.length < n) {
          var c = { x: rng.randInt(-2, 2), y: rng.randInt(-2, 2), n: rng.sign() * rng.pick([1, 1, 2, 4]) };
          if ((c.x === 0 && c.y === 0) || others.some(function (o) { return o.x === c.x && o.y === c.y; })) continue;
          others.push(c);
        }
        // Coulomb (in Einheiten k·Q·|q|/a²): F_i = q·n_i·(Ziel − Ort_i)/r³, Ziel im Ursprung
        F = { x: 0, y: 0 };
        others.forEach(function (o) {
          var r3 = Math.pow(o.x * o.x + o.y * o.y, 1.5);
          F.x += q * o.n * (-o.x) / r3;
          F.y += q * o.n * (-o.y) / r3;
        });
        k = dirIndex(F.x, F.y);
        if (k >= 0) break;
      }
      if (k < 0) throw new Error('richtung_kraft: keine passende Anordnung gefunden');
      // falsche Antworten: entgegengesetzt, ohne Vorzeichen gerechnet, Nachbarrichtungen
      var Fabs = { x: 0, y: 0 };
      others.forEach(function (o) {
        var r3 = Math.pow(o.x * o.x + o.y * o.y, 1.5);
        Fabs.x += Math.abs(o.n) * (-o.x) / r3;
        Fabs.y += Math.abs(o.n) * (-o.y) / r3;
      });
      var kAbs = dirIndex(Fabs.x, Fabs.y);
      var cands = [(k + 4) % 8];
      if (kAbs >= 0) cands.push(kAbs);
      cands = cands.concat(rng.shuffle([(k + 1) % 8, (k + 7) % 8]), [(k + 2) % 8, (k + 6) % 8]);

      var lines = others.map(function (o, i) {
        var r2 = o.x * o.x + o.y * o.y;
        var r3 = Math.pow(r2, 1.5);
        return 'Q<sub>' + (i + 1) + '</sub> = ' + qMult(o.n) + ' bei (' + aText(o.x) + ', ' + aText(o.y) + '), r² = ' + r2 + 'a²: ' +
          '<span class="vec">F</span><sub>' + (i + 1) + '</sub> = (' + fmt(q * o.n * -o.x / r3) + ' | ' + fmt(q * o.n * -o.y / r3) + ') · ' + frac('Q|q|', '4πε<sub>0</sub>a²');
      });
      var expl = 'Jede Kraft zeigt von der anderen Ladung weg (gleiche Vorzeichen) bzw. zu ihr hin (verschiedene Vorzeichen), Betrag ∝ ' + frac('|Q<sub>i</sub> q|', 'r²') + '. ' +
        lines.join('; ') + '. Summe: (' + fmt(F.x) + ' | ' + fmt(F.y) + ') ⇒ ' + DIR_TEXT[k] + '.';
      var charges = others.map(function (o, i) { return { x: o.x, y: o.y, Q: o.n, label: 'Q_' + (i + 1) + ' = ' + qMult(o.n) }; });
      charges.push({ x: 0, y: 0, Q: q, label: q > 0 ? 'q > 0' : 'q < 0' });
      var res = directionMC('Punktladungen sitzen im Vakuum auf den Gitterpunkten eines Rasters mit Gitterabstand a (siehe Abbildung). ' +
        'In welche Richtung zeigt die Gesamtkraft auf die Ladung q im Ursprung?', k, cands, expl);
      res.figure = Fig.gridFig({ xmin: -2, xmax: 2, ymin: -2, ymax: 2, s: 54, ticks: true, charges: charges });
      res.data = { q: q, others: others };
      return res;
    }
  };

  // ---------- Richtung des Feldes im Mittelpunkt von Viertelkreis-Linienladungen (Portfoliotest WS 24/25) ----------
  MC.richtung_bogen = {
    title: 'Feldrichtung im Mittelpunkt von Kreisbögen (Abbildung)', cat: 'bild',
    gen: function (rng) {
      var arcs, E, k;
      for (var tries = 0; tries < 500; tries++) {
        var n = rng.pick([1, 1, 2, 2, 3]);
        var qs = rng.shuffle([0, 1, 2, 3]).slice(0, n);
        arcs = qs.map(function (qd) { return { q: qd, sign: rng.sign() }; });
        // Viertelbogen von θ0 bis θ1 mit Ladungsdichte λ: E = λ/(4πε₀R) · (−(sin θ1 − sin θ0), cos θ1 − cos θ0)
        // (Integral über die Beiträge λR dθ/(4πε₀R²), jeweils vom Bogen zum Mittelpunkt hin gerichtet)
        E = { x: 0, y: 0 };
        arcs.forEach(function (a) {
          var t0 = a.q * Math.PI / 2, t1 = t0 + Math.PI / 2;
          E.x += a.sign * -(Math.round(Math.sin(t1)) - Math.round(Math.sin(t0)));
          E.y += a.sign * (Math.round(Math.cos(t1)) - Math.round(Math.cos(t0)));
        });
        k = dirIndex(E.x, E.y);
        var zero = E.x === 0 && E.y === 0;
        if (k >= 0 || zero) break;
      }
      var correct = (E.x === 0 && E.y === 0) ? 'null' : k;
      var cands = correct === 'null' ? rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7]) : [(k + 4) % 8, 'null', rng.pick([(k + 1) % 8, (k + 7) % 8]), (k + 2) % 8];
      var parts = arcs.map(function (a) {
        var t0 = a.q * Math.PI / 2, t1 = t0 + Math.PI / 2;
        var ex = a.sign * -(Math.round(Math.sin(t1)) - Math.round(Math.sin(t0)));
        var ey = a.sign * (Math.round(Math.cos(t1)) - Math.round(Math.cos(t0)));
        return (a.sign > 0 ? '+λ' : '−λ') + ' im ' + (a.q + 1) + '. Quadranten: (' + ex + ' | ' + ey + ')';
      });
      var expl = 'Ein Viertelbogen erzeugt im Mittelpunkt E = ' + frac('λ', '4πε<sub>0</sub>R') + '·' + integral('θ<sub>0</sub>', 'θ<sub>0</sub>+π/2') + '(−cos θ, −sin θ) dθ: ' +
        'bei +λ zeigt das Feld vom Bogen weg (zur Mitte des gegenüberliegenden Quadranten), Betrag √2·' + frac('|λ|', '4πε<sub>0</sub>R') + '. ' +
        'Beiträge in Einheiten von ' + frac('|λ|', '4πε<sub>0</sub>R') + ': ' + parts.join('; ') + '. Summe: (' + E.x + ' | ' + E.y + ') ⇒ ' +
        (correct === 'null' ? 'E = 0.' : DIR_TEXT[k] + '.');
      var res = directionMC('Linienladungen in Form von Viertelkreisbögen (Radius R, gleicher Betrag |λ|, Vorzeichen siehe Abbildung) liegen im Vakuum um den Punkt M. ' +
        'In welche Richtung zeigt die elektrische Feldstärke im Mittelpunkt M?', correct, cands, expl, 'E = 0 (die Beiträge heben sich auf)');
      res.figure = Fig.arcsFig(arcs, 'R');
      res.data = { arcs: arcs };
      return res;
    }
  };

  // ---------- Tabelle: wird kleiner / bleibt gleich / wird größer (Verständnistest 2008, Aufgabe 6) ----------
  var TREND_QTY = ['C', 'Q', 'U', 'E', 'D', 'W'];
  function trendSym(r) { return Math.abs(r - 1) < 1e-9 ? '=' : (r > 1 ? '↑' : '↓'); }
  function trendHTML(syms) {
    return '<span class="trend">' + TREND_QTY.map(function (x, i) { return '<span>' + x + ' ' + syms[i] + '</span>'; }).join('') + '</span>';
  }

  MC.trend_tabelle = {
    title: 'Tabelle: Welche Größe wird kleiner, bleibt gleich, wird größer?', cat: 'qualitativ',
    gen: function (rng) {
      var fixed = rng.pick(['U', 'Q']);
      var change = rng.pick(['diel_ein', 'diel_aus', 'd_gross', 'd_klein', 'A_gross']);
      var A0 = 1e-2, d0 = 1e-3, n = 3;
      var bA = A0, bd = d0, be = 1, aA = A0, ad = d0, ae = 1;
      if (change === 'diel_ein') ae = n;
      if (change === 'diel_aus') be = n;
      if (change === 'd_gross') ad = 2 * d0;
      if (change === 'd_klein') ad = d0 / 2;
      if (change === 'A_gross') aA = 2 * A0;
      function syms(fx) {
        var v = fx === 'Q' ? 1e-8 : 100;
        var b = plateState(bA, bd, be, fx, v), a = plateState(aA, ad, ae, fx, v);
        return TREND_QTY.map(function (x) { return trendSym(a[x] / b[x]); });
      }
      var right = syms(fixed);
      var other = syms(fixed === 'U' ? 'Q' : 'U');
      // falsche Antworten: die Tabelle für den anderen Fall, dann jeweils eine Zeile verändert
      var candidates = [other];
      TREND_QTY.forEach(function (x, i) {
        if (x === fixed) return;
        ['↑', '=', '↓'].forEach(function (sy) {
          if (sy === right[i]) return;
          var c = right.slice();
          c[i] = sy;
          candidates.push(c);
        });
      });
      var correct = trendHTML(right);
      var wrongs = [];
      var pool = [candidates[0]].concat(rng.shuffle(candidates.slice(1)));
      for (var i = 0; i < pool.length && wrongs.length < 3; i++) {
        var h = trendHTML(pool[i]);
        if (h !== correct && wrongs.indexOf(h) < 0) wrongs.push(h);
      }
      var changeText = {
        diel_ein: 'Zwischen die Platten (vorher Luft) wird ein Dielektrikum mit ε<sub>r</sub> > 1 geschoben, das den Raum ganz ausfüllt.',
        diel_aus: 'Das Dielektrikum (ε<sub>r</sub> > 1), das den Raum zwischen den Platten ausfüllt, wird herausgezogen.',
        d_gross: 'Der Plattenabstand d wird vergrößert.',
        d_klein: 'Der Plattenabstand d wird verkleinert.',
        A_gross: 'Die Plattenfläche A wird vergrößert (gleicher Abstand).'
      }[change];
      var fixedText = fixed === 'U' ? 'Ein Plattenkondensator bleibt an einer Spannungsquelle angeschlossen (U konstant).' : 'Ein geladener Plattenkondensator ist von der Quelle getrennt (Q konstant).';
      var q = makeMC(rng, fixedText + ' ' + changeText + ' Welche Zeile gibt richtig an, wie sich Kapazität C, Ladung Q, Spannung U, Feldstärke E, Flussdichte D und Energie W ändern? ' +
        '(↑ wird größer, = bleibt gleich, ↓ wird kleiner)', correct, wrongs, '');
      // Erklärung: Formeln und die richtige Zeile als Text
      q.explanation = (fixed === 'U' ? 'U fest: E = ' + frac('U', 'd') + ', Q = CU, D = εE, W = ½CU².' : 'Q fest: D = ' + frac('Q', 'A') + ', U = ' + frac('Q', 'C') + ', E = ' + frac('U', 'd') + ', W = ' + frac('Q²', '2C') + '.') +
        ' Mit C = ' + frac('εA', 'd') + ' folgt: ' + TREND_QTY.map(function (x, i) { return x + ' ' + right[i]; }).join(', ') + '.';
      var gapB = 60, gapA = change === 'd_gross' ? 100 : (change === 'd_klein' ? 34 : 60);
      var src = fixed === 'U' ? 'quelle' : 'abgeklemmt';
      q.figure = Fig.capChange(
        { gap: gapB, diel: be > 1, dielLabel: 'ε_r', source: src, title: 'vorher', uLabel: 'U', dimLabel: 'd' },
        { gap: gapA, diel: ae > 1, dielLabel: 'ε_r', source: src, title: change === 'A_gross' ? 'nachher (A größer)' : 'nachher', uLabel: 'U', dimLabel: change.charAt(0) === 'd' ? 'd′' : 'd' });
      q.data = { fixed: fixed, change: change, right: right };
      return q;
    }
  };

  // ---------- Feldlinienbild deuten (Portfoliotest WS 24/25) ----------
  var FELD_SIGN = { '++': 'Q<sub>1</sub> &gt; 0, Q<sub>2</sub> &gt; 0', '+-': 'Q<sub>1</sub> &gt; 0, Q<sub>2</sub> &lt; 0', '-+': 'Q<sub>1</sub> &lt; 0, Q<sub>2</sub> &gt; 0', '--': 'Q<sub>1</sub> &lt; 0, Q<sub>2</sub> &lt; 0' };
  var FELD_REL = { '>': '|Q<sub>1</sub>| &gt; |Q<sub>2</sub>|', '=': '|Q<sub>1</sub>| = |Q<sub>2</sub>|', '<': '|Q<sub>1</sub>| &lt; |Q<sub>2</sub>|' };

  MC.feldbild = {
    title: 'Feldlinienbild zweier Ladungen deuten (Abbildung)', cat: 'bild',
    gen: function (rng) {
      var m1 = rng.pick([1, 2, 3]), m2 = rng.next() < 0.25 ? m1 : rng.pick([1, 2, 3]);
      var q1 = rng.sign() * m1, q2 = rng.sign() * m2;
      var res;
      if (rng.next() < 0.6) {
        // Vorzeichen und Betragsverhältnis aus dem Bild ablesen
        var sKey = (q1 > 0 ? '+' : '-') + (q2 > 0 ? '+' : '-');
        var rKey = m1 > m2 ? '>' : (m1 < m2 ? '<' : '=');
        var label = function (s, r) { return FELD_SIGN[s] + ', ' + FELD_REL[r]; };
        var correct = label(sKey, rKey);
        // falsch: erst Antworten, die sich nur in einem Merkmal unterscheiden
        var near = [], far = [];
        Object.keys(FELD_SIGN).forEach(function (s) {
          Object.keys(FELD_REL).forEach(function (r) {
            if (s === sKey && r === rKey) return;
            ((s === sKey || r === rKey) ? near : far).push(label(s, r));
          });
        });
        var wrongs = rng.shuffle(near).slice(0, 2).concat(rng.shuffle(far).slice(0, 1));
        res = makeMC(rng, 'Die Abbildung zeigt das Feldlinienbild zweier Punktladungen Q<sub>1</sub> (links) und Q<sub>2</sub> (rechts). Die Zahl der Feldlinien ist proportional zum Betrag der Ladung. Welche Aussage passt zum Bild?',
          correct, wrongs,
          'Feldlinien beginnen bei positiven und enden bei negativen Ladungen (Pfeilrichtung). Die Zahl der Linien an einer Ladung ist proportional zu |Q|: ' +
          'hier ' + 4 * m1 + ' Linien an Q<sub>1</sub> und ' + 4 * m2 + ' an Q<sub>2</sub>' + (q1 * q2 < 0 && m1 !== m2 ? ' (die übrigen Linien der größeren Ladung laufen ins Unendliche)' : '') + '. Also: ' + correct + '.');
        res.figure = Fig.fieldLines(q1, q2, []);
        res.data = { q1: q1, q2: q2, variant: 'ladung' };
      } else {
        // |E| an zwei Punkten vergleichen: dichte Feldlinien = großes |E|
        var pts = [];
        for (var x = -2.5; x <= 2.5; x += 0.5) {
          for (var y = -1.5; y <= 1.5; y += 0.5) {
            if (Math.hypot(x + 1, y) < 0.45 || Math.hypot(x - 1, y) < 0.45) continue;
            pts.push({ x: x, y: y });
          }
        }
        var Emag = function (P) {
          var e1 = Phys.pointFieldVec(q1, -1, 0, P.x, P.y), e2 = Phys.pointFieldVec(q2, 1, 0, P.x, P.y);
          return Math.hypot(e1.x + e2.x, e1.y + e2.y);
        };
        var A, B, EA, EB;
        do {
          A = rng.pick(pts);
          B = rng.pick(pts);
          EA = Emag(A);
          EB = Emag(B);
        } while (Math.hypot(A.x - B.x, A.y - B.y) < 1 || Math.max(EA, EB) < 3 * Math.min(EA, EB) ||
                 Math.max(EA, EB) > 50 * Math.min(EA, EB));   // deutlich verschieden, aber kein Punkt mit E = 0
        var c2 = EA > EB ? '|E<sub>A</sub>| &gt; |E<sub>B</sub>|' : '|E<sub>A</sub>| &lt; |E<sub>B</sub>|';
        var w2 = [EA > EB ? '|E<sub>A</sub>| &lt; |E<sub>B</sub>|' : '|E<sub>A</sub>| &gt; |E<sub>B</sub>|', '|E<sub>A</sub>| = |E<sub>B</sub>|', 'Das lässt sich aus einem Feldlinienbild nicht ablesen.'];
        res = makeMC(rng, 'Die Abbildung zeigt das Feldlinienbild zweier Punktladungen mit den Punkten A und B. Wie verhalten sich die Beträge der Feldstärke in A und B?',
          c2, w2, 'Die Dichte der Feldlinien ist ein Maß für |E|: Wo die Linien enger liegen (nahe an den Ladungen), ist das Feld stärker. ' +
          'Rechnung im Modell: |E<sub>A</sub>| : |E<sub>B</sub>| ≈ ' + fmt(EA / EB) + '.');
        res.figure = Fig.fieldLines(q1, q2, [{ x: A.x, y: A.y, label: 'A' }, { x: B.x, y: B.y, label: 'B' }]);
        res.data = { q1: q1, q2: q2, variant: 'feld', A: A, B: B };
      }
      return res;
    }
  };

  // ---------- Rangfolge der Kraft in vier Anordnungen (Portfoliotest WS 24/25) ----------
  MC.rangfolge = {
    title: 'Rangfolge der Coulomb-Kraft in vier Anordnungen (Abbildung)', cat: 'bild',
    gen: function (rng) {
      var panels, mags;
      for (var tries = 0; tries < 500; tries++) {
        panels = [];
        mags = [];
        for (var i = 0; i < 4; i++) {
          var n = rng.next() < 0.5 ? 1 : 2;
          var cs = [];
          while (cs.length < n) {
            var c = { x: rng.randInt(-2, 2), y: rng.randInt(-2, 2), n: rng.sign() * rng.pick([1, 2, 3, 4]) };
            if ((c.x === 0 && c.y === 0) || cs.some(function (o) { return o.x === c.x && o.y === c.y; })) continue;
            cs.push(c);
          }
          // Kraft auf q > 0 im Ursprung in Einheiten von k·Q·q/a²
          var F = { x: 0, y: 0 };
          cs.forEach(function (o) {
            var r3 = Math.pow(o.x * o.x + o.y * o.y, 1.5);
            F.x += o.n * -o.x / r3;
            F.y += o.n * -o.y / r3;
          });
          panels.push(cs);
          mags.push(Math.hypot(F.x, F.y));
        }
        var sorted = mags.slice().sort(function (a, b) { return a - b; });
        var distinct = sorted[0] > 0.05 && sorted.every(function (v, j) { return j === 0 || v > 1.15 * sorted[j - 1]; });
        if (distinct) break;
      }
      var letters = ['A', 'B', 'C', 'D'];
      var order = [0, 1, 2, 3].sort(function (a, b) { return mags[b] - mags[a]; });    // größte zuerst
      var orderText = function (o) { return o.map(function (i) { return letters[i]; }).join(' > '); };
      var correct = orderText(order);
      var swap = function (o, i, j) { var c = o.slice(); var t = c[i]; c[i] = c[j]; c[j] = t; return c; };
      var cands = rng.shuffle([order.slice().reverse(), swap(order, 0, 1), swap(order, 1, 2), swap(order, 2, 3), swap(order, 0, 3)]);
      var wrongs = [];
      cands.forEach(function (o) {
        var t = orderText(o);
        if (t !== correct && wrongs.indexOf(t) < 0 && wrongs.length < 3) wrongs.push(t);
      });
      var expl = 'Kraft auf q im Ursprung (Coulomb, vektoriell addiert), in Einheiten von ' + frac('Qq', '4πε<sub>0</sub>a²') + ': ' +
        letters.map(function (L, i) { return '|F<sub>' + L + '</sub>| = ' + fmt(mags[i]); }).join(', ') + '. Also ' + correct + '.';
      var res = makeMC(rng, 'In den vier Anordnungen A bis D sitzt jeweils eine positive Probeladung q im Ursprung (Raster mit Abstand a, Vakuum). ' +
        'Die übrigen Ladungen sind Vielfache von Q > 0 (Werte und Orte in der Liste, Lage in der Abbildung). Ordnen Sie die Anordnungen nach dem Betrag der Gesamtkraft auf q, größte zuerst.',
        correct, wrongs, expl);
      // Ladungswerte zusätzlich als Text, damit die Abbildung klein bleiben kann
      res.text += '<br>' + letters.map(function (L, i) {
        return L + ': ' + panels[i].map(function (o) { return qMult(o.n) + ' bei (' + aText(o.x) + ', ' + aText(o.y) + ')'; }).join(', ');
      }).join('; ');
      res.figure = Fig.rankPanels(panels.map(function (cs) {
        return { charges: cs.map(function (o) { return { x: o.x, y: o.y, Q: o.n, label: '' }; }).concat([{ x: 0, y: 0, Q: 1, label: '' }]) };
      }));
      res.data = { panels: panels };
      return res;
    }
  };

  // ---------- Ersatzschaltbild eines geschichteten Kondensators wählen (Portfoliotest WS 24/25) ----------
  // Baum: Zahl = Teilkondensator, { s: [...] } = Reihe, { p: [...] } = parallel
  var ESB_LAYOUTS = {
    reihe2: { s: [1, 2] }, parallel2: { p: [1, 2] },
    oben_voll: { s: [1, { p: [2, 3] }] }, unten_voll: { s: [{ p: [1, 2] }, 3] },
    links_voll: { p: [1, { s: [2, 3] }] }, rechts_voll: { p: [{ s: [1, 2] }, 3] }
  };
  var ESB_3 = [{ s: [1, { p: [2, 3] }] }, { s: [{ p: [1, 2] }, 3] }, { p: [1, { s: [2, 3] }] }, { p: [{ s: [1, 2] }, 3] }, { s: [1, 2, 3] }, { p: [1, 2, 3] }];

  // Baum als Formel: Reihe "C₁ – C₂", parallel "C₁ ∥ C₂"
  function treeText(t) {
    if (typeof t === 'number') return 'C<sub>' + t + '</sub>';
    var parts = (t.s || t.p).map(function (x) { return typeof x === 'number' ? treeText(x) : '(' + treeText(x) + ')'; });
    return parts.join(t.s ? ' in Reihe mit ' : ' ∥ ');
  }

  MC.ersatzschaltbild = {
    title: 'Ersatzschaltbild eines geschichteten Kondensators (Abbildung)', cat: 'bild',
    gen: function (rng) {
      var layout = rng.pick(['reihe2', 'parallel2', 'oben_voll', 'unten_voll', 'links_voll', 'rechts_voll']);
      var tree = ESB_LAYOUTS[layout];
      var esb = function (t, extra) { return '<span class="esb">' + Fig.circuitTree(t) + '</span> ' + (extra || ''); };
      var res;
      var rule = 'Grenzfläche quer zum Feld (Feld geht durch die Grenzfläche): Reihenschaltung, D stetig. Grenzfläche entlang des Feldes: Parallelschaltung, E stetig. ';
      if (layout === 'reihe2' || layout === 'parallel2') {
        var opts = [
          { t: { s: [1, 2] }, x: 'D' }, { t: { s: [1, 2] }, x: 'E' }, { t: { p: [1, 2] }, x: 'E' }, { t: { p: [1, 2] }, x: 'D' }
        ];
        var right = layout === 'reihe2' ? 0 : 2;
        var html = opts.map(function (o) { return esb(o.t, 'stetig an der Grenzfläche: ' + o.x); });
        res = makeMC(rng, 'Ein Plattenkondensator ist mit zwei Dielektrika gefüllt (siehe Abbildung). Welches Ersatzschaltbild gilt, und welche Feldgröße ist an der Grenzfläche zwischen ε<sub>1</sub> und ε<sub>2</sub> stetig?',
          html[right], html.filter(function (h, i) { return i !== right; }),
          rule + 'Hier: ' + (layout === 'reihe2' ? 'Schichten übereinander, Reihe, D stetig.' : 'Bereiche nebeneinander, parallel, E stetig.'));
      } else {
        var correctText = treeText(tree);
        var others = rng.shuffle(ESB_3.filter(function (t) { return treeText(t) !== correctText; }));
        // die "umgedrehte" Schaltung (Reihe und parallel vertauscht) soll immer dabei sein
        var flipped = JSON.parse(JSON.stringify(tree).replace(/"s"/g, '"x"').replace(/"p"/g, '"s"').replace(/"x"/g, '"p"'));
        others = [flipped].concat(others.filter(function (t) { return treeText(t) !== treeText(flipped); }));
        res = makeMC(rng, 'Ein Plattenkondensator ist mit drei Dielektrika gefüllt (siehe Abbildung, Feld von oben nach unten). Welches Ersatzschaltbild beschreibt die Anordnung?',
          esb(tree), others.slice(0, 3).map(function (t) { return esb(t); }),
          rule + 'Hier: ' + correctText + '.');
      }
      res.figure = Fig.regionsCap(layout);
      res.data = { layout: layout };
      return res;
    }
  };

  // Kategorie jeder MC-Frage für die Mischung in der Klausur (CONFIG.mcMix).
  // Neue Typen setzen cat selbst; ältere werden hier nach ihrem Namen eingeordnet.
  Object.keys(MC).forEach(function (id) {
    if (MC[id].cat) return;
    if (id.indexOf('einheit_') === 0) MC[id].cat = 'einheit';
    else if (id.indexOf('faktor_') === 0) MC[id].cat = 'qualitativ';
    else if (id === 'reihe_parallel_wert' || id === 'elektron_energie') MC[id].cat = 'rechnung';
    else MC[id].cat = 'konzept';
  });

  // =====================================================================
  //  Aufgaben erzeugen
  // =====================================================================

  // Erzeugt eine Aufgabe des Typs typeId mit dem Zufallsgenerator rng.
  // Liefert build() null (z. B. eine Komponente wäre fast null), wird neu gewürfelt.
  function generate(typeId, rng) {
    if (CALC[typeId]) {
      var def = CALC[typeId];
      var task = null;
      for (var tries = 0; tries < 50 && !task; tries++) {
        task = def.build(def.params(rng));
      }
      if (!task) throw new Error('Generator ' + typeId + ' findet keine gültige Aufgabe');
      task.kind = 'calc';
      task.typeId = typeId;
      task.title = def.title;
      return task;
    }
    if (MC[typeId]) {
      var q = MC[typeId].gen(rng);
      // Einheiten-Antworten (kg·m/(A·s³), As/V …) nicht als Variablen kursiv setzen
      if (typeId.indexOf('einheit_') === 0) {
        q.options = q.options.map(function (o) { return '<span class="nomath">' + o + '</span>'; });
      }
      q.kind = 'mc';
      q.typeId = typeId;
      q.title = MC[typeId].title;
      return q;
    }
    throw new Error('Unbekannter Aufgabentyp: ' + typeId);
  }

  // Erzeugt eine Aufgabe aus Typ und eigenem Seed. Mit (typeId, seed) lässt sich
  // genau dieselbe Aufgabe später wieder erzeugen (z. B. aus der Fehlerliste).
  function fromSeed(typeId, seed) {
    var task = generate(typeId, RNG.create(seed));
    task.seed = seed;
    return task;
  }

  // Erzeugt eine ganze Klausur aus einem Seed. Kein Typ kommt doppelt vor.
  // MC-Mischung laut CONFIG.mcMix (z. B. mind. 3 Wahr/Falsch, 2 Einheiten/SI, 2 qualitativ), Rest frei.
  // Keine Aussage aus der Aussagenbank kommt doppelt vor (sonst wird die Aufgabe neu gewürfelt).
  // Jede Aufgabe bekommt einen eigenen Seed, der aus dem Klausur-Seed gezogen wird.
  function makeExam(seed) {
    var rng = RNG.create(seed);
    var mcIds = pickMCIds(rng, CONFIG.numMC);
    var calcIds = rng.shuffle(Object.keys(CALC)).slice(0, CONFIG.numCalc);
    var exam = { seed: seed, mc: [], calc: [] };
    var usedStatements = {};
    for (var i = 0; i < mcIds.length; i++) {
      var task = null;
      for (var tries = 0; tries < 100; tries++) {
        task = fromSeed(mcIds[i], rng.randInt(1, 999999999));
        var clash = (task.statementIds || []).some(function (id) { return usedStatements[id]; });
        if (!clash) break;
      }
      (task.statementIds || []).forEach(function (id) { usedStatements[id] = true; });
      exam.mc.push(task);
    }
    for (var j = 0; j < calcIds.length; j++) exam.calc.push(fromSeed(calcIds[j], rng.randInt(1, 999999999)));
    return exam;
  }

  // Wählt n verschiedene MC-Typen: erst die Mindestzahl je Kategorie, dann beliebige, am Ende gemischt.
  function pickMCIds(rng, n) {
    var chosen = [];
    var mix = CONFIG.mcMix || {};
    Object.keys(mix).forEach(function (cat) {
      var ids = rng.shuffle(Object.keys(MC).filter(function (id) { return MC[id].cat === cat; }));
      chosen = chosen.concat(ids.slice(0, mix[cat]));
    });
    var rest = rng.shuffle(Object.keys(MC).filter(function (id) { return chosen.indexOf(id) < 0; }));
    chosen = chosen.concat(rest.slice(0, Math.max(0, n - chosen.length)));
    return rng.shuffle(chosen.slice(0, n));
  }

  // Name eines Aufgabentyps (Rechnen oder MC)
  function titleOf(typeId) {
    if (CALC[typeId]) return CALC[typeId].title;
    if (MC[typeId]) return MC[typeId].title;
    return typeId;
  }

  return { CALC: CALC, MC: MC, generate: generate, fromSeed: fromSeed, makeExam: makeExam, titleOf: titleOf, factorText: factorText, pickMCIds: pickMCIds };
})();

if (typeof module !== 'undefined') module.exports = Tasks;
