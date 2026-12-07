// mathtype.js: setzt Formelzeichen wie im Skript: Variablen kursiv (E, Q, r, ε, ϱ …),
// Zahlen, Einheiten, Funktionsnamen (ln, atan2) und Operatoren (π, Δ, Σ) gerade.
// Nur Optik. Wird von ui.js (Seite) und figures.js (Abbildungen) benutzt.
//
// Regeln:
//   - Einzelner Buchstabe -> Variable (kursiv), außer er ist eine Einheit hinter einer Zahl ("6 m").
//   - Buchstabenfolge mit griechischem Buchstaben ("εA", "2πρl") -> jeder Buchstabe einzeln.
//   - 2–3 Großbuchstaben ("CU", "QE") -> Produkt von Variablen.
//   - sonst ein Wort ("Kraft", "ln", "nAs") -> gerade.
//   - Nach "Zahl + Leerzeichen" folgt eine Einheit ("3 nAs", "100 kV/m") -> gerade.

var MathType = (function () {

  var OPERATORS = 'πΔΣ∮∫∂';
  var UNIT_WORDS = ['m', 'cm', 'mm', 'µm', 'km', 'A', 'As', 'mAs', 'µAs', 'nAs', 'pAs', 's', 'V', 'kV', 'mV', 'MV',
    'F', 'µF', 'nF', 'pF', 'N', 'mN', 'µN', 'nN', 'pN', 'fN', 'J', 'mJ', 'µJ', 'nJ', 'W', 'Ws', 'VAs', 'Vm', 'Vs',
    'mol', 'mmol', 'g', 'mg', 'kg', 'nm', 'kAs', 'MAs'];
  // Abkürzungen aus Großbuchstaben, die keine Variablenprodukte sind
  var ABBREVIATIONS = ['MC', 'RAD', 'DEG', 'SI', 'TU'];

  function isLetter(ch) { return /[A-Za-zÄÖÜäöüßµα-ωΑ-Ωϱϑϕ]/.test(ch); }
  function isGreek(ch) { return /[α-ωΑ-Ωϱϑϕ]/.test(ch); }
  function isDigit(ch) { return /[0-9⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(ch); }

  // Zustand, der über mehrere Textstücke hinweg gilt (z. B. "10" + <sup>−12</sup> + " As")
  function newState() {
    return { lastNumber: false, unitNext: false, inUnit: false };
  }

  // Zerlegt text in Stücke [{ text, italic }]. state wird fortgeschrieben.
  function split(text, state) {
    var out = [];
    function push(s, italic) {
      var last = out[out.length - 1];
      if (last && last.italic === italic) last.text += s;
      else out.push({ text: s, italic: italic });
    }
    var i = 0;
    while (i < text.length) {
      var ch = text[i];

      if (isLetter(ch)) {
        var j = i;
        while (j < text.length && isLetter(text[j])) j++;
        var word = text.slice(i, j);
        if (state.inUnit || (state.unitNext && UNIT_WORDS.indexOf(word) >= 0)) {
          push(word, false);                 // Einheit
          state.inUnit = true;
        } else if (isAbbreviation(text, i, word) || ABBREVIATIONS.indexOf(word) >= 0) {
          push(word, false);
        } else if (word.length === 1) {
          push(word, OPERATORS.indexOf(word) < 0);
        } else if (/[α-ωΑ-Ωϱϑϕ]/.test(word) || /^[A-Z]{2,3}$/.test(word)) {
          for (var k = 0; k < word.length; k++) push(word[k], OPERATORS.indexOf(word[k]) < 0);
        } else {
          push(word, false);                 // normales Wort
        }
        state.unitNext = false;
        state.lastNumber = false;
        i = j;
        continue;
      }

      if (isDigit(ch)) {
        var n = i;
        while (n < text.length && (isDigit(text[n]) || ((text[n] === ',' || text[n] === '.') && isDigit(text[n + 1] || '')))) n++;
        push(text.slice(i, n), false);
        state.lastNumber = true;
        state.unitNext = false;
        state.inUnit = false;
        i = n;
        continue;
      }

      // alles andere: Leerzeichen, Satzzeichen, Rechenzeichen
      if (/\s/.test(ch)) {
        if (state.lastNumber) state.unitNext = true;
        state.inUnit = false;
      } else if (state.inUnit && /[\/()²³·⁻]/.test(ch)) {
        // gehört noch zur Einheit, z. B. "As/(Vm)" oder "m²"
      } else if (ch === '⁻' || ch === '·') {
        // "10⁻⁹" bzw. "3·10": Zahl geht weiter
      } else {
        state.lastNumber = false;
        state.unitNext = false;
        state.inUnit = false;
      }
      push(ch, false);
      i++;
    }
    return out;
  }

  // "z. B." soll nicht kursiv werden
  function isAbbreviation(text, i, word) {
    if (word === 'z' && text.substr(i, 5) === 'z. B.') return true;
    if (word === 'B' && text.substr(i - 3, 5) === 'z. B.') return true;
    return false;
  }

  return { split: split, newState: newState };
})();

if (typeof module !== 'undefined') module.exports = MathType;
