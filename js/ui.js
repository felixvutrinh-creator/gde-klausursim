// ui.js: Seite aufbauen, Timer, Abgabe, Auswertung, Übungsmodus.
// Läuft nur im Browser (nutzt document, localStorage).

(function () {

  function $(id) { return document.getElementById(id); }

  // Kurze Namen für die Fehlerarten (für Hinweise und Statistik)
  var KIND_LABELS = {
    zehnerpotenz: 'Zehnerpotenz / Einheit falsch umgerechnet',
    kehrwert: 'Kehrwert (1/x)',
    faktor: 'Faktor 2, 4, ½, ¼, π, 4π …',
    eine_ladung: 'Nur eine Ladung (Feld statt Kraft)',
    vorzeichen: 'Vorzeichen',
    raddeg: 'RAD/DEG verwechselt',
    quadrant: 'Winkel im falschen Quadranten',
    formel: 'Typischer Ansatzfehler',
    unbekannt: 'Fehler nicht erkannt',
    leer: 'Keine / nicht lesbare Eingabe',
    mc: 'MC falsch beantwortet'
  };

  var state = {
    mode: 'exam',
    exam: null,
    submitted: false,
    timerId: null,
    endTime: 0
  };

  // =====================================================================
  //  URL-Hash: #seed=12345 (Klausur) oder #uebung (Übungsmodus)
  // =====================================================================

  function readHash() {
    var h = location.hash.replace(/^#/, '');
    var params = {};
    var parts = h.split('&');
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      var kv = parts[i].split('=');
      params[kv[0]] = kv.length > 1 ? kv[1] : '';
    }
    return params;
  }

  // Hash setzen, ohne dass die Seite neu lädt
  function setHash(h) {
    history.replaceState(null, '', '#' + h);
  }

  // =====================================================================
  //  Aufgaben-Karten rendern (gemeinsam für Klausur und Übung)
  // =====================================================================

  // Abbildung der Aufgabe (SVG aus figures.js), falls vorhanden
  function figureHtml(task) {
    return task.figure ? '<div class="figure">' + task.figure + '</div>' : '';
  }

  // MC-Karte. prefix macht die Namen der Radiobuttons eindeutig.
  function renderMC(task, number, prefix) {
    var li = document.createElement('li');
    li.className = 'task';
    var html = '<div class="task-head"><span class="num">Aufgabe ' + number + '</span><span class="mark"></span></div>' +
      '<div class="task-text">' + task.text + '</div>' + figureHtml(task) + '<ul class="options">';
    for (var i = 0; i < task.options.length; i++) {
      html += '<li><label><input type="radio" name="' + prefix + '" value="' + i + '"> <span>' +
        String.fromCharCode(65 + i) + ') ' + task.options[i] + '</span></label></li>';
    }
    html += '</ul><div class="explain" hidden></div>';
    li.innerHTML = html;
    return li;
  }

  // Rechen-Karte mit einem Eingabefeld pro gesuchter Größe.
  function renderCalc(task, number) {
    var li = document.createElement('li');
    li.className = 'task';
    var html = '<div class="task-head"><span class="num">Aufgabe ' + number + '</span>' +
      '<span class="type">' + task.title + '</span><span class="mark"></span></div>' +
      '<div class="task-text">' + task.text + '</div>' + figureHtml(task) + '<div class="fields">';
    for (var i = 0; i < task.fields.length; i++) {
      var f = task.fields[i];
      html += '<div class="field">' +
        '<span class="flabel">' + f.label + ' =</span>' +
        '<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false">' +
        '<span class="unit">' + f.unit + '</span>' +
        '<span class="preview"></span>' +
        '<span class="fb" hidden></span>' +
        '</div>';
    }
    html += '</div><details class="solution" hidden><summary>Musterlösung</summary><ol></ol></details>';
    li.innerHTML = html;

    // Live-Vorschau: zeigt, wie die Eingabe gelesen wird
    var inputs = li.querySelectorAll('input');
    for (var j = 0; j < inputs.length; j++) {
      inputs[j].addEventListener('input', updatePreview);
    }
    return li;
  }

  function updatePreview(ev) {
    var input = ev.target;
    var preview = input.parentNode.querySelector('.preview');
    var raw = input.value;
    if (raw.trim() === '') {
      preview.textContent = '';
      preview.classList.remove('invalid');
      return;
    }
    var v = Grade.parseNumber(raw);
    if (v === null) {
      preview.textContent = 'nicht lesbar';
      preview.classList.add('invalid');
    } else {
      preview.innerHTML = '= ' + Grade.fmt(v, 6);
      preview.classList.remove('invalid');
    }
  }

  // Eingaben einer Rechen-Karte auslesen
  function readCalcInputs(li) {
    var inputs = li.querySelectorAll('.fields input');
    var values = [];
    for (var i = 0; i < inputs.length; i++) values.push(inputs[i].value);
    return values;
  }

  // Gewählte MC-Antwort auslesen (Index oder null)
  function readMCChoice(li) {
    var checked = li.querySelector('input[type=radio]:checked');
    return checked ? Number(checked.value) : null;
  }

  // Ergebnis in eine MC-Karte eintragen
  function showMCResult(li, task, res) {
    li.classList.add(res.correct ? 'ok' : 'bad');
    li.querySelector('.mark').textContent = res.correct ? '✓ richtig' : (res.chosen === null ? '✗ nicht beantwortet' : '✗ falsch');
    var labels = li.querySelectorAll('.options label');
    for (var i = 0; i < labels.length; i++) {
      if (i === task.correctIndex) labels[i].classList.add('right');
      else if (i === res.chosen) labels[i].classList.add('wrong');
    }
    var ex = li.querySelector('.explain');
    ex.innerHTML = '<b>Erklärung:</b> ' + task.explanation;
    ex.hidden = false;
  }

  // Ergebnis in eine Rechen-Karte eintragen
  function showCalcResult(li, task, res) {
    li.classList.remove('ok', 'bad');
    li.classList.add(res.correct ? 'ok' : 'bad');
    li.querySelector('.mark').textContent = res.correct ? '✓ richtig' : '✗ falsch';
    var rows = li.querySelectorAll('.field');
    for (var i = 0; i < rows.length; i++) {
      var f = task.fields[i];
      var r = res.fields[i];
      var input = rows[i].querySelector('input');
      var fb = rows[i].querySelector('.fb');
      input.classList.remove('ok', 'bad');
      input.classList.add(r.ok ? 'ok' : 'bad');
      fb.className = 'fb ' + (r.ok ? 'ok' : 'bad');
      if (r.ok) {
        fb.innerHTML = '✓ (Lösung: ' + Grade.fmt(f.answer) + ' ' + f.unit + ')';
      } else {
        var html = '✗ richtig: ' + Grade.fmt(f.answer) + ' ' + f.unit;
        if (r.diag && r.diag.hint) html += '<span class="diag">Hinweis: ' + r.diag.hint + '</span>';
        fb.innerHTML = html;
      }
      fb.hidden = false;
    }
    fillSolution(li, task);
    li.querySelector('details.solution').open = !res.correct;
  }

  function fillSolution(li, task) {
    var det = li.querySelector('details.solution');
    var ol = det.querySelector('ol');
    ol.innerHTML = '';
    for (var i = 0; i < task.steps.length; i++) {
      var item = document.createElement('li');
      item.innerHTML = task.steps[i];
      ol.appendChild(item);
    }
    det.hidden = false;
  }

  function disableInputs(container) {
    var inputs = container.querySelectorAll('input');
    for (var i = 0; i < inputs.length; i++) inputs[i].disabled = true;
  }

  // =====================================================================
  //  Statistik in localStorage (in try/catch: Seite muss auch ohne laufen)
  // =====================================================================

  function loadStats() {
    try {
      var raw = localStorage.getItem(CONFIG.storageKey);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* kein localStorage verfügbar */ }
    return { exams: [], kinds: {} };
  }

  function saveStats(stats) {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(stats));
    } catch (e) { /* ignorieren */ }
  }

  function resetStats() {
    try {
      localStorage.removeItem(CONFIG.storageKey);
    } catch (e) { /* ignorieren */ }
  }

  // Zählt die Fehlerarten einer Liste von Bewertungsergebnissen.
  // Echte Fehler zählen pro Eingabefeld, "leer" nur einmal pro Aufgabe.
  function countKinds(results) {
    var counts = {};
    for (var i = 0; i < results.length; i++) {
      var res = results[i];
      var diags = [];
      if (res.fields) {
        for (var j = 0; j < res.fields.length; j++) if (res.fields[j].diag) diags.push(res.fields[j].diag);
      } else if (res.diag) {
        diags.push(res.diag);
      }
      var emptyCounted = false;
      for (var k = 0; k < diags.length; k++) {
        var kind = diags[k].kind;
        if (kind === 'leer') {
          if (emptyCounted) continue;
          emptyCounted = true;
        }
        counts[kind] = (counts[kind] || 0) + 1;
      }
    }
    return counts;
  }

  function addCounts(target, counts) {
    for (var k in counts) target[k] = (target[k] || 0) + counts[k];
  }

  function countsTable(counts) {
    var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    if (keys.length === 0) return '<p class="muted">Keine Fehler.</p>';
    var html = '<table>';
    for (var i = 0; i < keys.length; i++) {
      html += '<tr><td>' + (KIND_LABELS[keys[i]] || keys[i]) + '</td><td><b>' + counts[keys[i]] + '×</b></td></tr>';
    }
    return html + '</table>';
  }

  // =====================================================================
  //  Klausurmodus
  // =====================================================================

  function startExam(seed) {
    stopTimer();
    state.exam = Tasks.makeExam(seed);
    state.submitted = false;
    setHash('seed=' + seed);
    $('seed-link').textContent = seed;
    $('seed-link').href = '#seed=' + seed;

    var mcList = $('mc-list');
    var calcList = $('calc-list');
    mcList.innerHTML = '';
    calcList.innerHTML = '';
    $('result').hidden = true;
    $('result').innerHTML = '';

    var number = 1;
    for (var i = 0; i < state.exam.mc.length; i++) {
      mcList.appendChild(renderMC(state.exam.mc[i], number++, 'mc' + i));
    }
    for (var j = 0; j < state.exam.calc.length; j++) {
      calcList.appendChild(renderCalc(state.exam.calc[j], number++));
    }

    $('btn-submit').disabled = false;
    $('btn-submit-bottom').disabled = false;
    startTimer();
    window.scrollTo(0, 0);
  }

  function startTimer() {
    state.endTime = Date.now() + CONFIG.examMinutes * 60 * 1000;
    updateTimer();
    state.timerId = setInterval(updateTimer, 1000);
  }

  function stopTimer() {
    if (state.timerId) clearInterval(state.timerId);
    state.timerId = null;
  }

  function updateTimer() {
    var left = Math.max(0, Math.round((state.endTime - Date.now()) / 1000));
    var min = Math.floor(left / 60);
    var sec = left % 60;
    var el = $('timer');
    el.textContent = (min < 10 ? '0' : '') + min + ':' + (sec < 10 ? '0' : '') + sec;
    el.classList.toggle('warn', left <= 5 * 60);
    if (left === 0 && !state.submitted) {
      submitExam(true);
    }
  }

  function submitExam(timeUp) {
    if (state.submitted) return;
    if (!timeUp && !confirm('Klausur jetzt abgeben?')) return;
    state.submitted = true;
    stopTimer();

    var exam = state.exam;
    var mcItems = $('mc-list').children;
    var calcItems = $('calc-list').children;
    var results = [];
    var mcScore = 0;
    var calcScore = 0;

    for (var i = 0; i < exam.mc.length; i++) {
      var resMC = Grade.gradeMC(exam.mc[i], readMCChoice(mcItems[i]));
      showMCResult(mcItems[i], exam.mc[i], resMC);
      if (resMC.correct) mcScore++;
      results.push(resMC);
    }
    for (var j = 0; j < exam.calc.length; j++) {
      var resC = Grade.gradeCalc(exam.calc[j], readCalcInputs(calcItems[j]));
      showCalcResult(calcItems[j], exam.calc[j], resC);
      if (resC.correct) calcScore++;
      results.push(resC);
    }
    disableInputs($('exam-view'));
    $('btn-submit').disabled = true;
    $('btn-submit-bottom').disabled = true;

    // Statistik aktualisieren
    var counts = countKinds(results);
    var stats = loadStats();
    var total = mcScore + calcScore;
    var max = exam.mc.length + exam.calc.length;
    stats.exams.push({ date: new Date().toISOString(), seed: exam.seed, score: total, max: max });
    addCounts(stats.kinds, counts);
    saveStats(stats);

    showResult(total, max, mcScore, exam.mc.length, calcScore, exam.calc.length, counts, stats, timeUp);
  }

  function showResult(total, max, mcScore, mcMax, calcScore, calcMax, counts, stats, timeUp) {
    var box = $('result');
    var pct = Math.round(100 * total / max);
    var avg = 0;
    for (var i = 0; i < stats.exams.length; i++) avg += stats.exams[i].score / stats.exams[i].max;
    avg = Math.round(100 * avg / stats.exams.length);

    box.innerHTML =
      (timeUp ? '<p><b>Zeit abgelaufen, die Klausur wurde automatisch abgegeben.</b></p>' : '') +
      '<div class="score">' + total + ' / ' + max + ' Punkte (' + pct + ' %)</div>' +
      '<p>Multiple Choice: ' + mcScore + ' / ' + mcMax + ' · Rechenaufgaben: ' + calcScore + ' / ' + calcMax + '</p>' +
      '<h3>Fehlerarten in dieser Klausur</h3>' + countsTable(counts) +
      '<h3>Gesamtstatistik</h3>' +
      '<p class="muted">' + stats.exams.length + ' Klausur(en) gespeichert, Durchschnitt ' + avg + ' %.</p>' +
      countsTable(stats.kinds) +
      '<p><button type="button" id="btn-reset-stats">Statistik zurücksetzen</button></p>';
    box.hidden = false;
    $('btn-reset-stats').addEventListener('click', function () {
      if (confirm('Gesamtstatistik wirklich löschen?')) {
        resetStats();
        this.disabled = true;
        this.textContent = 'Statistik gelöscht';
      }
    });
    window.scrollTo(0, 0);
  }

  // =====================================================================
  //  Übungsmodus
  // =====================================================================

  function fillPracticeSelect() {
    var sel = $('practice-type');
    var html = '<optgroup label="Rechenaufgaben">';
    for (var id in Tasks.CALC) html += '<option value="' + id + '">' + Tasks.CALC[id].title + '</option>';
    html += '</optgroup><optgroup label="Multiple Choice">';
    for (var id2 in Tasks.MC) html += '<option value="' + id2 + '">' + Tasks.MC[id2].title + '</option>';
    html += '</optgroup>';
    sel.innerHTML = html;
  }

  function newPracticeTask() {
    var typeId = $('practice-type').value;
    var task = Tasks.generate(typeId, RNG.create(RNG.newSeed()));
    var list = $('practice-list');
    list.innerHTML = '';
    var li = task.kind === 'mc' ? renderMC(task, 1, 'practice') : renderCalc(task, 1);
    li.querySelector('.num').textContent = 'Übungsaufgabe';

    // Knöpfe: Prüfen, Lösungsweg anzeigen, Neue Aufgabe
    var actions = document.createElement('div');
    actions.className = 'task-actions';
    actions.innerHTML = '<button type="button" class="primary btn-check">Prüfen</button>' +
      (task.kind === 'calc' ? '<button type="button" class="btn-solution">Lösungsweg anzeigen</button>' : '') +
      '<button type="button" class="btn-next">Neue Aufgabe</button>';
    li.appendChild(actions);
    list.appendChild(li);

    actions.querySelector('.btn-check').addEventListener('click', function () {
      var res;
      if (task.kind === 'mc') {
        res = Grade.gradeMC(task, readMCChoice(li));
        showMCResult(li, task, res);
        disableInputs(li);
        this.disabled = true;
      } else {
        res = Grade.gradeCalc(task, readCalcInputs(li));
        showCalcResult(li, task, res);
        li.querySelector('details.solution').open = false;   // Lösungsweg nur auf Knopfdruck
      }
      // Fehler auch im Übungsmodus in die Gesamtstatistik zählen
      var stats = loadStats();
      addCounts(stats.kinds, countKinds([res]));
      saveStats(stats);
    });

    var solBtn = actions.querySelector('.btn-solution');
    if (solBtn) {
      solBtn.addEventListener('click', function () {
        fillSolution(li, task);
        li.querySelector('details.solution').open = true;
      });
    }
    actions.querySelector('.btn-next').addEventListener('click', newPracticeTask);

    var first = li.querySelector('input');
    if (first && task.kind === 'calc') first.focus();
  }

  // =====================================================================
  //  Moduswechsel und Start
  // =====================================================================

  function setMode(mode) {
    state.mode = mode;
    $('mode-exam').classList.toggle('active', mode === 'exam');
    $('mode-practice').classList.toggle('active', mode === 'practice');
    $('exam-view').hidden = (mode !== 'exam');
    $('exam-controls').hidden = (mode !== 'exam');
    $('practice-view').hidden = (mode !== 'practice');
    if (mode === 'practice') {
      setHash('uebung');
      if ($('practice-list').children.length === 0) newPracticeTask();
    } else {
      setHash('seed=' + state.exam.seed);
    }
  }

  function init() {
    $('tol').textContent = Math.round(CONFIG.relTol * 100) + ' %';
    fillPracticeSelect();

    var params = readHash();
    var seed = parseInt(params.seed, 10);
    if (!(seed > 0)) seed = RNG.newSeed();
    startExam(seed);
    if ('uebung' in params) setMode('practice');

    $('btn-submit').addEventListener('click', function () { submitExam(false); });
    $('btn-submit-bottom').addEventListener('click', function () { submitExam(false); });
    $('btn-new').addEventListener('click', function () {
      if (!state.submitted && !confirm('Neue Klausur starten? Die aktuelle wird verworfen.')) return;
      startExam(RNG.newSeed());
    });
    $('mode-exam').addEventListener('click', function () { setMode('exam'); });
    $('mode-practice').addEventListener('click', function () { setMode('practice'); });
    $('btn-practice-new').addEventListener('click', newPracticeTask);
    $('practice-type').addEventListener('change', newPracticeTask);

    // Seed-Link: dieselbe Klausur neu starten
    $('seed-link').addEventListener('click', function (ev) {
      ev.preventDefault();
      if (!state.submitted && !confirm('Diese Klausur (gleicher Seed) neu starten?')) return;
      startExam(state.exam.seed);
    });

    // Vor dem Verlassen warnen, solange die Klausur läuft
    window.addEventListener('beforeunload', function (ev) {
      if (state.mode === 'exam' && !state.submitted) {
        ev.preventDefault();
        ev.returnValue = '';
      }
    });
  }

  init();
})();
