// ui.js: Seite aufbauen, Timer, Abgabe, Auswertung, Übungs- und Fehlermodus, Schwächen.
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
    mc: 'MC falsch beantwortet',
    exponent: 'Falscher Exponent (Vorzeichen / verzählt)',
    flaechenfaktor: 'Flächenfaktor (cm² wie cm umgerechnet)',
    praefix: 'Präfix verwechselt (z. B. n statt p)',
    einheit: 'Einheit einer anderen Größe gewählt',
    format: 'Schreibweise (E-Notation, 4 Stellen)'
  };

  var MODE_LABELS = { klausur: 'Klausur', uebung: 'Übung', fehler: 'Fehlermodus', drill: 'SI-Drill' };

  var state = {
    mode: 'exam',
    exam: null,
    submitted: false,
    timerId: null,
    endTime: 0,
    lastErrorType: null
  };

  // =====================================================================
  //  URL-Hash: #seed=12345 (Klausur), #uebung, #fehler, #schwaechen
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
  //  Formelsatz: Variablen kursiv (Regeln in mathtype.js)
  // =====================================================================

  // Diese Bereiche bleiben, wie sie sind (Einheiten neben Eingabefeldern, Knöpfe, Abbildungen …)
  var SKIP_SELECTOR = '.optkey, .nomath, .unit, .preview, .mark, .task-head .num, .type, code, summary, button, i.v, sub, svg, input';

  function typesetMath(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var mstate = MathType.newState();
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var parent = node.parentNode;
      if (!parent || parent.closest(SKIP_SELECTOR)) continue;
      if (parent.closest('sup')) {
        // Exponent wie in 10<sup>−12</sup>: danach kann eine Einheit folgen
        if (/\d/.test(node.nodeValue)) mstate.lastNumber = true;
        continue;
      }
      var parts = MathType.split(node.nodeValue, mstate);
      if (parts.length === 1 && !parts[0].italic) continue;
      var frag = document.createDocumentFragment();
      for (var k = 0; k < parts.length; k++) {
        if (parts[k].italic) {
          var el = document.createElement('i');
          el.className = 'v';
          el.textContent = parts[k].text;
          frag.appendChild(el);
        } else {
          frag.appendChild(document.createTextNode(parts[k].text));
        }
      }
      parent.replaceChild(frag, node);
    }
  }

  function typesetAll(container, selector) {
    var els = container.querySelectorAll(selector);
    for (var i = 0; i < els.length; i++) typesetMath(els[i]);
  }

  // =====================================================================
  //  Aufgaben-Karten rendern (gemeinsam für alle Modi)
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
      html += '<li><label><input type="radio" name="' + prefix + '" value="' + i + '"> <span><span class="optkey">' +
        String.fromCharCode(65 + i) + ')</span> ' + task.options[i] + '</span></label></li>';
    }
    html += '</ul><div class="explain" hidden></div>';
    li.innerHTML = html;
    typesetAll(li, '.task-text, .options label > span');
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
        '<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="z. B. ' + Grade.fmtE(2.247e-5) + '">' +
        unitSelectHtml(f) +
        '<span class="preview"></span>' +
        '<span class="fb" hidden></span>' +
        '</div>';
    }
    html += '</div><details class="solution" hidden><summary>Musterlösung</summary><ol></ol></details>';
    li.innerHTML = html;
    typesetAll(li, '.task-text, .flabel');

    // Live-Vorschau: zeigt, wie die Eingabe gelesen wird
    var inputs = li.querySelectorAll('input');
    for (var j = 0; j < inputs.length; j++) {
      inputs[j].addEventListener('input', updatePreview);
    }
    return li;
  }

  var NO_UNIT = '__ohne';   // Wert der Option "(ohne Einheit)"

  // Auswahlliste der Einheiten (wie in der Klausur: Einheit selbst wählen)
  function unitSelectHtml(f) {
    var html = '<select class="unit-select" aria-label="Einheit"><option value="" selected>Einheit …</option>';
    var opts = Grade.unitOptions(f);
    for (var i = 0; i < opts.length; i++) {
      // reine Zahl: eigener Wert, weil "" für "nichts gewählt" steht
      html += '<option value="' + (opts[i] === '' ? NO_UNIT : opts[i]) + '">' + Grade.unitLabel(opts[i]) + '</option>';
    }
    return html + '</select>';
  }

  function renderTask(task, number, prefix) {
    return task.kind === 'mc' ? renderMC(task, number, prefix) : renderCalc(task, number);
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
      var hint = Grade.checkFormat(raw);
      preview.innerHTML = '= ' + Grade.fmt(v, 6) + (hint ? ' · <span class="fmt-warn">Format: E-Notation, ' + CONFIG.answerFormat.sigDigits + ' Stellen</span>' : '');
      preview.classList.remove('invalid');
    }
  }

  // Eingaben einer Rechen-Karte auslesen
  function readCalcInputs(li) {
    var rows = li.querySelectorAll('.fields .field');
    var values = [];
    for (var i = 0; i < rows.length; i++) {
      var u = rows[i].querySelector('select').value;
      values.push({ raw: rows[i].querySelector('input').value, unit: u === NO_UNIT ? '' : (u || null) });
    }
    return values;
  }

  // Gewählte MC-Antwort auslesen (Index oder null)
  function readMCChoice(li) {
    var checked = li.querySelector('input[type=radio]:checked');
    return checked ? Number(checked.value) : null;
  }

  function gradeTask(li, task) {
    return task.kind === 'mc' ? Grade.gradeMC(task, readMCChoice(li)) : Grade.gradeCalc(task, readCalcInputs(li), { format: true });
  }

  // Ergebnis in eine MC-Karte eintragen
  function showMCResult(li, task, res) {
    li.classList.remove('ok', 'bad');
    li.classList.add(res.correct ? 'ok' : 'bad');
    li.querySelector('.mark').textContent = res.correct ? '✓ richtig' : (res.chosen === null ? '✗ nicht beantwortet' : '✗ falsch');
    var labels = li.querySelectorAll('.options label');
    for (var i = 0; i < labels.length; i++) {
      if (i === task.correctIndex) labels[i].classList.add('right');
      else if (i === res.chosen) labels[i].classList.add('wrong');
    }
    var ex = li.querySelector('.explain');
    ex.innerHTML = '<b>Erklärung:</b> ' + task.explanation;
    typesetMath(ex);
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
      var sel = rows[i].querySelector('select');
      sel.classList.remove('ok', 'bad');
      sel.classList.add(r.ok ? 'ok' : 'bad');
      if (r.ok) {
        fb.innerHTML = '✓ (Lösung: ' + solutionText(f, r.unit) + ')' +
          (r.formatHint ? '<span class="diag">Schreibweise: ' + r.formatHint + '</span>' : '');
      } else {
        var html = '✗ richtig: ' + solutionText(f, r.unit);
        if (r.diag && r.diag.hint) html += '<span class="diag">Hinweis: ' + r.diag.hint + '</span>';
        if (r.formatHint && (!r.diag || r.diag.kind !== 'format')) html += '<span class="diag">Schreibweise: ' + r.formatHint + '</span>';
        fb.innerHTML = html;
      }
      typesetAll(fb, '.diag');
      fb.hidden = false;
    }
    fillSolution(li, task);
    li.querySelector('details.solution').open = !res.correct;
  }

  // Lösung eines Feldes in E-Notation: in der Einheit, die man gewählt hat (falls sie zur Größe passt),
  // sonst in der SI-Einheit. Dahinter zum Vergleich die SI-Einheit bzw. eine lesbare Einheit mit Präfix.
  function solutionText(f, chosen) {
    var si = Grade.siOf(f.unit);
    if (si === '°') return '<b>' + Grade.fmtE(f.answer) + ' °</b>';   // Winkel werden in Grad abgefragt
    var main = (chosen !== null && chosen !== undefined && Grade.siOf(chosen) === si) ? chosen : si;
    var txt = '<b>' + Grade.fmtE(f.valueSI / Grade.UNITS[main]) + ' ' + main + '</b>';
    if (main !== si) txt += ' = ' + Grade.fmtE(f.valueSI) + ' ' + si;
    else if (f.unit !== si) txt += ' = ' + Grade.fmt(f.answer) + ' ' + f.unit;
    return txt.replace(/ <\/b>/, '</b>');
  }

  function showResultIn(li, task, res) {
    if (task.kind === 'mc') showMCResult(li, task, res);
    else showCalcResult(li, task, res);
  }

  function fillSolution(li, task) {
    var det = li.querySelector('details.solution');
    var ol = det.querySelector('ol');
    ol.innerHTML = '';
    for (var i = 0; i < task.steps.length; i++) {
      var item = document.createElement('li');
      item.innerHTML = task.steps[i];
      ol.appendChild(item);
      typesetMath(item);
    }
    det.hidden = false;
  }

  function disableInputs(container) {
    var inputs = container.querySelectorAll('input, select');
    for (var i = 0; i < inputs.length; i++) inputs[i].disabled = true;
  }

  // =====================================================================
  //  Lernverlauf in localStorage (in try/catch: Seite muss auch ohne laufen)
  // =====================================================================

  function loadStats() {
    var stats = null;
    try {
      var raw = localStorage.getItem(CONFIG.storageKey);
      if (raw) stats = JSON.parse(raw);
    } catch (e) { /* kein localStorage verfügbar */ }
    return History.normalize(stats);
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

  // Ergebnis einer Aufgabe speichern (pro Aufgabe nur einmal)
  function recordResult(task, res, mode) {
    if (task.recorded) return;
    task.recorded = true;
    var stats = loadStats();
    History.record(stats, task, res, mode);
    saveStats(stats);
  }

  // Zählt die Fehlerarten einer Liste von Bewertungsergebnissen (für die Auswertung einer Klausur).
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

  // Tabelle mit Balken: counts = { schlüssel: Anzahl }, labels = Anzeigenamen
  function barTable(counts, labels) {
    var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    if (keys.length === 0) return '<p class="muted">Keine Fehler.</p>';
    var max = counts[keys[0]];
    var html = '<table class="bars">';
    for (var i = 0; i < keys.length; i++) {
      var pct = Math.round(100 * counts[keys[i]] / max);
      html += '<tr><td>' + (labels[keys[i]] || keys[i]) + '</td><td class="barcell"><span class="bar" style="width:' + pct + '%"></span></td><td><b>' + counts[keys[i]] + '×</b></td></tr>';
    }
    return html + '</table>';
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return iso;
    }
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
    var tasks = exam.mc.concat(exam.calc);
    var items = $('mc-list').children;
    var calcItems = $('calc-list').children;
    var results = [];
    var mcScore = 0;
    var calcScore = 0;
    var stats = loadStats();

    for (var i = 0; i < tasks.length; i++) {
      var li = i < exam.mc.length ? items[i] : calcItems[i - exam.mc.length];
      var res = gradeTask(li, tasks[i]);
      showResultIn(li, tasks[i], res);
      if (res.correct) {
        if (tasks[i].kind === 'mc') mcScore++;
        else calcScore++;
      }
      results.push(res);
      History.record(stats, tasks[i], res, 'klausur');
    }
    disableInputs($('exam-view'));
    $('btn-submit').disabled = true;
    $('btn-submit-bottom').disabled = true;

    var total = mcScore + calcScore;
    var max = tasks.length;
    stats.exams.push({ date: new Date().toISOString(), seed: exam.seed, score: total, max: max });
    saveStats(stats);

    showResult(total, max, mcScore, exam.mc.length, calcScore, exam.calc.length, countKinds(results), stats, timeUp);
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
      '<h3>Fehlerarten in dieser Klausur</h3>' + barTable(counts, KIND_LABELS) +
      '<p class="muted">' + stats.exams.length + ' Klausur(en) gespeichert, Durchschnitt ' + avg + ' %. ' +
      'Alle falschen Antworten sind im Tab „Schwächen“ gespeichert.</p>' +
      '<p class="row-actions"><button type="button" class="primary" id="btn-goto-weak">Schwächen ansehen</button>' +
      '<button type="button" id="btn-goto-errors">Fehlermodus starten</button></p>';
    box.hidden = false;
    $('btn-goto-weak').addEventListener('click', function () { setMode('weak'); });
    $('btn-goto-errors').addEventListener('click', function () { setMode('errors'); });
    window.scrollTo(0, 0);
  }

  // =====================================================================
  //  Einzelaufgabe mit Prüfen / Lösungsweg / Weiter (Übungs- und Fehlermodus)
  // =====================================================================

  // opts: { mode: 'uebung' | 'fehler', heading, banner (HTML), onNext }
  function showSingle(list, task, opts) {
    list.innerHTML = '';
    var li = renderTask(task, 1, 'single');
    li.querySelector('.num').textContent = opts.heading || 'Übungsaufgabe';
    if (opts.banner) {
      var b = document.createElement('div');
      b.className = 'banner';
      b.innerHTML = opts.banner;
      typesetMath(b);
      li.insertBefore(b, li.children[1]);
    }

    var actions = document.createElement('div');
    actions.className = 'task-actions';
    actions.innerHTML = '<button type="button" class="primary btn-check">Prüfen</button>' +
      (task.kind === 'calc' ? '<button type="button" class="btn-solution">Lösungsweg anzeigen</button>' : '') +
      '<button type="button" class="btn-next">' + (opts.nextLabel || 'Neue Aufgabe') + '</button>';
    li.appendChild(actions);
    list.appendChild(li);

    var checkBtn = actions.querySelector('.btn-check');
    checkBtn.addEventListener('click', function () {
      var res = gradeTask(li, task);
      showResultIn(li, task, res);
      if (task.kind === 'mc') {
        disableInputs(li);
        checkBtn.disabled = true;
      } else {
        li.querySelector('details.solution').open = false;   // Lösungsweg nur auf Knopfdruck
      }
      var first = !task.recorded;
      recordResult(task, res, opts.mode);   // nur der erste Versuch zählt
      if (first && opts.onChecked) opts.onChecked(res);
    });
    // SI-Drill: MC-Antwort wird schon beim Anklicken geprüft
    if (opts.autoCheck && task.kind === 'mc') {
      checkBtn.hidden = true;
      li.addEventListener('change', function (ev) {
        if (ev.target.type === 'radio' && !checkBtn.disabled) checkBtn.click();
      });
    }

    var solBtn = actions.querySelector('.btn-solution');
    if (solBtn) {
      solBtn.addEventListener('click', function () {
        fillSolution(li, task);
        li.querySelector('details.solution').open = true;
      });
    }
    actions.querySelector('.btn-next').addEventListener('click', opts.onNext);

    var first = li.querySelector('input[type=text]');
    if (first) first.focus({ preventScroll: true });
  }

  // ---------- Übungsmodus (getrennt: Rechenaufgaben und MC) ----------
  // state.practiceKind: 'calc' oder 'mc'. Die Auswahlliste zeigt nur Typen dieser Art,
  // ganz oben "Zufällig": dann kommt bei jeder neuen Aufgabe ein anderer Typ dran.
  var RANDOM_TYPE = '__zufall';

  function practiceIds(kind) {
    return Object.keys(kind === 'mc' ? Tasks.MC : Tasks.CALC);
  }

  function fillPracticeSelect(kind) {
    var sel = $('practice-type');
    var defs = kind === 'mc' ? Tasks.MC : Tasks.CALC;
    var html = '<option value="' + RANDOM_TYPE + '">Zufällig (alle ' + (kind === 'mc' ? 'MC-Fragen' : 'Rechenaufgaben') + ')</option>';
    practiceIds(kind).forEach(function (id) { html += '<option value="' + id + '">' + defs[id].title + '</option>'; });
    sel.innerHTML = html;
    sel.value = RANDOM_TYPE;
  }

  // Treffer in dieser Sitzung, getrennt nach Art
  function updatePracticeScore() {
    var sc = state.practiceScore[state.practiceKind];
    $('practice-score').textContent = sc.n ? 'Diese Sitzung: ' + sc.right + ' von ' + sc.n + ' richtig' : '';
  }

  function onPracticeChecked(res) {
    var sc = state.practiceScore[state.practiceKind];
    sc.n++;
    if (res.correct) sc.right++;
    updatePracticeScore();
  }

  function newPracticeTask() {
    var typeId = $('practice-type').value;
    if (typeId === RANDOM_TYPE) {
      // zufälliger Typ, möglichst nicht derselbe wie gerade eben
      var ids = practiceIds(state.practiceKind);
      var rng = RNG.create(RNG.newSeed());
      do { typeId = rng.pick(ids); } while (ids.length > 1 && typeId === state.lastPracticeType);
    }
    state.lastPracticeType = typeId;
    var task = Tasks.fromSeed(typeId, RNG.newSeed());
    showSingle($('practice-list'), task, { mode: 'uebung', onNext: newPracticeTask, onChecked: onPracticeChecked });
  }

  // Übungsmodus für eine Art öffnen (Liste neu füllen, wenn die Art wechselt)
  function setPracticeKind(kind) {
    if (state.practiceKind !== kind) {
      state.practiceKind = kind;
      fillPracticeSelect(kind);
      $('practice-list').innerHTML = '';
    }
    updatePracticeScore();
  }

  // Einen bestimmten Typ im Übungsmodus öffnen (aus der Schwächen-Ansicht)
  function practiceType(typeId) {
    setMode(Tasks.MC[typeId] ? 'practiceMC' : 'practice', true);
    $('practice-type').value = typeId;
    newPracticeTask();
    window.scrollTo(0, 0);
  }

  // Eine bestimmte Aufgabe im Übungsmodus öffnen (z. B. aus der Fehlerliste)
  function openInPractice(task, banner) {
    setMode(task.kind === 'mc' ? 'practiceMC' : 'practice', true);
    $('practice-type').value = task.typeId;
    showSingle($('practice-list'), task, { mode: 'uebung', heading: 'Wiederholung', banner: banner, onNext: newPracticeTask, onChecked: onPracticeChecked });
    window.scrollTo(0, 0);
  }

  // ---------- SI-Drill ----------
  // 10 schnelle Einheiten- und Umrechnungsfragen, sofortige Rückmeldung, am Ende Trefferquote
  // und die häufigsten Fehlerarten (Exponent, Flächenfaktor, Präfix, Einheit verwechselt).
  var DRILL_TYPES = ['umrechnung', 'umrechnung', 'umrechnung', 'einheit_si', 'einheit_groesse'];
  var DRILL_LENGTH = 10;

  function startDrill() {
    state.drill = { n: 0, right: 0, kinds: {}, seen: {}, rng: RNG.create(RNG.newSeed()) };
    nextDrillTask();
  }

  function nextDrillTask() {
    var d = state.drill;
    if (d.n >= DRILL_LENGTH) return showDrillResult();
    var task;
    for (var tries = 0; tries < 20; tries++) {         // dieselbe Frage nicht zweimal pro Durchlauf
      task = Tasks.fromSeed(d.rng.pick(DRILL_TYPES), d.rng.randInt(1, 999999999));
      if (!d.seen[task.text]) break;
    }
    d.seen[task.text] = true;
    d.n++;
    updateDrillProgress();
    showSingle($('drill-list'), task, {
      mode: 'drill', heading: 'Frage ' + d.n + ' von ' + DRILL_LENGTH, autoCheck: true,
      nextLabel: d.n < DRILL_LENGTH ? 'Nächste Frage' : 'Auswertung',
      onChecked: function (res) {
        if (res.correct) d.right++;
        else if (res.diag) d.kinds[res.diag.kind] = (d.kinds[res.diag.kind] || 0) + 1;
        updateDrillProgress();
      },
      onNext: nextDrillTask
    });
  }

  function updateDrillProgress() {
    var d = state.drill;
    $('drill-progress').textContent = 'Frage ' + d.n + ' / ' + DRILL_LENGTH + ' · bisher richtig: ' + d.right;
  }

  function showDrillResult() {
    var d = state.drill;
    var pct = Math.round(100 * d.right / DRILL_LENGTH);
    // die drei häufigsten Fehlerarten
    var top = Object.keys(d.kinds).sort(function (a, b) { return d.kinds[b] - d.kinds[a]; }).slice(0, 3);
    var topCounts = {};
    top.forEach(function (k) { topCounts[k] = d.kinds[k]; });
    $('drill-progress').textContent = '';
    $('drill-list').innerHTML = '<li class="task"><h3>Ergebnis: ' + d.right + ' / ' + DRILL_LENGTH + ' richtig (' + pct + ' %)</h3>' +
      (top.length ? '<p>Deine häufigsten Fehlerarten:</p>' + barTable(topCounts, KIND_LABELS)
        : '<p>Keine Fehler. Sauber umgerechnet!</p>') +
      '<div class="task-actions"><button type="button" class="primary" id="btn-drill-again">Neuer Drill</button></div></li>';
    $('btn-drill-again').addEventListener('click', startDrill);
  }

  // ---------- Fehlermodus ----------

  function nextErrorTask() {
    var stats = loadStats();
    var ids = Object.keys(Tasks.CALC).concat(Object.keys(Tasks.MC));
    var rng = RNG.create(RNG.newSeed());
    var typeId = History.pickWeakType(stats, rng, ids);
    var list = $('errors-list');
    if (!typeId) {
      list.innerHTML = '<li class="task"><p>Noch keine Fehler gespeichert. Schreib eine Klausur oder übe im Übungsmodus; ' +
        'jede falsche Antwort landet automatisch hier.</p></li>';
      return;
    }
    // möglichst nicht zweimal hintereinander derselbe Typ
    for (var tries = 0; tries < 5 && typeId === state.lastErrorType && History.weakTypes(stats).length > 1; tries++) {
      typeId = History.pickWeakType(stats, rng, ids);
    }
    state.lastErrorType = typeId;

    var t = stats.types[typeId];
    var last = History.lastWrong(stats, typeId);
    var banner = '<b>Schwäche: ' + Tasks.titleOf(typeId) + '</b> · bisher ' + t.wrong + '× falsch, ' + t.right + '× richtig';
    if (last) {
      var kinds = last.kinds.map(function (k) { return KIND_LABELS[k] || k; }).join(', ');
      banner += '<br>Zuletzt (' + formatDate(last.date) + '): ' + kinds;
      var hint = '';
      for (var i = 0; i < last.items.length; i++) if (last.items[i].hint) { hint = last.items[i].hint; break; }
      if (hint) banner += '<br><span class="muted">' + hint + '</span>';
    }
    var task = Tasks.fromSeed(typeId, RNG.newSeed());
    showSingle(list, task, { mode: 'fehler', heading: 'Fehlermodus', banner: banner, onNext: nextErrorTask, nextLabel: 'Nächste Aufgabe' });
  }

  // =====================================================================
  //  Schwächen-Übersicht
  // =====================================================================

  var WRONG_SHOWN = 40;   // so viele falsche Antworten werden zunächst angezeigt

  function renderWeak(showAll) {
    var stats = loadStats();
    var view = $('weak-view');
    var avg = 0;
    for (var i = 0; i < stats.exams.length; i++) avg += stats.exams[i].score / stats.exams[i].max;
    avg = stats.exams.length ? Math.round(100 * avg / stats.exams.length) : 0;

    var html = '<section class="mode-intro"><h2>Schwächen</h2>' +
      '<p class="muted">' + stats.exams.length + ' Klausur(en)' + (stats.exams.length ? ', Durchschnitt ' + avg + ' %' : '') +
      ' · ' + stats.wrong.length + ' falsche Antwort(en) gespeichert (Klausur, Übung und Fehlermodus).</p>' +
      '<p class="row-actions"><button type="button" class="primary" data-act="errors">Fehlermodus starten</button>' +
      '<button type="button" data-act="reset">Verlauf löschen</button></p></section>';

    // Fehlerarten
    html += '<section class="panel"><h3>Fehlerarten</h3>' + barTable(stats.kinds, KIND_LABELS) + '</section>';

    // Aufgabentypen, schwächste zuerst
    var weak = History.weakTypes(stats);
    html += '<section class="panel"><h3>Aufgabentypen mit Fehlern</h3>';
    if (weak.length === 0) {
      html += '<p class="muted">Noch keine Fehler.</p>';
    } else {
      html += '<table class="types"><tr><th>Aufgabentyp</th><th>richtig</th><th>falsch</th><th>Quote</th><th></th></tr>';
      for (var w = 0; w < weak.length; w++) {
        var x = weak[w];
        var quote = Math.round(100 * x.right / (x.right + x.wrong));
        html += '<tr><td>' + Tasks.titleOf(x.typeId) + '</td><td>' + x.right + '</td><td>' + x.wrong + '</td>' +
          '<td class="barcell"><span class="bar quote" style="width:' + quote + '%"></span> ' + quote + ' %</td>' +
          '<td><button type="button" data-act="similar" data-type="' + x.typeId + '">Üben</button></td></tr>';
      }
      html += '</table>';
    }
    html += '</section>';

    // Liste der falschen Antworten
    html += '<section class="panel"><h3>Falsche Antworten</h3>';
    if (stats.wrong.length === 0) html += '<p class="muted">Noch keine.</p>';
    html += '<ol class="wrong-list">';
    var n = showAll ? stats.wrong.length : Math.min(WRONG_SHOWN, stats.wrong.length);
    for (var k = 0; k < n; k++) html += wrongItemHtml(stats.wrong[k], k);
    html += '</ol>';
    if (n < stats.wrong.length) html += '<p><button type="button" data-act="all">Alle ' + stats.wrong.length + ' anzeigen</button></p>';
    html += '</section>';

    view.innerHTML = html;
    typesetAll(view, '.wi-items');
  }

  function wrongItemHtml(entry, index) {
    var kinds = entry.kinds.map(function (k) { return '<span class="tag">' + (KIND_LABELS[k] || k) + '</span>'; }).join(' ');
    var html = '<li class="wrong-item"><div class="wi-head"><b>' + Tasks.titleOf(entry.typeId) + '</b>' +
      '<span class="muted"> · ' + formatDate(entry.date) + ' · ' + (MODE_LABELS[entry.mode] || entry.mode) + '</span> ' + kinds + '</div>' +
      '<ul class="wi-items">';
    for (var i = 0; i < entry.items.length; i++) {
      var it = entry.items[i];
      if (it.kind === 'mc' || it.kind === 'leer' && it.label === 'Antwort') {
        html += '<li>Deine Antwort: ' + it.user + '<br>Richtig: ' + it.correct + '</li>';
      } else {
        html += '<li>' + it.label + ': deine Eingabe <code>' + escapeHtml(it.user || '(leer)') + '</code> ' +
          escapeHtml(it.userUnit === undefined ? it.unit : (it.userUnit === null ? '(keine Einheit)' : it.userUnit)) +
          ', richtig <b>' + Grade.fmt(it.correct) + ' ' + it.unit + '</b>' +
          (it.hint ? '<br><span class="muted">' + it.hint + '</span>' : '') + '</li>';
      }
    }
    html += '</ul><div class="row-actions">' +
      (entry.seed ? '<button type="button" data-act="view" data-i="' + index + '">Aufgabe nochmal rechnen</button>' : '') +
      '<button type="button" data-act="similar" data-type="' + entry.typeId + '">Ähnliche Aufgabe üben</button></div></li>';
    return html;
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Klicks in der Schwächen-Ansicht (ein Listener für alle Knöpfe)
  function onWeakClick(ev) {
    var btn = ev.target.closest('button[data-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    if (act === 'errors') {
      setMode('errors');
    } else if (act === 'reset') {
      if (confirm('Gesamten Lernverlauf (Klausurergebnisse und gespeicherte Fehler) wirklich löschen?')) {
        resetStats();
        renderWeak(false);
      }
    } else if (act === 'all') {
      renderWeak(true);
    } else if (act === 'similar') {
      practiceType(btn.getAttribute('data-type'));
    } else if (act === 'view') {
      var entry = loadStats().wrong[Number(btn.getAttribute('data-i'))];
      var task = Tasks.fromSeed(entry.typeId, entry.seed);
      var banner = 'Dieselbe Aufgabe, die du am ' + formatDate(entry.date) + ' falsch hattest. Versuch es nochmal.';
      openInPractice(task, banner);
    }
  }

  // =====================================================================
  //  Moduswechsel und Start
  // =====================================================================

  var MODES = {
    exam: { tab: 'mode-exam', view: 'exam-view' },
    practice: { tab: 'mode-practice', view: 'practice-view' },
    practiceMC: { tab: 'mode-practice-mc', view: 'practice-view' },   // gleiche Ansicht, nur MC
    errors: { tab: 'mode-errors', view: 'errors-view' },
    weak: { tab: 'mode-weak', view: 'weak-view' },
    drill: { tab: 'mode-drill', view: 'drill-view' }
  };

  // keepContent: im Übungsmodus keine neue Zufallsaufgabe erzeugen (weil gleich eine bestimmte kommt)
  function setMode(mode, keepContent) {
    state.mode = mode;
    // erst alle Ansichten ausblenden, dann die aktive zeigen (zwei Modi teilen sich die Übungsansicht)
    for (var m in MODES) {
      $(MODES[m].tab).classList.toggle('active', m === mode);
      $(MODES[m].view).hidden = true;
    }
    $(MODES[mode].view).hidden = false;
    $('exam-controls').hidden = (mode !== 'exam');
    if (mode === 'exam') {
      setHash('seed=' + state.exam.seed);
    } else if (mode === 'practice' || mode === 'practiceMC') {
      setHash(mode === 'practice' ? 'uebung' : 'uebung-mc');
      setPracticeKind(mode === 'practice' ? 'calc' : 'mc');
      if (!keepContent && $('practice-list').children.length === 0) newPracticeTask();
    } else if (mode === 'errors') {
      setHash('fehler');
      nextErrorTask();
    } else if (mode === 'weak') {
      setHash('schwaechen');
      renderWeak(false);
    } else if (mode === 'drill') {
      setHash('drill');
      if (!state.drill || state.drill.n === 0 || $('drill-list').children.length === 0) startDrill();
    }
    window.scrollTo(0, 0);
  }

  function init() {
    $('tol').textContent = Math.round(CONFIG.relTol * 100) + ' %';
    typesetMath($('const-list'));      // Konstantenzeile kursiv setzen wie die Aufgaben
    $('sigdigits').textContent = CONFIG.answerFormat.sigDigits;
    state.practiceScore = { calc: { n: 0, right: 0 }, mc: { n: 0, right: 0 } };

    var params = readHash();
    var seed = parseInt(params.seed, 10);
    if (!(seed > 0)) seed = RNG.newSeed();
    startExam(seed);
    if ('uebung' in params) setMode('practice');
    if ('uebung-mc' in params) setMode('practiceMC');
    if ('fehler' in params) setMode('errors');
    if ('schwaechen' in params) setMode('weak');
    if ('drill' in params) setMode('drill');

    $('btn-submit').addEventListener('click', function () { submitExam(false); });
    $('btn-submit-bottom').addEventListener('click', function () { submitExam(false); });
    $('btn-new').addEventListener('click', function () {
      if (!state.submitted && !confirm('Neue Klausur starten? Die aktuelle wird verworfen.')) return;
      startExam(RNG.newSeed());
    });
    $('mode-exam').addEventListener('click', function () { setMode('exam'); });
    $('mode-practice').addEventListener('click', function () { setMode('practice'); });
    $('mode-practice-mc').addEventListener('click', function () { setMode('practiceMC'); });
    $('mode-errors').addEventListener('click', function () { setMode('errors'); });
    $('mode-weak').addEventListener('click', function () { setMode('weak'); });
    $('mode-drill').addEventListener('click', function () { setMode('drill'); });
    $('btn-practice-new').addEventListener('click', newPracticeTask);
    $('practice-type').addEventListener('change', newPracticeTask);
    $('weak-view').addEventListener('click', onWeakClick);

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
