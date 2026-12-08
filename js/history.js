// history.js: Lernverlauf. Speichert Ergebnisse und falsche Antworten und wählt
// für den Fehlermodus Aufgabentypen aus, bei denen oft Fehler passieren.
// Reine Funktionen auf einem Objekt "stats"; das Lesen/Schreiben in localStorage macht ui.js.
//
// Aufbau von stats:
//   exams: [{ date, seed, score, max }]           Klausurergebnisse
//   kinds: { fehlerart: Anzahl }                  Fehlerarten gesamt
//   types: { typeId: { right, wrong } }           Trefferquote je Aufgabentyp
//   wrong: [{ date, mode, typeId, seed, kinds, items }]   falsche Antworten, neueste zuerst
//          items: [{ label, user, userUnit (gewählte Einheit), correct, unit, kind, hint }]

var History = (function () {

  var MAX_WRONG = 300;   // so viele falsche Antworten werden höchstens aufgehoben

  // Leeres bzw. vervollständigtes stats-Objekt (ältere Versionen hatten nur exams und kinds)
  function normalize(stats) {
    stats = stats || {};
    if (!stats.exams) stats.exams = [];
    if (!stats.kinds) stats.kinds = {};
    if (!stats.types) stats.types = {};
    if (!stats.wrong) stats.wrong = [];
    return stats;
  }

  // Trägt das Ergebnis einer bewerteten Aufgabe ein.
  // task: Aufgabe (mit typeId, seed), res: Ergebnis aus Grade.gradeCalc / gradeMC, mode: 'klausur' | 'uebung' | 'fehler'
  function record(stats, task, res, mode) {
    normalize(stats);
    var t = stats.types[task.typeId] || { right: 0, wrong: 0 };
    stats.types[task.typeId] = t;
    if (res.correct) {
      t.right++;
      return stats;
    }
    t.wrong++;

    // Fehlerarten dieser Aufgabe ("leer" nur einmal pro Aufgabe)
    var items = [];
    var kinds = [];
    if (task.kind === 'mc') {
      var kindMC = res.diag ? res.diag.kind : (res.chosen === null ? 'leer' : 'mc');
      kinds.push(kindMC);
      items.push({
        label: 'Antwort',
        user: res.chosen === null ? '(keine)' : task.options[res.chosen],
        correct: task.options[task.correctIndex],
        unit: '', kind: kindMC, hint: ''
      });
    } else {
      for (var i = 0; i < task.fields.length; i++) {
        var r = res.fields[i];
        if (r.ok) continue;
        var f = task.fields[i];
        var kind = r.diag ? r.diag.kind : 'unbekannt';
        if (kind !== 'leer' || kinds.indexOf('leer') < 0) kinds.push(kind);
        items.push({ label: f.label, user: r.raw, userUnit: r.unit, correct: f.answer, unit: f.unit, kind: kind, hint: r.diag ? r.diag.hint : '' });
      }
    }
    for (var k = 0; k < kinds.length; k++) stats.kinds[kinds[k]] = (stats.kinds[kinds[k]] || 0) + 1;

    stats.wrong.unshift({
      date: new Date().toISOString(),
      mode: mode,
      typeId: task.typeId,
      seed: task.seed,
      kinds: kinds,
      items: items
    });
    if (stats.wrong.length > MAX_WRONG) stats.wrong.length = MAX_WRONG;
    return stats;
  }

  // Gewicht eines Aufgabentyps für den Fehlermodus:
  // viele Fehler und schlechte Quote -> hohes Gewicht; richtige Lösungen senken es wieder.
  function weight(t) {
    if (!t || t.wrong === 0) return 0;
    var rate = t.wrong / (t.wrong + t.right);
    return t.wrong * rate;
  }

  // Liste der Schwächen, sortiert nach Gewicht: [{ typeId, right, wrong, weight }]
  function weakTypes(stats) {
    normalize(stats);
    var list = [];
    for (var id in stats.types) {
      var w = weight(stats.types[id]);
      if (w > 0) list.push({ typeId: id, right: stats.types[id].right, wrong: stats.types[id].wrong, weight: w });
    }
    list.sort(function (a, b) { return b.weight - a.weight; });
    return list;
  }

  // Zieht einen Aufgabentyp, gewichtet nach Schwäche. validIds: erlaubte Typen.
  // Gibt null zurück, wenn es noch keine Fehler gibt.
  function pickWeakType(stats, rng, validIds) {
    var list = weakTypes(stats).filter(function (x) { return validIds.indexOf(x.typeId) >= 0; });
    if (list.length === 0) return null;
    var total = 0;
    for (var i = 0; i < list.length; i++) total += list[i].weight;
    var r = rng.next() * total;
    for (var j = 0; j < list.length; j++) {
      r -= list[j].weight;
      if (r <= 0) return list[j].typeId;
    }
    return list[list.length - 1].typeId;
  }

  // Letzter gespeicherter Fehler zu einem Aufgabentyp (oder null)
  function lastWrong(stats, typeId) {
    normalize(stats);
    for (var i = 0; i < stats.wrong.length; i++) {
      if (stats.wrong[i].typeId === typeId) return stats.wrong[i];
    }
    return null;
  }

  return { normalize: normalize, record: record, weakTypes: weakTypes, pickWeakType: pickWeakType, lastWrong: lastWrong };
})();

if (typeof module !== 'undefined') module.exports = History;
