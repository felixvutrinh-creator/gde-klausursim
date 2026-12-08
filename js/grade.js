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

  // ---------- Einheiten-Gruppen (gleiche Größe = gleiche SI-Einheit) ----------
  // Für die Einheitenauswahl: zu jeder SI-Einheit die Varianten mit Präfix und der Name der Größe.
  var GROUPS = [
    { si: 'm', name: 'Länge', units: ['m', 'cm', 'mm', 'nm'] },
    { si: 'm²', name: 'Fläche', units: ['m²', 'cm²', 'mm²'] },
    { si: 'As', name: 'Ladung', units: ['MAs', 'kAs', 'As', 'mAs', 'µAs', 'nAs', 'pAs'] },
    { si: 'As/m', name: 'Linienladungsdichte', units: ['As/cm', 'As/m', 'mAs/cm', 'mAs/m', 'µAs/m', 'nAs/m', 'pAs/m'] },
    { si: 'As/m²', name: 'Flächenladungs- bzw. Verschiebungsdichte', units: ['As/m²', 'mAs/m²', 'µAs/cm²', 'µAs/m²', 'nAs/m²'] },
    { si: 'As/m³', name: 'Raumladungsdichte', units: ['As/m³', 'µAs/m³', 'nAs/m³'] },
    { si: 'V/m', name: 'Feldstärke', units: ['MV/m', 'kV/m', 'V/m'] },
    { si: 'V', name: 'Spannung bzw. Potential', units: ['kV', 'V', 'mV'] },
    { si: 'F', name: 'Kapazität', units: ['F', 'µF', 'nF', 'pF'] },
    { si: 'N', name: 'Kraft', units: ['N', 'mN', 'µN', 'nN', 'pN', 'fN'] },
    { si: 'J', name: 'Energie bzw. Arbeit', units: ['J', 'mJ', 'µJ', 'nJ'] },
    { si: 'J/m³', name: 'Energiedichte', units: ['J/m³', 'mJ/m³', 'µJ/m³'] },
    { si: 'mol', name: 'Stoffmenge', units: ['mol', 'mmol'] },
    { si: 'kg', name: 'Masse', units: ['kg', 'g', 'mg'] },
    { si: '', name: 'reine Zahl', units: [''] },
    { si: '°', name: 'Winkel', units: ['°'] }
  ];
  var GROUP_OF = {};   // Einheit -> Gruppe
  GROUPS.forEach(function (g) { g.units.forEach(function (u) { GROUP_OF[u] = g; }); });

  // Mit welchen anderen Größen man eine Einheit leicht verwechselt (Ablenker in der Auswahl)
  var CONFUSE = {
    'V/m': ['V', 'As/m²', 'N'], 'V': ['V/m', 'J', 'As'], 'As': ['As/m', 'F', 'V'], 'As/m': ['As', 'As/m²', 'V/m'],
    'As/m²': ['As/m', 'V/m', 'As/m³'], 'As/m³': ['As/m²', 'As', 'V/m'], 'F': ['As', 'V', 'J'], 'N': ['J', 'V/m', 'As'],
    'J': ['N', 'J/m³', 'V'], 'J/m³': ['J', 'N', 'As/m³'], 'm': ['m²', 'V', 'As'], 'm²': ['m', 'As/m²', 'F'],
    'mol': ['', 'kg', 'As'], 'kg': ['mol', 'N', 'J'], '': ['mol', 'As', 'N'], '°': ['', 'm', 'V']
  };

  // Anzeige einer Einheit in der Auswahl (leere Einheit = reine Zahl)
  function unitLabel(u) { return u === '' ? '(ohne Einheit)' : u; }

  // Einheiten, die in der Auswahlliste eines Feldes stehen: alle Varianten der richtigen Größe
  // und die Varianten von drei leicht verwechselbaren Größen. Sortiert nach fester Reihenfolge
  // (Reihenfolge in GROUPS), damit die Position nichts über die richtige Antwort verrät.
  function unitOptions(field) {
    var g = GROUP_OF[field.unit];
    if (!g) return [field.unit];
    var sis = [g.si].concat(CONFUSE[g.si] || []);
    var out = [];
    GROUPS.forEach(function (grp) {
      if (sis.indexOf(grp.si) >= 0) out = out.concat(grp.units);
    });
    return out;
  }

  // SI-Einheit einer Einheit ("kV/m" -> "V/m"), null wenn unbekannt
  function siOf(unit) {
    var g = GROUP_OF[unit];
    return g ? g.si : null;
  }

  // Name der Größe zu einer Einheit ("kV/m" -> "Feldstärke")
  function quantityOf(unit) {
    var g = GROUP_OF[unit];
    return g ? g.name : '';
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

  // E-Notation wie am Taschenrechner, 4 gültige Ziffern: fmtE(2.2470e-5) -> "2,247E-5"
  function fmtE(x, sig) {
    if (sig === undefined) sig = CONFIG.answerFormat.sigDigits;
    if (!isFinite(x)) return String(x);
    var t = x.toExponential(sig - 1);              // "2.247e-5"
    var parts = t.split('e');
    return parts[0].replace('.', ',').replace('-', '−') + 'E' + Number(parts[1]);
  }

  // Prüft die Schreibweise laut CONFIG.answerFormat: E-Notation (mit E bzw. e) und genau
  // sigDigits gültige Ziffern, z. B. "2,247E-5" oder "-1.000e3".
  // Liefert null, wenn alles passt, sonst einen kurzen Hinweis.
  function checkFormat(raw) {
    var fmtCfg = CONFIG.answerFormat;
    var s = String(raw).trim().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/,/g, '.');
    var m = s.match(/^[+-]?(\d+)(?:\.(\d*))?[eE][+-]?\d+$/);
    var example = fmtE(-2.247e-5).replace('−', '');
    if (!m) return 'Ergebnis bitte in E-Notation angeben, z. B. ' + example + '.';
    var digits = (m[1] + (m[2] || '')).replace(/^0+/, '');   // führende Nullen zählen nicht
    if (digits.length !== fmtCfg.sigDigits) {
      return 'Bitte genau ' + fmtCfg.sigDigits + ' signifikante Stellen angeben (du hast ' + digits.length + '), z. B. ' + example + '.';
    }
    return null;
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

  // Bewertet eine Rechenaufgabe. inputs: ein Eintrag pro Feld, entweder
  //   - ein Text (Zahl in der angezeigten Einheit des Feldes, z. B. aus Tests), oder
  //   - ein Objekt { raw, unit } (Zahl und selbst gewählte Einheit, wie in der Klausur).
  // opts.format: Schreibweise prüfen (E-Notation, 4 gültige Ziffern, siehe CONFIG.answerFormat).
  // Ergebnis: { correct: true/false, fields: [{ raw, unit, value, ok, diag, formatHint }] }
  // value ist die Eingabe umgerechnet in die angezeigte Einheit des Feldes.
  // Die Aufgabe ist nur richtig, wenn ALLE Felder stimmen (keine Teilpunkte).
  function gradeCalc(task, inputs, opts) {
    opts = opts || {};
    var result = { correct: true, fields: [] };
    for (var i = 0; i < task.fields.length; i++) {
      var f = task.fields[i];
      var inp = inputs[i];
      if (inp === null || inp === undefined) inp = '';
      if (typeof inp !== 'object') inp = { raw: String(inp), unit: f.unit };
      var raw = inp.raw || '';
      var unit = inp.unit;
      var number = parseNumber(raw);
      var r = { raw: raw, unit: unit, value: null, ok: false, diag: null, formatHint: null };

      if (number === null) {
        r.diag = { kind: 'leer', hint: 'Keine oder nicht lesbare Eingabe.' };
      } else if (unit === undefined || unit === null || !(unit in UNITS)) {
        r.diag = { kind: 'einheit', hint: 'Keine Einheit gewählt.' };
      } else if (siOf(unit) !== siOf(f.unit)) {
        // Einheit einer anderen Größe: falsch, egal welche Zahl
        r.diag = { kind: 'einheit', hint: unitLabel(unit) + ' ist eine Einheit für ' + quantityOf(unit) + '. Gesucht ist ' + quantityOf(f.unit) +
          ' (SI-Einheit ' + unitLabel(siOf(f.unit)) + ').' };
      } else {
        // Zahl in die angezeigte Einheit des Feldes umrechnen, dann wie bisher vergleichen
        r.value = number * UNITS[unit] / UNITS[f.unit];
        r.ok = fieldCorrect(r.value, f);
        if (!r.ok) r.diag = unitMismatch(number, unit, f) || diagnose(r.value, f);
        if (opts.format) {
          r.formatHint = checkFormat(raw);
          if (r.formatHint && r.ok && CONFIG.answerFormat.strict) {
            r.ok = false;
            r.diag = { kind: 'format', hint: 'Zahlenwert stimmt, aber die Schreibweise nicht. ' + r.formatHint };
          }
        }
      }
      result.fields.push(r);
      if (!r.ok) result.correct = false;
    }
    return result;
  }

  // Zahl und gewählte Einheit passen nicht zusammen: Die Zahl wäre mit einer ANDEREN Einheit
  // derselben Größe richtig (z. B. 5,617E-5 eingegeben, aber µN statt N gewählt).
  // Liefert eine Diagnose oder null.
  function unitMismatch(number, unit, f) {
    if (f.isAngle) return null;
    var g = GROUP_OF[f.unit];
    if (!g) return null;
    for (var i = 0; i < g.units.length; i++) {
      var u = g.units[i];
      if (u === unit) continue;
      if (isClose(number * UNITS[u], f.valueSI)) {
        return {
          kind: 'zehnerpotenz',
          hint: 'Deine Zahl passt zur Einheit ' + unitLabel(u) + ', gewählt hast du aber ' + unitLabel(unit) + '. Zahl und Einheit müssen zusammenpassen: ' +
            fmtE(f.valueSI / UNITS[u]) + ' ' + u + ' oder ' + fmtE(f.valueSI / UNITS[unit]) + ' ' + unit + ' (jede Einheit aus der Liste ist erlaubt).'
        };
      }
    }
    return null;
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
    UNITS: UNITS, chooseUnit: chooseUnit, fmt: fmt, fmtE: fmtE, parseNumber: parseNumber, checkFormat: checkFormat,
    unitOptions: unitOptions, unitLabel: unitLabel, siOf: siOf, quantityOf: quantityOf,
    isClose: isClose, fieldCorrect: fieldCorrect,
    gradeCalc: gradeCalc, gradeMC: gradeMC, diagnose: diagnose
  };
})();

if (typeof module !== 'undefined') module.exports = Grade;
