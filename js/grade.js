// grade.js: Einheiten, Zahlen lesen und anzeigen, Antworten bewerten.

var CONFIG = (typeof module !== 'undefined') ? require('./config.js') : CONFIG;

var Grade = (function () {

  // ---------- Einheiten: Faktor zur SI-Einheit ----------
  // Wert in SI = Zahl · UNITS[einheit]
  var UNITS = {
    // Länge, Fläche
    'm': 1, 'cm': 1e-2, 'mm': 1e-3, 'nm': 1e-9,
    'm²': 1, 'cm²': 1e-4, 'mm²': 1e-6,
    // Ladung
    'As': 1, 'mAs': 1e-3, 'µAs': 1e-6, 'nAs': 1e-9, 'pAs': 1e-12,
    // Ladungsdichten
    'As/m': 1, 'mAs/m': 1e-3, 'µAs/m': 1e-6, 'nAs/m': 1e-9, 'pAs/m': 1e-12,
    'As/cm': 1e2, 'mAs/cm': 1e-1,
    'As/m²': 1, 'mAs/m²': 1e-3, 'µAs/m²': 1e-6, 'nAs/m²': 1e-9,
    'As/m³': 1, 'µAs/m³': 1e-6, 'nAs/m³': 1e-9,
    // Feldstärke, Spannung, Potential
    'V/m': 1, 'kV/m': 1e3, 'MV/m': 1e6,
    'V': 1, 'mV': 1e-3, 'kV': 1e3,
    // Kapazität
    'F': 1, 'µF': 1e-6, 'nF': 1e-9, 'pF': 1e-12,
    // Kraft
    'N': 1, 'mN': 1e-3, 'µN': 1e-6, 'nN': 1e-9, 'pN': 1e-12, 'fN': 1e-15,
    // Energie, Energiedichte
    'J': 1, 'mJ': 1e-3, 'µJ': 1e-6, 'nJ': 1e-9,
    'J/m³': 1, 'mJ/m³': 1e-3, 'µJ/m³': 1e-6,
    // reine Zahlen (Verhältnisse, Teilchenzahlen), Stoffmenge, Masse
    '': 1, 'mol': 1, 'mmol': 1e-3, 'kg': 1, 'g': 1e-3, 'mg': 1e-6,
    // große Ladungen, Ladungsdichte in gemischter Einheit
    'kAs': 1e3, 'MAs': 1e6, 'µAs/cm²': 1e-2,
    // Winkel: intern Radiant (SI), Anzeige in Grad
    '°': Math.PI / 180
  };

  // Wählt aus einer Liste von Einheiten die, in der die Zahl "gut lesbar" ist
  // (möglichst zwischen 1 und 1000, sonst möglichst nah daran).
  function chooseUnit(valueSI, units) {
    var best = units[0];
    var bestScore = Infinity;
    for (var i = 0; i < units.length; i++) {
      var a = Math.abs(valueSI / UNITS[units[i]]);
      if (a === 0) continue;
      var score = Math.abs(Math.log10(a) - 1.5);   // 10^1.5 ≈ 32 liegt mittig in [1, 1000)
      if (score < bestScore) {
        bestScore = score;
        best = units[i];
      }
    }
    return best;
  }

  // ---------- Zahlen anzeigen ----------
  // fmt(2.2470e-5) -> "2,247·10<sup>−5</sup>", fmt(0.5) -> "0,5"
  // sig = Anzahl gültiger Ziffern (Standard 4)
  function fmt(x, sig) {
    if (sig === undefined) sig = 4;
    if (!isFinite(x)) return String(x);
    if (x === 0) return '0';
    var exp = Math.floor(Math.log10(Math.abs(x)));
    if (exp >= -3 && exp <= 4) {
      // normale Schreibweise
      var plain = String(Number(x.toPrecision(sig)));
      return plain.replace('.', ',').replace('-', '−');
    }
    // Zehnerpotenz-Schreibweise
    var m = Number((x / Math.pow(10, exp)).toPrecision(sig));
    if (Math.abs(m) >= 10) {          // Rundung hat 9,9999 zu 10 gemacht
      m = m / 10;
      exp = exp + 1;
    }
    var mant = String(m).replace('.', ',').replace('-', '−');
    return mant + '·10<sup>' + String(exp).replace('-', '−') + '</sup>';
  }

  // ---------- Eingabe lesen ----------
  // Akzeptiert: "2,25e-5", "2.25E-5", "2,25*10^-5", "2.25·10^(-5)", "2,25 x 10^-5", "10^-5", "−3"
  // Gibt eine Zahl zurück oder null, wenn die Eingabe nicht lesbar ist.
  var SUPERSCRIPT = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5',
                      '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };

  function parseNumber(input) {
    if (input === null || input === undefined) return null;
    var s = String(input).trim();
    if (s === '') return null;

    // Hochgestellte Ziffern (z. B. aus "10⁻⁵") in normale umwandeln, davor ein "^" setzen
    s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)/g, function (m) {
      var out = '';
      for (var i = 0; i < m.length; i++) out += SUPERSCRIPT[m[i]];
      return '^' + out;
    });

    s = s.replace(/\s+/g, '');          // Leerzeichen weg
    s = s.replace(/[−–]/g, '-');        // typografische Minuszeichen
    s = s.replace(/,/g, '.');           // Dezimalkomma -> Punkt
    s = s.replace(/[·×xX]/g, '*');      // Malzeichen vereinheitlichen
    s = s.replace(/[()]/g, '');         // Klammern um den Exponenten weg
    s = s.replace(/E/g, 'e');
    s = s.replace(/\*10\^/, 'e');       // "2.25*10^-5" -> "2.25e-5"
    s = s.replace(/^([+-]?)10\^/, '$11e'); // "10^-5" -> "1e-5"

    // Jetzt muss eine ganz normale Zahl übrig sein
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(s)) return null;
    return parseFloat(s);
  }

  // ---------- Vergleich ----------
  // Richtig, wenn die relative Abweichung höchstens tol ist.
  function isClose(user, correct, tol) {
    if (tol === undefined) tol = CONFIG.relTol;
    if (user === null || !isFinite(user)) return false;
    if (correct === 0) return Math.abs(user) < 1e-9;
    return Math.abs(user - correct) <= tol * Math.abs(correct);
  }

  // Prüft ein Feld. Bei Winkeln (in Grad) zählen auch ±360° als gleich,
  // und es gilt mindestens die absolute Toleranz field.absTol (z. B. 0,5°).
  function fieldCorrect(user, field) {
    if (user === null || !isFinite(user)) return false;
    if (!field.isAngle) return isClose(user, field.answer);
    var shifts = [0, 360, -360];
    for (var i = 0; i < shifts.length; i++) {
      var target = field.answer + shifts[i];
      var tol = Math.max(CONFIG.relTol * Math.abs(target), field.absTol || 0);
      if (Math.abs(user - target) <= tol) return true;
    }
    return false;
  }

  // Bewertet eine Rechenaufgabe. inputs: Liste der eingegebenen Texte (ein Eintrag pro Feld).
  // Ergebnis: { correct: true/false, fields: [{ raw, value, ok, diag }] }
  // Die Aufgabe ist nur richtig, wenn ALLE Felder stimmen (keine Teilpunkte).
  function gradeCalc(task, inputs) {
    var result = { correct: true, fields: [] };
    for (var i = 0; i < task.fields.length; i++) {
      var f = task.fields[i];
      var raw = inputs[i] || '';
      var value = parseNumber(raw);
      var ok = fieldCorrect(value, f);
      var diag = ok ? null : diagnose(value, f);
      result.fields.push({ raw: raw, value: value, ok: ok, diag: diag });
      if (!ok) result.correct = false;
    }
    return result;
  }

  // Bewertet eine MC-Frage. chosen: Index der gewählten Antwort oder null.
  function gradeMC(task, chosen) {
    var ok = (chosen === task.correctIndex);
    if (ok) return { correct: true, chosen: chosen, diag: null };
    // Fehlerart: bei Einheiten-/Umrechnungsfragen hängt sie an der gewählten Option (optionKinds)
    var kind = chosen === null ? 'leer' : ((task.optionKinds && task.optionKinds[chosen]) || 'mc');
    return { correct: false, chosen: chosen, diag: { kind: kind, hint: '' } };
  }

  // ---------- Fehlerdiagnose ----------
  // Vergleicht eine falsche Antwort mit typischen Fehlern.
  // Ergebnis: { kind, hint }. kind ist der Schlüssel für die Statistik.
  //
  // Reihenfolge der Prüfungen:
  //   1. Eingabe leer / nicht lesbar
  //   2. aufgabenspezifische Fehler (field.mistakes), auch mit zusätzlicher Zehnerpotenz
  //   3. Winkel: RAD statt DEG
  //   4. nur Vorzeichen falsch
  //   5. nur Zehnerpotenz falsch (Einheit nicht oder falsch umgerechnet)
  //   6. Kehrwert
  //   7. Faktor 2, 4, ½, ¼, π, 2π, 4π … (ggf. zusätzlich Zehnerpotenz)

  // Liste der "typischen Faktoren" mit Erklärung
  var FACTORS = [
    { f: 2, text: 'Faktor 2 zu groß (z. B. ½ vergessen, 2πρ statt πρ, d statt d/2)' },
    { f: 0.5, text: 'Faktor 2 zu klein (z. B. ½ zu viel, Radius statt Durchmesser)' },
    { f: 4, text: 'Faktor 4 zu groß (z. B. (2a)² statt a², Quadrat falsch)' },
    { f: 0.25, text: 'Faktor 4 zu klein (z. B. (2a)² statt a², Quadrat falsch)' },
    { f: Math.PI, text: 'Faktor π zu groß (π doppelt?)' },
    { f: 1 / Math.PI, text: 'Faktor π zu klein (π vergessen?)' },
    { f: 2 * Math.PI, text: 'Faktor 2π zu groß (2π doppelt?)' },
    { f: 1 / (2 * Math.PI), text: 'Faktor 2π zu klein (2π vergessen?)' },
    { f: 4 * Math.PI, text: 'Faktor 4π zu groß (4π doppelt, Kugelfläche zu viel?)' },
    { f: 1 / (4 * Math.PI), text: 'Faktor 4π zu klein (4π vergessen, Kugelfläche 4πr²?)' }
  ];

  // Ist ratio ≈ f · 10^n für eine ganze Zahl n? Liefert n oder null.
  function matchesUpToPower(ratio, f, tol) {
    if (!(ratio > 0)) return null;
    var n = Math.round(Math.log10(ratio / f));
    var rest = ratio / (f * Math.pow(10, n));
    return Math.abs(rest - 1) <= tol ? n : null;
  }

  function powerText(n) {
    return 'Faktor 10<sup>' + String(n).replace('-', '−') + '</sup>';
  }

  function diagnose(value, field) {
    var tol = CONFIG.diagTol;
    if (value === null || !isFinite(value)) {
      return { kind: 'leer', hint: 'Keine oder nicht lesbare Eingabe.' };
    }
    var answer = field.answer;
    var unitFactor = UNITS[field.unit];

    // 2. aufgabenspezifische Fehler
    var mistakes = field.mistakes || [];
    for (var i = 0; i < mistakes.length; i++) {
      var m = mistakes[i];
      var mValue = m.valueSI / unitFactor;        // in der angezeigten Einheit
      if (field.isAngle) {
        if (Math.abs(value - mValue) <= 0.5 + tol * Math.abs(mValue)) return { kind: m.kind, hint: m.hint };
        continue;
      }
      if (mValue === 0) continue;
      var nm = matchesUpToPower(value / mValue, 1, tol);
      if (nm !== null) {
        var extra = nm !== 0 ? ' (Zusätzlich ist die Zehnerpotenz falsch: ' + powerText(nm) + '.)' : '';
        return { kind: m.kind, hint: m.hint + extra };
      }
    }

    // 3. Winkel: im Bogenmaß angegeben?
    if (field.isAngle) {
      var rad = answer * Math.PI / 180;
      if (Math.abs(value - rad) <= 0.01 + tol * Math.abs(rad)) {
        return { kind: 'raddeg', hint: 'Das ist der Winkel im Bogenmaß. Taschenrechner auf DEG stellen oder mit 180°/π umrechnen.' };
      }
      if (Math.abs(Math.abs(value - answer) - 180) <= 1) {
        return { kind: 'quadrant', hint: 'Um 180° daneben: Quadrant prüfen (Vorzeichen von E<sub>x</sub> und E<sub>y</sub>).' };
      }
      return { kind: 'unbekannt', hint: 'Winkel mit atan2(E<sub>y</sub>, E<sub>x</sub>) bzw. über den Quadranten bestimmen.' };
    }

    var ratio = value / answer;
    var signWrong = ratio < 0;
    var absRatio = Math.abs(ratio);
    var signText = signWrong ? ' Außerdem ist das Vorzeichen falsch.' : '';

    // 4. nur Vorzeichen
    if (signWrong && Math.abs(absRatio - 1) <= tol) {
      return { kind: 'vorzeichen', hint: 'Betrag stimmt, aber das Vorzeichen ist falsch. Richtung bzw. Reihenfolge (φ<sub>1</sub> − φ<sub>2</sub>, Ort − Quelle) prüfen.' };
    }

    // 5. nur Zehnerpotenz
    var n = matchesUpToPower(absRatio, 1, tol);
    if (n !== null && n !== 0) {
      return { kind: 'zehnerpotenz', hint: 'Ziffern stimmen, aber ' + powerText(n) + ' daneben. Einheiten prüfen: <span class="nomath">cm → m (10<sup>−2</sup>), mm → m (10<sup>−3</sup>), cm² → m² (10<sup>−4</sup>), nAs, pF, kV/m …</span>' + signText };
    }

    // 6. Kehrwert: x · (1/x) = 1, entweder in SI gerechnet oder in der angezeigten Einheit.
    //    (Hier bewusst OHNE freie Zehnerpotenz, sonst würden zu viele Zahlen "passen".)
    var valueSI = value * unitFactor;
    var answerSI = answer * unitFactor;
    if (Math.abs(Math.abs(valueSI * answerSI) - 1) <= tol || Math.abs(Math.abs(value * answer) - 1) <= tol) {
      return { kind: 'kehrwert', hint: 'Das sieht nach dem Kehrwert (1/x) aus. Bruch umgedreht?' + signText };
    }

    // 7. typische Faktoren
    for (var j = 0; j < FACTORS.length; j++) {
      var nf = matchesUpToPower(absRatio, FACTORS[j].f, tol);
      if (nf !== null) {
        var extraP = nf !== 0 ? ' Zusätzlich ' + powerText(nf) + ' daneben (Einheiten?).' : '';
        return { kind: 'faktor', hint: FACTORS[j].text + '.' + extraP + signText };
      }
    }

    if (signWrong) {
      return { kind: 'vorzeichen', hint: 'Vorzeichen falsch, und auch der Betrag stimmt nicht.' };
    }
    return { kind: 'unbekannt', hint: 'Kein typischer Fehler erkannt. Ansatz und Formel mit der Musterlösung vergleichen.' };
  }

  return {
    UNITS: UNITS, chooseUnit: chooseUnit, fmt: fmt, parseNumber: parseNumber,
    isClose: isClose, fieldCorrect: fieldCorrect,
    gradeCalc: gradeCalc, gradeMC: gradeMC, diagnose: diagnose
  };
})();

if (typeof module !== 'undefined') module.exports = Grade;
