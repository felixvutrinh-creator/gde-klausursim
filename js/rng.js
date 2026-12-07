// rng.js: seedbarer Zufallsgenerator und kleine Hilfsfunktionen.
// Gleicher Seed -> exakt dieselbe Klausur (Seed steht im URL-Hash #seed=...).

var RNG = (function () {

  // mulberry32: einfacher 32-Bit-Zufallsgenerator.
  // Liefert eine Funktion, die bei jedem Aufruf eine Zahl in [0, 1) zurückgibt.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Erzeugt ein Zufallsobjekt mit den Hilfsfunktionen, die die Aufgaben brauchen.
  function create(seed) {
    var next = mulberry32(seed);

    // Ganzzahl zwischen min und max (beide eingeschlossen)
    function randInt(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    }

    // Ein zufälliges Element aus einer Liste
    function pick(list) {
      return list[Math.floor(next() * list.length)];
    }

    // Gemischte KOPIE einer Liste (Fisher-Yates)
    function shuffle(list) {
      var a = list.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(next() * (i + 1));
        var tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
      }
      return a;
    }

    // +1 oder -1 mit gleicher Wahrscheinlichkeit
    function sign() {
      return next() < 0.5 ? -1 : 1;
    }

    return { next: next, randInt: randInt, pick: pick, shuffle: shuffle, sign: sign };
  }

  // Neuer zufälliger Seed (nur hier wird Math.random benutzt)
  function newSeed() {
    return 1 + Math.floor(Math.random() * 999999999);
  }

  return { create: create, newSeed: newSeed };
})();

if (typeof module !== 'undefined') module.exports = RNG;
