// physics.js: reine Formelfunktionen der Elektrostatik (Stoff bis Kapitel 1.17).
// Alle Eingaben und Ausgaben in SI: m, m², As, V, F, N, J.
// epsR (ε_r) ist immer optional; ohne Angabe gilt Vakuum (ε_r = 1).
// Stellen mit "SKRIPT-CHECK" bitte gegen das Skript halten (Energie, Kraft, Grenzflächen).

var Phys = (function () {

  // ---------- Konstanten ----------
  var EPS0 = 8.854e-12;              // elektrische Feldkonstante ε₀ [As/(Vm)]
  var K = 1 / (4 * Math.PI * EPS0);  // 1/(4πε₀) = 8,988·10⁹ [Vm/As]
  var E_CHARGE = 1.602e-19;          // Elementarladung e [As]
  var N_A = 6.022e23;                // Avogadro-Konstante [1/mol]
  var G_GRAV = 6.674e-11;            // Gravitationskonstante [Nm²/kg²]
  var G_EARTH = 9.81;                // Fallbeschleunigung g [m/s²]
  var M_E = 9.109e-31;               // Elektronenmasse [kg]
  var M_P = 1.673e-27;               // Protonenmasse [kg]

  // ε = ε₀·ε_r  [As/(Vm)]
  function eps(epsR) {
    if (epsR === undefined) epsR = 1;
    return EPS0 * epsR;
  }

  // ---------- Coulomb und Feld von Punktladungen ----------

  // Coulomb-Gesetz: Kraft zwischen zwei Punktladungen
  // F = Q₁·Q₂ / (4π ε₀ ε_r r²)   [N]
  // Vorzeichen: F > 0 abstoßend, F < 0 anziehend.
  // SKRIPT-CHECK (Kraft)
  function coulombForce(Q1, Q2, r, epsR) {
    return Q1 * Q2 / (4 * Math.PI * eps(epsR) * r * r);
  }

  // Feldstärke einer Punktladung (mit Vorzeichen von Q, positiv = radial nach außen)
  // E = Q / (4π ε₀ ε_r r²)   [V/m]
  function pointField(Q, r, epsR) {
    return Q / (4 * Math.PI * eps(epsR) * r * r);
  }

  // Feldvektor einer Punktladung Q am Ort (qx, qy) im Aufpunkt P(px, py)
  // E⃗ = Q / (4π ε r²) · e⃗_r   mit e⃗_r = (P − Ort von Q) / r   [V/m]
  function pointFieldVec(Q, qx, qy, px, py, epsR) {
    var dx = px - qx;
    var dy = py - qy;
    var r = Math.sqrt(dx * dx + dy * dy);
    var E = pointField(Q, r, epsR);
    return { x: E * dx / r, y: E * dy / r };
  }

  // Superposition: E⃗_ges = Σ E⃗_i   [V/m]
  // charges: Liste von { Q, x, y }
  function superposition(charges, px, py, epsR) {
    var sum = { x: 0, y: 0 };
    for (var i = 0; i < charges.length; i++) {
      var c = charges[i];
      var Ei = pointFieldVec(c.Q, c.x, c.y, px, py, epsR);
      sum.x += Ei.x;
      sum.y += Ei.y;
    }
    return sum;
  }

  // ---------- Gaußscher Satz: ∮ D·dA = Q_ein ----------

  // Kugel mit homogener Raumladung ϱ und Radius R: Gesamtladung
  // Q = ϱ · (4/3) π R³   [As]
  function sphereCharge(rho, R) {
    return rho * 4 / 3 * Math.PI * R * R * R;
  }

  // Homogen geladene Kugel, innen (r ≤ R):
  // D·4πr² = ϱ·(4/3)πr³  =>  E = ϱ r / (3 ε)   [V/m]
  function sphereFieldInside(rho, r, epsR) {
    return rho * r / (3 * eps(epsR));
  }

  // Homogen geladene Kugel, außen (r ≥ R): wie Punktladung
  // E = Q / (4π ε r²)   [V/m]
  function sphereFieldOutside(Q, r, epsR) {
    return pointField(Q, r, epsR);
  }

  // Linienladung λ (Gauß-Zylinder: Mantel 2πρl, Deckel tragen nichts bei)
  // D·2πρl = λ·l  =>  E = λ / (2π ε ρ)   [V/m]
  function lineField(lambda, rho, epsR) {
    return lambda / (2 * Math.PI * eps(epsR) * rho);
  }

  // Unendlich ausgedehnte Platte mit Flächenladung σ
  // E = σ / (2 ε)   [V/m]
  function planeField(sigma, epsR) {
    return sigma / (2 * eps(epsR));
  }

  // ---------- Potential, Spannung, Arbeit ----------

  // Potential einer Punktladung (Bezug φ(∞) = 0)
  // φ = Q / (4π ε r)   [V]
  function pointPotential(Q, r, epsR) {
    return Q / (4 * Math.PI * eps(epsR) * r);
  }

  // Arbeit des Feldes an einer Ladung q zwischen Punkt 1 und 2
  // W₁₂ = q · U₁₂ = q · (φ₁ − φ₂)   [J]
  function work(q, U12) {
    return q * U12;
  }

  // Spannung im Feld einer Linienladung zwischen ρ₁ und ρ₂
  // U₁₂ = λ / (2π ε) · ln(ρ₂/ρ₁)   [V]
  function lineVoltage(lambda, rho1, rho2, epsR) {
    return lambda / (2 * Math.PI * eps(epsR)) * Math.log(rho2 / rho1);
  }

  // ---------- Kapazität ----------

  // Plattenkondensator: C = ε A / d   [F]
  function plateCapacitance(A, d, epsR) {
    return eps(epsR) * A / d;
  }

  // Kugelkondensator: C = 4π ε · r_i r_a / (r_a − r_i)   [F]
  function sphereCapacitance(ri, ra, epsR) {
    return 4 * Math.PI * eps(epsR) * ri * ra / (ra - ri);
  }

  // Zylinderkondensator: C = 2π ε l / ln(r_a / r_i)   [F]
  function cylinderCapacitance(l, ri, ra, epsR) {
    return 2 * Math.PI * eps(epsR) * l / Math.log(ra / ri);
  }

  // Reihenschaltung: 1/C = 1/C₁ + 1/C₂   [F]
  // (Schichtung mit Feld DURCH die Grenzfläche, D stetig)  SKRIPT-CHECK (Grenzfläche)
  function seriesC(C1, C2) {
    return 1 / (1 / C1 + 1 / C2);
  }

  // Parallelschaltung: C = C₁ + C₂   [F]
  // (Schichtung mit Feld ENTLANG der Grenzfläche, E stetig)  SKRIPT-CHECK (Grenzfläche)
  function parallelC(C1, C2) {
    return C1 + C2;
  }

  // ---------- Energie und Kraft ----------

  // Energie im Kondensator: W = ½ C U²   [J]
  // SKRIPT-CHECK (Energie)
  function energyCU(C, U) {
    return 0.5 * C * U * U;
  }

  // Energie im Kondensator: W = Q² / (2C)   [J]
  // SKRIPT-CHECK (Energie)
  function energyQC(Q, C) {
    return Q * Q / (2 * C);
  }

  // Energiedichte: w = ½ ε E²   [J/m³]
  // SKRIPT-CHECK (Energie)
  function energyDensity(E, epsR) {
    return 0.5 * eps(epsR) * E * E;
  }

  // Kraft zwischen den Platten eines Plattenkondensators
  // F = Q² / (2 ε A) = ½ Q E   [N]   (anziehend)
  // SKRIPT-CHECK (Kraft)
  function plateForce(Q, A, epsR) {
    return Q * Q / (2 * eps(epsR) * A);
  }

  // ---------- Ladungsbilanz und Gravitation (Blatt 1) ----------

  // Ladung aller Elektronen in einer Stoffmenge:
  // n = m/M [mol],  N = n·N_A,  N_e = Z·N,  Q = N_e·e   [As]
  // m: Masse [kg], M: molare Masse [kg/mol], Z: Ordnungszahl (Elektronen je Atom)
  function electronCharge(m, M, Z) {
    var n = m / M;
    var N = n * N_A;
    var Ne = Z * N;
    return { n: n, N: N, Ne: Ne, Q: Ne * E_CHARGE };
  }

  // Gravitationsgesetz: F = G·m₁·m₂ / r²   [N]
  function gravityForce(m1, m2, r) {
    return G_GRAV * m1 * m2 / (r * r);
  }

  return {
    EPS0: EPS0, K: K, E_CHARGE: E_CHARGE, eps: eps,
    N_A: N_A, G_GRAV: G_GRAV, G_EARTH: G_EARTH, M_E: M_E, M_P: M_P,
    electronCharge: electronCharge, gravityForce: gravityForce,
    coulombForce: coulombForce, pointField: pointField, pointFieldVec: pointFieldVec,
    superposition: superposition,
    sphereCharge: sphereCharge, sphereFieldInside: sphereFieldInside,
    sphereFieldOutside: sphereFieldOutside, lineField: lineField, planeField: planeField,
    pointPotential: pointPotential, work: work, lineVoltage: lineVoltage,
    plateCapacitance: plateCapacitance, sphereCapacitance: sphereCapacitance,
    cylinderCapacitance: cylinderCapacitance, seriesC: seriesC, parallelC: parallelC,
    energyCU: energyCU, energyQC: energyQC, energyDensity: energyDensity, plateForce: plateForce
  };
})();

if (typeof module !== 'undefined') module.exports = Phys;
