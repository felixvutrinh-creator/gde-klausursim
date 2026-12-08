// tests/run.js: Referenzaufgaben (CLAUDE.md) und Zufallstests.
// Aufruf: node tests/run.js

var Phys = require('../js/physics.js');
var Grade = require('../js/grade.js');
var Tasks = require('../js/tasks.js');
var RNG = require('../js/rng.js');
var History = require('../js/history.js');
var St = require('../js/statements.js');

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

// --- neue Aufgaben nach Altklausur-Muster (Werte von Hand gerechnet) ---
// 10 g Kupfer: n = 10/63,55 = 0,15736 mol; N_e = 29·n·N_A = 2,7481·10²⁴; Q = N_e·e = 4,4024·10⁵ As
t = build('ladungsbilanz', { stoff: { name: 'Kupfer', sym: 'Cu', M: 63.55e-3, Z: 29 }, m: 10e-3, mUnit: 'g' });
near('Ladungsbilanz n', val(t, 'n'), 0.15736);
near('Ladungsbilanz N_e', val(t, 'Ne'), 2.7481e24);
near('Ladungsbilanz Q', val(t, 'Q'), 4.4024e5);
// Elektron/Proton, r = 0,1 nm: F_C = 2,3067·10⁻⁸ N, F_G = 1,0171·10⁻⁴⁷ N, Verhältnis 2,268·10³⁹
t = build('coulomb_gravitation', { variant: 'ep', r: 1e-10 });
near('Coulomb/Gravitation F_C (e, p)', val(t, 'FC'), 2.3067e-8);
near('Coulomb/Gravitation F_G (e, p)', val(t, 'FG'), 1.0171e-47);
near('Coulomb/Gravitation Verhältnis (e, p)', val(t, 'ratio'), 2.268e39);
// zwei Kugeln je 10 g, je 10 nAs, r = 10 cm: F_C = 8,988·10⁻⁵ N, F_G = 6,674·10⁻¹³ N, Verhältnis 1,3467·10⁸
t = build('coulomb_gravitation', { variant: 'kugeln', m: 10e-3, Q1: 10e-9, Q2: 10e-9, r: 0.1 });
near('Coulomb/Gravitation Verhältnis (Kugeln)', val(t, 'ratio'), 1.3467e8);
// Pendel: Q = 50 nAs, a = 3 cm, α = 15°: F = kQ²/(2a)² = 6,2417·10⁻³ N; m = F/(g tan α) = 2,3745·10⁻³ kg
t = build('pendel', { Q: 50e-9, a: 0.03, alpha: 15 });
near('Pendel F', val(t, 'F'), 6.2417e-3);
near('Pendel m', val(t, 'm'), 2.3745e-3);
// Füllstand: b = 10 cm, H = 20 cm, h = 5 cm, d = 5 mm, ε_r = 4: C = ε₀·b·(4·5 cm + 15 cm)/d = 61,98 pF
t = build('teilgefuellt', { b: 0.1, H: 0.2, h: 0.05, d: 0.005, epsR: 4, U: 100, ask: 'C' });
near('Teilgefüllt C', val(t, 'C'), 61.98e-12);
t = build('teilgefuellt', { b: 0.1, H: 0.2, h: 0.05, d: 0.005, epsR: 4, U: 100, ask: 'Q' });
near('Teilgefüllt Q (100 V)', val(t, 'Q'), 6.198e-9);
// Kugelschale: q = +5 nAs, Q_S = −8 nAs: innen −5 nAs, außen −3 nAs; E(10 cm) = k·(−3 nAs)/(0,1 m)² = −2696 V/m
t = build('kugelschale', { q: 5e-9, Qs: -8e-9, ri: 0.04, ra: 0.06, region: 'aussen', r: 0.1 });
near('Kugelschale Q_innen', val(t, 'Qi'), -5e-9);
near('Kugelschale Q_außen', val(t, 'Qa'), -3e-9);
near('Kugelschale E_r außen', val(t, 'Er'), -2696.4);
t = build('kugelschale', { q: 5e-9, Qs: -8e-9, ri: 0.04, ra: 0.06, region: 'innen', r: 0.02 });
near('Kugelschale E_r innen', val(t, 'Er'), 112350);
// Energie zwei Fälle: A = 100 cm², d = 2 mm, U₀ = 200 V, ε_r = 3, halbe Fläche: C' = 2C₀
t = build('energie_zwei_faelle', { A: 0.01, d: 0.002, U0: 200, epsR: 3, f: 0.5 });
near('Energie zwei Fälle W_1', val(t, 'W1'), 8.854e-7);
near('Energie zwei Fälle abgeklemmt', val(t, 'rAb'), 0.5);
near('Energie zwei Fälle Quelle', val(t, 'rQu'), 2);
// Flussdichte: Würfel Q = 12 nAs -> je Fläche 2 nAs; Kugel Q = 10 nAs, r = 5 cm, ε_r = 2: D = 3,1831·10⁻⁷ As/m², E = 17975 V/m
t = build('flussdichte', { variant: 'wuerfel', Q: 12e-9, a: 0.05 });
near('Flussdichte Würfelfläche', val(t, 'Psi1'), 2e-9);
t = build('flussdichte', { variant: 'kugel', Q: 10e-9, r: 0.05, epsR: 2 });
near('Flussdichte D (Kugel)', val(t, 'D'), 3.1831e-7);
near('Flussdichte E (Kugel)', val(t, 'E'), 17975);

// --- Altklausur-Typen: Umkehraufgaben und Linienladungen (Werte von Hand gerechnet) ---
// Klausur 2012 A3 mit Q = 1 nAs, a = 3 cm: Q1 = 4Q, Q2 = Q3 = Q
// F = kQ²(4/(2a)² + 1/a²) = 2kQ²/a² = 1,9973·10⁻⁵ N; Q_x = Q1/4 + Q2 = 2Q
t = build('ersatzladung', { Q1: 4e-9, Q2: 1e-9, Q3: 1e-9, a: 0.03 });
near('Ersatzladung F_3x', val(t, 'F'), 1.9973e-5);
near('Ersatzladung Q_x', val(t, 'Qx'), 2e-9);
// φ(P) = 0: P zwischen, a = 2 cm, b = 4 cm, Q2 = +4 nAs: Q1 = −4·2/4 = −2 nAs;
// E_x = k(−2 nAs)/(2 cm)² + (−k·4 nAs/(4 cm)²) = −44940 − 22470 = −67410 V/m
t = build('potential_null', { config: 'zwischen', a: 0.02, b: 0.04, Q2: 4e-9 });
near('φ=0 Q1', val(t, 'Q1'), -2e-9);
near('φ=0 E_x(P)', val(t, 'Ex'), -67410);
// Klausur 2012 A4: a = 3 cm, Linie −a..a, Q bei 3a: E_λ = λ/(2√2 π ε₀ a) = 847,4 V/m (λ = 2 nAs/m);
// λ* = Q·a·√2a/(2a·(2a)²) mit Q = 1 nAs: 5,8925·10⁻⁹ As/m
t = build('linie_endlich', { a: 0.03, m: 1, k: 3, lambda: 2e-9, Q: 1e-9 });
near('Endliche Linie E_λ', val(t, 'Elam'), 847.4);
near('Endliche Linie λ*', val(t, 'lam'), 5.8925e-9);
// Füllstand stehend: b = 10 cm, H = 20 cm, d = 5 mm, ε_r = 4, h = 5 cm -> C = 61,98 pF gemessen -> h = 5,000 cm
t = build('fuellstand_invers', { variant: 'stehend', b: 0.1, H: 0.2, d: 0.005, h: 0.05, epsR: 4 });
near('Füllstand stehend C_leer', val(t, 'C0'), 35.416e-12);
near('Füllstand stehend h', val(t, 'h'), 0.05);
// Füllstand liegend: A = 50 cm², H = 4 cm, h = 1 cm, ε_r = 4: C = 1,362 pF -> h = 1 cm
t = build('fuellstand_invers', { variant: 'liegend', A: 50e-4, H: 0.04, h: 0.01, epsR: 4 });
near('Füllstand liegend h', val(t, 'h'), 0.01);
// Kupferdraht r = 1 mm, n = 8,45·10²² cm⁻³: λ = n e π r² = 4,2527·10⁴ As/m (= 425,3 As/cm)
t = build('linienladung_dichte', { variant: 'draht', metall: { name: 'Kupfer', n: 8.45e22 }, r: 1e-3, l: 0.1 });
near('Draht |λ|', val(t, 'lam'), 4.2527e4);
near('Draht |Q| (10 cm)', val(t, 'Q'), 4252.7);
// Portfoliotest WS 24/25: 2·10¹⁶ H₃⁺ auf 14,4 cm: Q = 3,204·10⁻³ As, λ = 0,02225 As/m
t = build('linienladung_dichte', { variant: 'ionen', ion: { name: 'H₃⁺', z: 1, atoms: 3 }, N: 2e16, l: 0.144 });
near('Ionen Q', val(t, 'Q'), 3.204e-3);
near('Ionen λ', val(t, 'lam'), 0.02225);
// Segmente (0,0)->(2a,a)->(2a,3a), a = 5 cm, λ1 = 10 nAs/m, λ2 = −4 nAs/m: L1 = √5·5 cm = 11,18 cm, Q = 1,1180 − 0,4 = 0,7180 nAs
t = build('liniensegment', { P0: { x: 0, y: 0 }, d1: { x: 2, y: 1 }, d2: { x: 0, y: 2 }, a: 0.05, l1: 10e-9, l2: -4e-9 });
near('Segment L1', val(t, 'L1'), 0.111803);
near('Segment Q_ges', val(t, 'Q'), 0.71803e-9);
t = build('flussdichte', { variant: 'platte', Qp: 0.5e-6, A: 0.01, epsR: 1, dUnit: 'µAs/cm²' });
near('Flussdichte D (Platte) in As/m²', val(t, 'D'), 5e-5);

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
console.log('Einheitenauswahl und Schreibweise (E-Notation, 4 Stellen)');
// Coulomb-Referenz |F| = 2,247·10⁻⁵ N
var CONFIG_T = require('../js/config.js');
function gradeOne(task, raw, unit) {
  return Grade.gradeCalc(task, [{ raw: raw, unit: unit }], { format: true }).fields[0];
}
var r1 = gradeOne(tc, '2,247E-5', 'N');
ok('E-Notation in SI richtig', r1.ok);
ok('gleiche Größe, andere Einheit (µN) richtig', gradeOne(tc, '2,247E1', 'µN').ok);
var r2 = gradeOne(tc, '2,247E-5', 'V/m');
ok('falsche Größe (V/m statt N) ist falsch, Art einheit', !r2.ok && r2.diag.kind === 'einheit', JSON.stringify(r2.diag));
var r3 = gradeOne(tc, '2,247E-5', null);
ok('keine Einheit gewählt ist falsch', !r3.ok && r3.diag.kind === 'einheit');
var r4 = gradeOne(tc, '2,25E-5', 'N');
ok('3 Stellen: ' + (CONFIG_T.answerFormat.strict ? 'falsch (Art format)' : 'richtig mit Hinweis'),
  CONFIG_T.answerFormat.strict ? (!r4.ok && r4.diag.kind === 'format') : (r4.ok && r4.formatHint));
var r5 = gradeOne(tc, '0,00002247', 'N');
ok('ohne E-Notation: Hinweis auf Schreibweise', r5.formatHint !== null && (CONFIG_T.answerFormat.strict ? !r5.ok : r5.ok));
var r6 = gradeOne(tc, '2,247E-2', 'N');
ok('Zehnerpotenz falsch wird weiter erkannt (mit Einheitenwahl)', !r6.ok && r6.diag.kind === 'zehnerpotenz', JSON.stringify(r6.diag));
var r7 = gradeOne(tc, '2,247E-5', 'µN');
ok('SI-Zahl mit µN gewählt: falsch, Hinweis nennt passende Einheit N', !r7.ok && /passt zur Einheit N/.test(r7.diag.hint), JSON.stringify(r7.diag));
ok('Ergebnis in mN ebenfalls richtig', gradeOne(tc, '2,247E-2', 'mN').ok);
var tl = build('ladungsbilanz', { stoff: { name: 'Kupfer', sym: 'Cu', M: 63.55e-3, Z: 29 }, m: 10e-3, mUnit: 'g' });
var rl = Grade.gradeCalc(tl, [{ raw: '1,574E-1', unit: 'mol' }, { raw: '2,748E24', unit: '' }, { raw: '4,402E5', unit: 'As' }], { format: true });
ok('reine Zahl (ohne Einheit) wird akzeptiert', rl.fields[1].ok, JSON.stringify(rl.fields[1]));
ok('Text-Eingaben ohne Format-Option wie bisher', Grade.gradeCalc(tc, [String(fc.answer)]).fields[0].ok);
ok('fmtE(2.247e-5) = 2,247E-5', Grade.fmtE(2.247e-5) === '2,247E-5', Grade.fmtE(2.247e-5));
ok('fmtE(−1798) = −1,798E3', Grade.fmtE(-1798) === '−1,798E3', Grade.fmtE(-1798));
// Jedes Feld jedes Typs: Lösung in SI-E-Notation mit der SI-Einheit wird als richtig bewertet,
// die SI-Einheit steht in der Auswahlliste, und jede Liste enthält auch Einheiten anderer Größen.
var unitProblems = 0;
Object.keys(Tasks.CALC).forEach(function (id) {
  for (var k = 1; k <= 30; k++) {
    var task = Tasks.generate(id, RNG.create(k * 17 + 3));
    var inputs = task.fields.map(function (f) {
      var si = Grade.siOf(f.unit);
      var v = si === '°' ? f.answer : f.valueSI;
      return { raw: Grade.fmtE(v).replace('−', '-'), unit: si };
    });
    var res = Grade.gradeCalc(task, inputs, { format: true });
    task.fields.forEach(function (f, i) {
      var opts = Grade.unitOptions(f);
      var others = opts.filter(function (u) { return Grade.siOf(u) !== Grade.siOf(f.unit); });
      if (Grade.siOf(f.unit) === null || opts.indexOf(Grade.siOf(f.unit)) < 0 || others.length === 0 || !res.fields[i].ok) {
        unitProblems++;
        if (unitProblems <= 5) console.log('  FEHLER  ' + id + '.' + f.key + ' Einheit ' + f.unit + ': ' + JSON.stringify(res.fields[i]));
      }
    });
  }
});
ok('alle Felder: SI-Lösung in E-Notation wird akzeptiert, Auswahl vollständig', unitProblems === 0, unitProblems + ' Probleme');

// ---------------------------------------------------------------------
console.log('Zufallsklausuren');

// Prüft Aussagen-MC unabhängig vom Generator: genau eine Option passt zu den Wahrheitswerten.
function checkStatementMC(q, report) {
  var all = q.text + q.options.join('') + q.explanation;
  if (/NaN|undefined|Infinity/.test(all)) report('NaN/undefined im Text');
  if (!q.statementIds) return;
  var sts = q.statementIds.map(St.byId);
  if (q.typeId === 'aussage_kombi') {
    // erwartete Kombination selbst berechnen
    var nums = [];
    sts.forEach(function (st, i) { if (st.wahr) nums.push(i + 1); });
    var k = sts.length;
    var expected = nums.length === 0 ? 'keine' : nums.length === k ? 'alle' : nums.length === 1 ? 'nur ' + nums[0]
      : 'nur ' + nums.slice(0, -1).join(', ') + ' und ' + nums[nums.length - 1];
    var hits = q.options.filter(function (o) { return o === expected; }).length;
    if (hits !== 1 || q.options[q.correctIndex] !== expected) report('Kombination nicht eindeutig: erwartet ' + expected);
  } else {
    var askFalse = q.text.indexOf('<b>falsch</b>') >= 0;
    var matching = q.options.filter(function (o) {
      var st = sts.filter(function (x) { return x.text === o; })[0];
      return st && st.wahr === !askFalse;
    });
    if (matching.length !== 1 || matching[0] !== q.options[q.correctIndex]) report('nicht genau eine passende Aussage');
  }
}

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

  // Keine Aussage doppelt, Mischung laut CONFIG.mcMix
  var seenSt = {};
  exam.mc.forEach(function (q) {
    (q.statementIds || []).forEach(function (id) {
      if (seenSt[id]) bad('Seed ' + exam.seed + ': Aussage ' + id + ' doppelt');
      seenSt[id] = true;
    });
  });
  var CONFIG_ = require('../js/config.js');
  Object.keys(CONFIG_.mcMix).forEach(function (cat) {
    var cnt = exam.mc.filter(function (q) { return Tasks.MC[q.typeId].cat === cat; }).length;
    if (cnt < CONFIG_.mcMix[cat]) bad('Seed ' + exam.seed + ': nur ' + cnt + '× ' + cat);
  });

  exam.mc.forEach(function (q) {
    checkStatementMC(q, function (m) { bad('Seed ' + exam.seed + ' ' + q.typeId + ': ' + m); });
    var distinct = new Set(q.options).size === q.options.length;
    var oneCorrect = q.correctIndex >= 0 && q.correctIndex < q.options.length;
    if (!distinct || !oneCorrect) bad('Seed ' + exam.seed + ' MC ' + q.typeId + ': Antworten nicht eindeutig');
  });
  exam.calc.forEach(function (c) {
    c.fields.forEach(function (f) {
      var a = Math.abs(f.answer);
      if (!isFinite(f.answer) || !isFinite(f.valueSI)) bad('Seed ' + exam.seed + ' ' + c.typeId + '.' + f.key + ': NaN/Infinity');
      else if (a === 0 || (!f.bigOk && (a > 1e15 || Math.abs(f.valueSI) > 1e15))) bad('Seed ' + exam.seed + ' ' + c.typeId + '.' + f.key + ': unplausibel ' + f.answer);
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
        checkStatementMC(task, function (m) { throw new Error(m); });
        if (task.optionKinds) task.optionKinds.forEach(function (k, i) {
          var allowed = ['exponent', 'flaechenfaktor', 'praefix', 'einheit'];
          if ((i === task.correctIndex) !== (k === null) || (k !== null && allowed.indexOf(k) < 0)) throw new Error('Fehlerart je Option falsch: ' + k);
        });
        if (task.typeId === 'umrechnung') {
          // unabhängige Probe: richtige Option = Zahl · UNITS[Einheit] / UNITS[SI-Einheit]
          var mm = task.text.replace(/<[^>]+>/g, '').match(/Rechnen Sie (\d)\s(\S+) in (\S+) um/);
          var expectSI = Number(mm[1]) * Grade.UNITS[mm[2]] / (Grade.UNITS[mm[3]] || 1);
          var opt = task.options[task.correctIndex].replace(/<[^>]+>/g, ' ').replace('−', '-');
          var om = opt.match(/^(\d)(?:·10 (-?\d+))?/);
          var got = Number(om[1]) * Math.pow(10, om[2] ? Number(om[2]) : 0);
          if (mm[2] in Grade.UNITS && mm[3] in Grade.UNITS && Math.abs(got / expectSI - 1) > 1e-9) throw new Error('Umrechnung ' + task.text + ' -> ' + opt);
        }
        if (task.figure && /NaN|undefined|Infinity/.test(task.figure)) throw new Error('MC-Abbildung enthält NaN/undefined');
      } else {
        task.fields.forEach(function (f) {
          if (!isFinite(f.answer) || f.answer === 0 || (!f.bigOk && Math.abs(f.valueSI) > 1e15)) throw new Error(f.key + ' = ' + f.answer);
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
// ---------------------------------------------------------------------
// MC mit Abbildung (Altklausur-Typen): richtige Antwort unabhängig nachrechnen
console.log('\nMC mit Abbildung (unabhängige Probe)');
var ARROWS = '→↗↑↖←↙↓↘';
function plain(h) { return h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>'); }
// Richtung eines Vektors als Pfeil, oder '0' bei (fast) null, oder '?' wenn keine der 8 Richtungen
function arrowOf(vx, vy) {
  var m = Math.hypot(vx, vy);
  if (m < 1e-9) return '0';
  var deg = Math.atan2(vy, vx) * 180 / Math.PI;
  var k = Math.round(deg / 45);
  if (Math.abs(deg - 45 * k) > 0.01) return '?';
  return ARROWS[((k % 8) + 8) % 8];
}
var altProblems = 0;
function altBad(id, seed, msg) {
  altProblems++;
  if (altProblems <= 10) console.log('  FEHLER  ' + id + ' (Seed ' + seed + '): ' + msg);
}
for (var as = 1; as <= 300; as++) {
  // Richtung der Kraft: Coulomb mit echten Konstanten, Ladung q im Ursprung, a = 1 cm
  var tk = Tasks.fromSeed('richtung_kraft', as);
  var Fk = { x: 0, y: 0 };
  tk.data.others.forEach(function (o) {
    var Ev = Phys.pointFieldVec(o.n * 1e-9, o.x * 0.01, o.y * 0.01, 0, 0);
    Fk.x += tk.data.q * 1e-9 * Ev.x;
    Fk.y += tk.data.q * 1e-9 * Ev.y;
  });
  if (plain(tk.options[tk.correctIndex])[0] !== arrowOf(Fk.x, Fk.y)) altBad('richtung_kraft', as, 'erwartet ' + arrowOf(Fk.x, Fk.y));

  // Kreisbögen: Feld im Mittelpunkt durch Summe über 4000 kleine Punktladungen pro Bogen
  var tb = Tasks.fromSeed('richtung_bogen', as);
  var Eb = { x: 0, y: 0 }, R = 0.1, nEl = 4000;
  tb.data.arcs.forEach(function (a) {
    for (var e = 0; e < nEl; e++) {
      var th = (a.q + (e + 0.5) / nEl) * Math.PI / 2;
      var dq = a.sign * 1e-9 * R * (Math.PI / 2) / nEl;
      var Ev = Phys.pointFieldVec(dq, R * Math.cos(th), R * Math.sin(th), 0, 0);
      Eb.x += Ev.x;
      Eb.y += Ev.y;
    }
  });
  var scale = 1e-9 * Phys.K / R;
  var arB = Math.hypot(Eb.x, Eb.y) < 1e-6 * scale ? '0' : arrowOf(Math.round(Eb.x / scale * 1e4) / 1e4, Math.round(Eb.y / scale * 1e4) / 1e4);
  var gotB = plain(tb.options[tb.correctIndex]);
  if ((arB === '0') !== (gotB.indexOf('E = 0') === 0) || (arB !== '0' && gotB[0] !== arB)) altBad('richtung_bogen', as, 'erwartet ' + arB + ', gewählt ' + gotB);

  // Tabelle: Werte direkt aus C = εA/d berechnen
  var tt = Tasks.fromSeed('trend_tabelle', as);
  var ch = tt.data.change;
  var st = function (A, d, er) {
    var C = Phys.EPS0 * er * A / d;
    var U = tt.data.fixed === 'U' ? 100 : 1e-8 / C;
    var Q = C * U;
    return { C: C, Q: Q, U: U, E: U / d, D: Q / A, W: Q * U / 2 };
  };
  var b0 = st(1, 1, ch === 'diel_aus' ? 3 : 1);
  var a0 = st(ch === 'A_gross' ? 2 : 1, ch === 'd_gross' ? 2 : (ch === 'd_klein' ? 0.5 : 1), ch === 'diel_ein' ? 3 : 1);
  var expT = ['C', 'Q', 'U', 'E', 'D', 'W'].map(function (x) {
    var r = a0[x] / b0[x];
    return x + ' ' + (Math.abs(r - 1) < 1e-9 ? '=' : (r > 1 ? '↑' : '↓'));
  }).join('');
  if (plain(tt.options[tt.correctIndex]) !== expT) altBad('trend_tabelle', as, plain(tt.options[tt.correctIndex]) + ' statt ' + expT);

  // Feldbild
  var tf = Tasks.fromSeed('feldbild', as);
  var gotF = plain(tf.options[tf.correctIndex]);
  if (tf.data.variant === 'ladung') {
    var expF = 'Q1 ' + (tf.data.q1 > 0 ? '>' : '<') + ' 0, Q2 ' + (tf.data.q2 > 0 ? '>' : '<') + ' 0, |Q1| ' +
      (Math.abs(tf.data.q1) > Math.abs(tf.data.q2) ? '>' : (Math.abs(tf.data.q1) < Math.abs(tf.data.q2) ? '<' : '=')) + ' |Q2|';
    if (gotF !== expF) altBad('feldbild', as, gotF + ' statt ' + expF);
  } else {
    var Ef = function (P) {
      var x1 = P.x + 1, x2 = P.x - 1;
      var e1 = tf.data.q1 / Math.pow(x1 * x1 + P.y * P.y, 1.5), e2 = tf.data.q2 / Math.pow(x2 * x2 + P.y * P.y, 1.5);
      return Math.hypot(e1 * x1 + e2 * x2, (e1 + e2) * P.y);
    };
    var expE = Ef(tf.data.A) > Ef(tf.data.B) ? '|EA| > |EB|' : '|EA| < |EB|';
    if (gotF !== expE) altBad('feldbild', as, gotF + ' statt ' + expE);
  }

  // Rangfolge: Beträge mit echten Konstanten
  var tr = Tasks.fromSeed('rangfolge', as);
  var mags = tr.data.panels.map(function (cs) {
    var F = { x: 0, y: 0 };
    cs.forEach(function (o) {
      var Ev = Phys.pointFieldVec(o.n * 1e-9, o.x * 0.01, o.y * 0.01, 0, 0);
      F.x += Ev.x; F.y += Ev.y;
    });
    return Math.hypot(F.x, F.y);
  });
  var expR = [0, 1, 2, 3].sort(function (i, j) { return mags[j] - mags[i]; }).map(function (i) { return 'ABCD'[i]; }).join(' > ');
  if (tr.options[tr.correctIndex] !== expR) altBad('rangfolge', as, tr.options[tr.correctIndex] + ' statt ' + expR);

  // Ersatzschaltbild: erwartete Formel je Anordnung (von Hand festgelegt)
  var te = Tasks.fromSeed('ersatzschaltbild', as);
  var EXP_ESB = {
    reihe2: 'stetig an der Grenzfläche: D', parallel2: 'stetig an der Grenzfläche: E',
    oben_voll: 'C1 in Reihe mit (C2 ∥ C3)', unten_voll: '(C1 ∥ C2) in Reihe mit C3',
    links_voll: 'C1 ∥ (C2 in Reihe mit C3)', rechts_voll: '(C1 in Reihe mit C2) ∥ C3'
  };
  var gotE = te.options[te.correctIndex];
  var circ = gotE.match(/<svg[\s\S]*<\/svg>/)[0];
  var txt = plain(gotE.replace(/<svg[\s\S]*<\/svg>/, '')).trim();
  var layoutE = te.data.layout;
  if (layoutE === 'reihe2' || layoutE === 'parallel2') {
    // Reihe: beide Kondensatoren auf derselben Höhe; parallel: übereinander
    var ys = (circ.match(/<line x1="[\d.]+" y1="([\d.]+)" x2="[\d.]+" y2="[\d.]+" class="thick"/g) || []).map(function (l) { return l.match(/y1="([\d.]+)"/)[1]; });
    var oneRow = new Set(ys).size === 1;
    if (txt !== EXP_ESB[layoutE] || oneRow !== (layoutE === 'reihe2')) altBad('ersatzschaltbild', as, layoutE + ': ' + txt);
  } else {
    var title = plain(te.explanation).match(/Hier: (.*)\.$/)[1];
    if (title !== EXP_ESB[layoutE]) altBad('ersatzschaltbild', as, layoutE + ': ' + title);
  }
}
ok('MC mit Abbildung: 6 Typen × 300 unabhängig nachgerechnet', altProblems === 0, altProblems + ' Probleme');
if (altProblems === 0) console.log('  ok      Richtung Kraft/Bogen, Tabelle, Feldbild, Rangfolge, Ersatzschaltbild je 300× bestätigt');

console.log('\nAussagen-, Einheiten- und Umrechnungsbank (statements.js)');
var stIds = {};
var stBad = [];
St.STATEMENTS.forEach(function (s) {
  if (!s.id || stIds[s.id]) stBad.push('doppelte/fehlende id ' + s.id);
  stIds[s.id] = true;
  if (typeof s.text !== 'string' || s.text.length < 10) stBad.push(s.id + ': Text');
  if (typeof s.wahr !== 'boolean') stBad.push(s.id + ': Wahrheitswert');
  if (typeof s.erklaerung !== 'string' || s.erklaerung.length < 10) stBad.push(s.id + ': Erklärung');
  if (St.THEMES.indexOf(s.thema) < 0) stBad.push(s.id + ': Thema ' + s.thema);
});
ok('Aussagen: ' + St.STATEMENTS.length + ' Einträge mit Text, Wahrheitswert, Thema und Erklärung (mind. 60)', stBad.length === 0 && St.STATEMENTS.length >= 60, stBad.join('; '));
var perTheme = St.THEMES.map(function (t) {
  var w = St.STATEMENTS.filter(function (s) { return s.thema === t && s.wahr; }).length;
  var f = St.STATEMENTS.filter(function (s) { return s.thema === t && !s.wahr; }).length;
  return { t: t, w: w, f: f };
});
ok('jedes Thema hat mind. 3 wahre und 3 falsche Aussagen', perTheme.every(function (x) { return x.w >= 3 && x.f >= 3; }), JSON.stringify(perTheme));

// SI-Basisdarstellung unabhängig parsen: "kg·m²/(A·s³)" -> [kg, m, s, A]
function parseSI(str) {
  var d = [0, 0, 0, 0];
  if (/einheitenlos/.test(str)) return d;
  var SUP = { '²': 2, '³': 3, '⁴': 4 };
  var halves = str.replace(/[()]/g, '').split('/');
  halves.forEach(function (h, side) {
    h.split('·').forEach(function (tok) {
      var m = tok.match(/^(kg|m|s|A)([²³⁴]?)$/);
      if (!m) throw new Error('unbekannt: ' + tok);
      var idx = { kg: 0, m: 1, s: 2, A: 3 }[m[1]];
      d[idx] += (side === 0 ? 1 : -1) * (m[2] ? SUP[m[2]] : 1);
    });
  });
  return d;
}
var ubBad = St.UNIT_BANK.filter(function (u) { return JSON.stringify(parseSI(u.si)) !== JSON.stringify(u.dim); });
ok('Einheitenbank: SI-Darstellung passt zur Dimension (' + St.UNIT_BANK.length + ' Größen)', ubBad.length === 0, ubBad.map(function (u) { return u.id; }).join(', '));
// Dimensionen gegeneinander prüfen: E = U/m, C = Q/U, ε = C/m, W = Q·U, w = W/m³, F = Q·E
function dimOp(a, b, s) { return a.map(function (x, i) { return x + s * b[i]; }); }
var DB = {};
St.UNIT_BANK.forEach(function (u) { DB[u.id] = u.dim; });
var mDim = [0, 1, 0, 0];
ok('Einheitenbank: Dimensionen untereinander konsistent',
  JSON.stringify(DB.E) === JSON.stringify(dimOp(DB.U, mDim, -1)) &&
  JSON.stringify(DB.C) === JSON.stringify(dimOp(DB.Q, DB.U, -1)) &&
  JSON.stringify(DB.eps0) === JSON.stringify(dimOp(DB.C, mDim, -1)) &&
  JSON.stringify(DB.W) === JSON.stringify(dimOp(DB.Q, DB.U, 1)) &&
  JSON.stringify(DB.w) === JSON.stringify(dimOp(DB.W, [0, 3, 0, 0], -1)) &&
  JSON.stringify(DB.F) === JSON.stringify(dimOp(DB.Q, DB.E, 1)) &&
  JSON.stringify(DB.P) === JSON.stringify(dimOp(DB.W, [0, 0, 1, 0], -1)));

// Umrechnungen: unabhängig von Hand hinterlegte Exponenten
var CONV_EXPECTED = { 'pF': -12, 'nF': -9, 'µF': -6, 'mm': -3, 'cm': -2, 'mm²': -6, 'cm²': -4, 'mm³': -9, 'cm³': -6,
  'µAs/cm²': -2, 'nAs/mm': -6, 'kV/cm': 5, 'mV/µm': 3, 'nAs/cm³': -3, 'µs': -6, 'ms': -3, 'kV': 3, 'mV': -3 };
var convBad = St.CONVERSIONS.filter(function (c) { return St.conversionExponent(c) !== CONV_EXPECTED[c.text]; });
ok('Umrechnungen: ' + St.CONVERSIONS.length + ' Exponenten stimmen mit der Probe überein', convBad.length === 0 && St.CONVERSIONS.length === Object.keys(CONV_EXPECTED).length,
  convBad.map(function (c) { return c.text + ' ' + St.conversionExponent(c); }).join(', '));
// zweite Probe über die Einheitentabelle von grade.js, wo vorhanden
var convBad2 = St.CONVERSIONS.filter(function (c) {
  if (!(c.text in Grade.UNITS) || !(c.siUnit in Grade.UNITS)) return false;
  return Math.abs(Grade.UNITS[c.text] / Grade.UNITS[c.siUnit] / Math.pow(10, St.conversionExponent(c)) - 1) > 1e-9;
});
ok('Umrechnungen: Probe mit Einheitentabelle aus grade.js', convBad2.length === 0, convBad2.map(function (c) { return c.text; }).join(', '));
ok('Umrechnungen: mind. 3 falsche Exponenten je Eintrag', St.CONVERSIONS.every(function (c) { return St.conversionMistakes(c).length >= 3; }));

// Dimensionsprobe: richtige Formeln stimmen, Fehlervarianten nicht
var formBad = [];
St.FORMULAS.forEach(function (f) {
  var lhs = JSON.stringify(St.DIM[f.lhs]);
  if (JSON.stringify(St.formulaDim(f.f)) !== lhs) formBad.push(f.name + ' (richtig stimmt nicht)');
  f.wrong.forEach(function (w) { if (JSON.stringify(St.formulaDim(w.f)) === lhs) formBad.push(f.name + ': ' + w.html); });
});
ok('Formeln: ' + St.FORMULAS.length + ' richtige stimmen dimensionsmäßig, alle Varianten nicht', formBad.length === 0, formBad.join('; '));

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
// index.html: alle Skripte und das Stylesheet tragen dieselbe Versionsnummer (?v=…),
// damit der Browser nach einer Veröffentlichung keine alten Dateien aus dem Cache mischt.
var htmlSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
var assetTags = htmlSrc.match(/(src|href)="(js\/[a-z]+\.js|style\.css)[^"]*"/g) || [];
var versions = assetTags.map(function (t) { var m = t.match(/\?v=([^"]+)"/); return m ? m[1] : null; });
var allVersioned = assetTags.length >= 11 && versions.every(function (v) { return v && v === versions[0]; });
ok('index.html: alle Dateien mit gleicher Version ?v=' + versions[0], allVersioned, versions.join(', '));

console.log('\n' + passed + ' bestanden, ' + failed + ' fehlgeschlagen');
process.exit(failed === 0 ? 0 : 1);
