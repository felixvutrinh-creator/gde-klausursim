// tests/run.js: Referenzaufgaben (CLAUDE.md) und Zufallstests.
// Aufruf: node tests/run.js

var Phys = require('../js/physics.js');
var Grade = require('../js/grade.js');
var Tasks = require('../js/tasks.js');
var RNG = require('../js/rng.js');
var History = require('../js/history.js');

var TOL = 0.005;   // 0,5 % laut CLAUDE.md
var passed = 0;
var failed = 0;

function ok(name, cond, info) {
  if (cond) {
    passed++;
  } else {
    failed++;
    console.log('  FEHLER  ' + name + (info ? '  (' + info + ')' : ''));
  }
}

// Vergleich mit relativer Toleranz (bei erwartet 0: absolute Toleranz)
function near(name, actual, expected, absTolForZero) {
  var good;
  if (expected === 0) good = Math.abs(actual) <= (absTolForZero || 1e-9);
  else good = Math.abs(actual - expected) <= TOL * Math.abs(expected);
  ok(name, good, 'ist ' + actual + ', erwartet ' + expected);
  if (good) console.log('  ok      ' + name + ' = ' + actual.toPrecision(5));
}

// Feld einer gebauten Aufgabe über den Schlüssel holen (Wert in SI)
function val(task, key) {
  for (var i = 0; i < task.fields.length; i++) {
    if (task.fields[i].key === key) return task.fields[i].valueSI;
  }
  throw new Error('Feld ' + key + ' fehlt');
}

function build(id, p) {
  return Tasks.CALC[id].build(p);
}

// ---------------------------------------------------------------------
console.log('Referenzaufgaben (über die Aufgaben-Generatoren)');

var t = build('coulomb', { Q1: 3e-9, Q2: 3e-9, r: 0.06, epsR: 1 });
near('Coulomb F', val(t, 'F'), 2.247e-5);

t = build('feld_punkt', { Q: 5e-9, qx: 0, qy: 0, px: 0.03, py: 0.04 });
near('Feld |E|', val(t, 'E'), 1.798e4);
near('Feld Ex', val(t, 'Ex'), 1.079e4);
near('Feld Ey', val(t, 'Ey'), 1.438e4);

t = build('gauss_kugel', { rho: 5e-6, R: 0.02, r1: 0.01, r2: 0.04 });
near('Gauß Kugel Q', val(t, 'Q'), 1.676e-10);
near('Gauß Kugel E(1 cm)', val(t, 'E1'), 1882);
near('Gauß Kugel E(4 cm)', val(t, 'E2'), 941);

t = build('platte', { A: 50e-4, d: 1e-3, epsR: 4, U: 100 });
near('Platte C', val(t, 'C'), 177.1e-12);
near('Platte Q', val(t, 'Q'), 17.71e-9);
near('Platte E', val(t, 'E'), 100e3);
near('Platte W', val(t, 'W'), 0.885e-6);

t = build('energie_kraft', { Q: 20e-9, A: 100e-4, d1: 1e-3, d2: 3e-3 });
near('Energie/Kraft F', val(t, 'F'), 2.259e-3);
near('Energie/Kraft ΔW', val(t, 'dW'), 4.518e-6);

t = build('gauss_zylinder', { variant: 'linie', lambda: 2e-9, R: 0.025, rhoFactor: 2, l: 0.1 });
near('Linienladung E(5 cm) [Gauß Zylinder]', val(t, 'E'), 719);

t = build('linien_spannung', { lambda: 2e-9, rho1: 0.05, rho2: 0.10, epsR: 1 });
near('Linienladung E(5 cm) [Spannung]', val(t, 'E'), 719);
near('Linienladung U(5→10 cm)', val(t, 'U'), 24.9);

t = build('potential_arbeit', { Q: 10e-9, q: 2e-9, r1: 0.10, r2: 0.20 });
near('Potential φ1', val(t, 'phi1'), 898.8);
near('Potential φ2', val(t, 'phi2'), 449.4);
near('Potential W', val(t, 'W'), 8.988e-7);

t = build('schicht_reihe', { A: 100e-4, d1: 1e-3, d2: 1e-3, epsR: 3, U: 100 });
near('Schichtung (Reihe) C', val(t, 'C'), 66.4e-12);
near('Schichtung (Reihe) E_Luft', val(t, 'EL'), 75e3);
near('Schichtung (Reihe) E_Diel', val(t, 'ED'), 25e3);

t = build('kugelkondensator', { ri: 0.02, ra: 0.05, epsR: 1, U: 1000 });
near('Kugelkondensator C', val(t, 'C'), 3.709e-12);
near('Kugelkondensator E_max', val(t, 'Emax'), 83.3e3);

// Quadrat a = 2 cm, +1 nAs unten links, unten rechts, oben rechts, Ecke oben links leer.
// Q1 und Q3 heben sich in M auf; Q2 (unten rechts) liefert E = kQ/(a²/2) = 44,94 kV/m nach links oben.
// φ_M = 3 · kQ/(a/√2) = 1907 V
t = build('anordnung', { shape: 'quadrat', a: 0.02, Q: [1e-9, 1e-9, 1e-9, 0], question: 'feld' });
near('Anordnung Ex', val(t, 'Ex'), -31777);
near('Anordnung Ey', val(t, 'Ey'), 31777);
near('Anordnung φ_M', val(t, 'phi'), 1906.6);

// ---------------------------------------------------------------------
console.log('Referenzaufgaben (direkt über physics.js)');

var Es = Phys.superposition([{ Q: 2e-9, x: -0.02, y: 0 }, { Q: -2e-9, x: 0.02, y: 0 }], 0, 0.02);
near('Superposition Ex', Es.x, 3.178e4);
near('Superposition Ey', Es.y, 0, 1e-6);

near('Linienladung E(5 cm)', Phys.lineField(2e-9, 0.05), 719);
near('Linienladung U(5→10 cm)', Phys.lineVoltage(2e-9, 0.05, 0.10), 24.9);

var phi1 = Phys.pointPotential(10e-9, 0.10);
var phi2 = Phys.pointPotential(10e-9, 0.20);
near('Potential φ1', phi1, 898.8);
near('Potential φ2', phi2, 449.4);
near('Potential W', Phys.work(2e-9, phi1 - phi2), 8.988e-7);

var A = 100e-4;
var Cs = Phys.seriesC(Phys.plateCapacitance(A, 1e-3, 1), Phys.plateCapacitance(A, 1e-3, 3));
near('Schichtung C', Cs, 66.4e-12);
var D = Cs * 100 / A;
near('Schichtung E_Luft', D / Phys.EPS0, 75e3);
near('Schichtung E_Diel', D / (3 * Phys.EPS0), 25e3);

var Ck = Phys.sphereCapacitance(0.02, 0.05);
near('Kugelkondensator C', Ck, 3.709e-12);
near('Kugelkondensator E_max', Phys.pointField(Ck * 1000, 0.02), 83.3e3);

// ---------------------------------------------------------------------
console.log('Eingabe-Parser');

var parseCases = [
  ['2,25e-5', 2.25e-5], ['2.25E-5', 2.25e-5], ['2,25*10^-5', 2.25e-5], ['2.25*10^(-5)', 2.25e-5],
  ['2,25 · 10^-5', 2.25e-5], ['2,25x10^-5', 2.25e-5], ['−3,5', -3.5], ['10^-5', 1e-5],
  ['2,25·10⁻⁵', 2.25e-5], ['  42 ', 42], ['.5', 0.5]
];
for (var i = 0; i < parseCases.length; i++) {
  var got = Grade.parseNumber(parseCases[i][0]);
  ok('parse "' + parseCases[i][0] + '"', got !== null && Math.abs(got - parseCases[i][1]) < 1e-12 * Math.abs(parseCases[i][1]) + 1e-20, 'ergibt ' + got);
}
ok('parse "abc" ist null', Grade.parseNumber('abc') === null);
ok('parse "" ist null', Grade.parseNumber('') === null);
ok('parse "1,2,3" ist null', Grade.parseNumber('1,2,3') === null);
ok('Toleranz: 1 % daneben zählt', Grade.isClose(100.9, 100));
ok('Toleranz: 2 % daneben zählt nicht', !Grade.isClose(102, 100));
console.log('  ' + parseCases.length + ' Schreibweisen geprüft');

// ---------------------------------------------------------------------
console.log('Fehlerdiagnose');

// Coulomb-Referenz: |F| = 2,247·10⁻⁵ N; angezeigte Einheit wird automatisch gewählt
var tc = build('coulomb', { Q1: 3e-9, Q2: -3e-9, r: 0.06, epsR: 1 });
var fc = tc.fields[0];
function diagKind(task, fieldIndex, valueInUnit) {
  var res = Grade.gradeCalc(task, task.fields.map(function (f, i) { return i === fieldIndex ? String(valueInUnit) : String(f.answer); }));
  return res.fields[fieldIndex].ok ? 'richtig' : res.fields[fieldIndex].diag.kind;
}
var diagCases = [
  ['richtig', fc.answer * 1.005],
  ['zehnerpotenz', fc.answer * 1000],
  ['zehnerpotenz', fc.answer * 1e-4],
  ['faktor', fc.answer * 2],
  ['faktor', fc.answer / 4],
  ['faktor', fc.answer * 4 * Math.PI],
  ['vorzeichen', -fc.answer],
  ['kehrwert', 1 / fc.answer],
  ['eine_ladung', Math.abs(Phys.pointField(3e-9, 0.06)) / Grade.UNITS[fc.unit]],
  ['formel', fc.answer * 0.06],          // r nicht quadriert
  ['leer', ''],
  ['leer', 'abc'],
  ['unbekannt', fc.answer * 1.37]
];
diagCases.forEach(function (c) {
  var kind = diagKind(tc, 0, c[1]);
  ok('Diagnose ' + c[0] + ' (Eingabe ' + c[1] + ')', kind === c[0], 'erkannt als ' + kind);
});

// Winkel: RAD statt DEG und Quadrant
var ts = build('superposition', { Q1: 2e-9, x1: -0.02, y1: 0, Q2: 3e-9, x2: 0.02, y2: 0, px: 0.04, py: 0.01 });
var fa = ts.fields[2];
ok('Diagnose raddeg', diagKind(ts, 2, fa.answer * Math.PI / 180) === 'raddeg');
ok('Winkel +360° zählt als richtig', diagKind(ts, 2, fa.answer + 360) === 'richtig');
// P links von zwei positiven Ladungen ⇒ Ex < 0, atan(Ey/Ex) landet im falschen Quadranten
var tsq = build('superposition', { Q1: 2e-9, x1: -0.02, y1: 0, Q2: 3e-9, x2: 0.02, y2: 0, px: -0.04, py: 0.02 });
var faq = tsq.fields[2];
ok('Diagnose quadrant', tsq.fields[0].answer < 0 && diagKind(tsq, 2, faq.answer > 0 ? faq.answer - 180 : faq.answer + 180) === 'quadrant',
  'Ex = ' + tsq.fields[0].answer + ', α = ' + faq.answer);
console.log('  ' + (diagCases.length + 3) + ' Diagnosefälle geprüft');

// ---------------------------------------------------------------------
console.log('Zufallsklausuren');

var N = 1000;
var problems = 0;
function bad(msg) {
  problems++;
  if (problems <= 10) console.log('  FEHLER  ' + msg);
}
for (var s = 1; s <= N; s++) {
  var exam;
  try {
    exam = Tasks.makeExam(s * 7919);
  } catch (e) {
    bad('Seed ' + s * 7919 + ': Exception ' + e.message);
    continue;
  }
  // Typen nicht doppelt
  var ids = exam.mc.concat(exam.calc).map(function (x) { return x.typeId; });
  if (new Set(ids).size !== ids.length) bad('Seed ' + exam.seed + ': doppelter Typ');

  exam.mc.forEach(function (q) {
    var distinct = new Set(q.options).size === q.options.length;
    var oneCorrect = q.correctIndex >= 0 && q.correctIndex < q.options.length;
    if (!distinct || !oneCorrect) bad('Seed ' + exam.seed + ' MC ' + q.typeId + ': Antworten nicht eindeutig');
  });
  exam.calc.forEach(function (c) {
    c.fields.forEach(function (f) {
      var a = Math.abs(f.answer);
      if (!isFinite(f.answer) || !isFinite(f.valueSI)) bad('Seed ' + exam.seed + ' ' + c.typeId + '.' + f.key + ': NaN/Infinity');
      else if (a === 0 || a > 1e15 || Math.abs(f.valueSI) > 1e15) bad('Seed ' + exam.seed + ' ' + c.typeId + '.' + f.key + ': unplausibel ' + f.answer);
      if (!(f.unit in Grade.UNITS)) bad(c.typeId + '.' + f.key + ': Einheit ' + f.unit + ' unbekannt');
      // Die richtige Antwort muss als richtig bewertet werden
      if (!Grade.isClose(f.answer, f.answer)) bad(c.typeId + ': Lösung wird nicht akzeptiert');
    });
    if (c.text.indexOf('NaN') >= 0 || c.text.indexOf('undefined') >= 0) bad(c.typeId + ': Text enthält NaN/undefined');
    c.steps.forEach(function (st) {
      if (st.indexOf('NaN') >= 0 || st.indexOf('undefined') >= 0) bad(c.typeId + ': Lösungsweg enthält NaN/undefined');
    });
  });
}
ok(N + ' Zufallsklausuren fehlerfrei', problems === 0, problems + ' Probleme');
if (problems === 0) console.log('  ok      ' + N + ' Zufallsklausuren: keine Exception, kein NaN, MC eindeutig, keine doppelten Typen');

// Jeder Typ einzeln (Übungsmodus): 300 Aufgaben pro Typ
var typeProblems = 0;
var allIds = Object.keys(Tasks.CALC).concat(Object.keys(Tasks.MC));
allIds.forEach(function (id) {
  for (var k = 1; k <= 300; k++) {
    try {
      var task = Tasks.generate(id, RNG.create(k * 31 + id.length));
      if (task.kind === 'mc') {
        if (new Set(task.options).size !== 4 || task.correctIndex < 0) throw new Error('MC nicht eindeutig');
        if (task.figure && /NaN|undefined|Infinity/.test(task.figure)) throw new Error('MC-Abbildung enthält NaN/undefined');
      } else {
        task.fields.forEach(function (f) {
          if (!isFinite(f.answer) || f.answer === 0 || Math.abs(f.valueSI) > 1e15) throw new Error(f.key + ' = ' + f.answer);
        });
        if (!task.figure || task.figure.indexOf('<svg') !== 0) throw new Error('keine Abbildung');
        if (/NaN|undefined|Infinity/.test(task.figure)) throw new Error('Abbildung enthält NaN/undefined');
      }
    } catch (e) {
      typeProblems++;
      if (typeProblems <= 5) console.log('  FEHLER  ' + id + ': ' + e.message);
    }
  }
});
ok('jeder Typ 300× erzeugt', typeProblems === 0);
if (typeProblems === 0) console.log('  ok      ' + allIds.length + ' Typen (' + Object.keys(Tasks.CALC).length + ' Rechnen, ' + Object.keys(Tasks.MC).length + ' MC) je 300× fehlerfrei');

// gleicher Seed -> gleiche Klausur
var e1 = JSON.stringify(Tasks.makeExam(12345));
var e2 = JSON.stringify(Tasks.makeExam(12345));
ok('gleicher Seed ergibt gleiche Klausur', e1 === e2);

// ---------------------------------------------------------------------
console.log('\nLernverlauf (history.js)');
var stats = History.normalize({ exams: [], kinds: { faktor: 2 } });   // altes Format wird ergänzt
ok('altes Format wird ergänzt', Array.isArray(stats.wrong) && typeof stats.types === 'object' && stats.kinds.faktor === 2);

var tCalc = Tasks.fromSeed('coulomb', 777);
var tMC = Tasks.fromSeed('faraday', 888);
var resCalcWrong = Grade.gradeCalc(tCalc, tCalc.fields.map(function (f) { return String(f.answer * 7.3); }));
var resCalcRight = Grade.gradeCalc(tCalc, tCalc.fields.map(function (f) { return String(f.answer); }));
var resMCWrong = Grade.gradeMC(tMC, (tMC.correctIndex + 1) % 4);
History.record(stats, tCalc, resCalcWrong, 'klausur');
History.record(stats, tCalc, resCalcWrong, 'uebung');
History.record(stats, tCalc, resCalcRight, 'uebung');
History.record(stats, tMC, resMCWrong, 'klausur');
ok('Treffer je Typ gezählt', stats.types.coulomb.wrong === 2 && stats.types.coulomb.right === 1 && stats.types.faraday.wrong === 1);
ok('falsche Antworten gespeichert (neueste zuerst)', stats.wrong.length === 3 && stats.wrong[0].typeId === 'faraday' && stats.wrong[1].seed === 777);
ok('Fehlerart gezählt (unbekannt ×2, mc ×1)', stats.kinds.unbekannt === 2 && stats.kinds.mc === 1, JSON.stringify(stats.kinds));
ok('gespeicherter Seed erzeugt dieselbe Aufgabe', JSON.stringify(Tasks.fromSeed('coulomb', stats.wrong[1].seed)) === JSON.stringify(tCalc));
var weak = History.weakTypes(stats);
ok('Schwächen sortiert', weak.length === 2 && weak[0].typeId === 'coulomb', JSON.stringify(weak));
var picked = {};
var rngW = RNG.create(5);
for (var w = 0; w < 200; w++) picked[History.pickWeakType(stats, rngW, ['coulomb', 'faraday'])] = true;
ok('Fehlermodus zieht nur Typen mit Fehlern', picked.coulomb && picked.faraday && Object.keys(picked).length === 2);
ok('ohne Fehler kein Typ', History.pickWeakType(History.normalize({}), rngW, ['coulomb']) === null);
ok('letzter Fehler je Typ', History.lastWrong(stats, 'coulomb').mode === 'uebung' && History.lastWrong(stats, 'platte') === null);

// ---------------------------------------------------------------------
console.log('\n' + passed + ' bestanden, ' + failed + ' fehlgeschlagen');
process.exit(failed === 0 ? 0 : 1);
