// config.js: Prüfungsformat an EINER Stelle einstellbar.
// (Annahme laut CLAUDE.md: 60 min, 10 MC + 10 Rechenaufgaben, Toleranz 1 %)

var CONFIG = {
  examMinutes: 60,      // Dauer der Klausur in Minuten
  numMC: 10,            // Anzahl Multiple-Choice-Fragen
  numCalc: 10,          // Anzahl Rechenaufgaben
  relTol: 0.01,         // relative Toleranz bei der Bewertung (0.01 = 1 %)
  // Mindestzahl MC-Fragen je Kategorie in einer Klausur (Rest wird frei gezogen)
  mcMix: { wahrfalsch: 3, einheit: 2, qualitativ: 2, bild: 1 },
  // Schreibweise der Ergebnisse wie in der echten Klausur: E-Notation mit 4 gültigen Ziffern.
  // strict: true -> falsche Schreibweise zählt als falsch; false -> nur Hinweis
  answerFormat: { sigDigits: 4, strict: true },
  diagTol: 0.02,        // Toleranz, mit der typische Fehler erkannt werden (etwas großzügiger)
  storageKey: 'gde-klausursim-stats-v1'  // Schlüssel für die Fehlerstatistik in localStorage
};

if (typeof module !== 'undefined') module.exports = CONFIG;
