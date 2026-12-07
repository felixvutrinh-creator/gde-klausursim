// figures.js: Abbildungen zu den Aufgaben als SVG, bei jeder Aufgabe neu aus den Zufallswerten gezeichnet.
// Nur Optik: die Physik steckt in physics.js, die Werte kommen aus tasks.js.
// Farben kommen aus style.css (Klassen .fig ...), damit der Dunkelmodus funktioniert.
// Alle Eingaben in SI (m, As, V); Beschriftungen zeigen die Werte in der Einheit, die übergeben wird.

var MathType = (typeof module !== 'undefined') ? require('./mathtype.js') : MathType;

var Fig = (function () {

  // ---------- Text ----------

  // Zahl für Beschriftungen: Dezimalkomma, typografisches Minus, max. 4 gültige Ziffern
  function num(v) {
    return String(Number(Number(v).toPrecision(4))).replace('.', ',').replace('-', '−');
  }

  // Wert mit Einheit, z. B. val(0.06, 'cm', 1e-2) -> "6 cm"
  function val(valueSI, unit, factor) {
    return num(valueSI / factor) + ' ' + unit;
  }

  // Ladung mit Vorzeichen in nAs: "+3 nAs"
  function qText(Q) {
    var s = val(Q, 'nAs', 1e-9);
    return Q > 0 ? '+' + s : s;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Beschriftung mit Tiefstellung: "Q_1", "r_{a}" -> Q₁, rₐ (als tspan)
  function rich(s) {
    var out = '';
    var i = 0;
    var state = MathType.newState();   // Variablen kursiv, Einheiten gerade (siehe mathtype.js)
    while (i < s.length) {
      if (s[i] === '_') {
        var sub;
        if (s[i + 1] === '{') {
          var end = s.indexOf('}', i);
          sub = s.slice(i + 2, end);
          i = end + 1;
        } else {
          sub = s[i + 1];
          i += 2;
        }
        // tiefer setzen, danach Grundlinie wiederherstellen
        out += '<tspan dy="0.3em" font-size="75%">' + esc(sub) + '</tspan><tspan dy="-0.3em">​</tspan>';
      } else {
        var j = i;
        while (j < s.length && s[j] !== '_') j++;
        var parts = MathType.split(s.slice(i, j), state);
        for (var k = 0; k < parts.length; k++) {
          out += parts[k].italic ? '<tspan class="v">' + esc(parts[k].text) + '</tspan>' : esc(parts[k].text);
        }
        i = j;
      }
    }
    return out;
  }

  // ---------- SVG-Bausteine ----------

  function svg(w, h, body) {
    return '<svg class="fig" viewBox="0 0 ' + Math.round(w) + ' ' + Math.round(h) + '" width="' + Math.round(w) +
      '" height="' + Math.round(h) + '" xmlns="http://www.w3.org/2000/svg" role="img">' + body + '</svg>';
  }

  // anchor: 'start' | 'middle' | 'end'
  function text(x, y, s, anchor, cls) {
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (anchor || 'start') + '"' +
      (cls ? ' class="' + cls + '"' : '') + '>' + rich(s) + '</text>';
  }

  function line(x1, y1, x2, y2, cls) {
    return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) +
      '" class="' + (cls || 'ln') + '"/>';
  }

  function circle(x, y, r, cls) {
    return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" class="' + cls + '"/>';
  }

  function rect(x, y, w, h, cls) {
    return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" class="' + cls + '"/>';
  }

  // Pfeilspitze bei (x2, y2), Richtung von (x1, y1) aus
  function head(x1, y1, x2, y2, size) {
    size = size || 8;
    var a = Math.atan2(y2 - y1, x2 - x1);
    var p1x = x2 - size * Math.cos(a - 0.4), p1y = y2 - size * Math.sin(a - 0.4);
    var p2x = x2 - size * Math.cos(a + 0.4), p2y = y2 - size * Math.sin(a + 0.4);
    return '<polygon class="head" points="' + x2.toFixed(1) + ',' + y2.toFixed(1) + ' ' + p1x.toFixed(1) + ',' + p1y.toFixed(1) +
      ' ' + p2x.toFixed(1) + ',' + p2y.toFixed(1) + '"/>';
  }

  function arrow(x1, y1, x2, y2, cls) {
    return line(x1, y1, x2, y2, cls || 'ln') + head(x1, y1, x2, y2);
  }

  // Maßpfeil mit Spitzen an beiden Enden und Beschriftung in der Mitte (seitlich versetzt)
  // side: Versatz der Beschriftung senkrecht zum Pfeil in px (positiv = links der Laufrichtung)
  function dim(x1, y1, x2, y2, label, side, anchor) {
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    var len = Math.hypot(x2 - x1, y2 - y1) || 1;
    var nx = (y1 - y2) / len, ny = (x2 - x1) / len;   // Normale
    if (side === undefined) side = 12;
    return line(x1, y1, x2, y2, 'thin') + head(x2, y2, x1, y1, 6) + head(x1, y1, x2, y2, 6) +
      text(mx + nx * side, my + ny * side + 4, label, anchor || 'middle');
  }

  // Punktladung als Kreis mit Vorzeichen, Beschriftung daneben
  function charge(x, y, Q, label, dx, dy) {
    var body = circle(x, y, 11, Q > 0 ? 'pos' : 'neg') + text(x, y + 5, Q > 0 ? '+' : '−', 'middle', 'sign');
    if (label) {
      if (dx === undefined) dx = 15;
      if (dy === undefined) dy = -14;
      body += text(x + dx, y + dy, label, dx < 0 ? 'end' : (dx > 0 ? 'start' : 'middle'));
    }
    return body;
  }

  // Aufpunkt als kleiner Punkt mit Namen
  function point(x, y, label, dx, dy) {
    if (dx === undefined) dx = 8;
    if (dy === undefined) dy = -8;
    return circle(x, y, 3.5, 'dot') + text(x + dx, y + dy, label, dx < 0 ? 'end' : 'start');
  }

  // =====================================================================
  //  Abbildungen
  // =====================================================================

  // ---------- Koordinatensystem (maßstäblich, Raster 1 cm) ----------
  // charges: [{ x, y, Q, label }], points: [{ x, y, label }] (x, y in m)
  function coordSystem(charges, points) {
    var all = charges.concat(points);
    var xmin = 0, xmax = 0, ymin = 0, ymax = 0;
    for (var i = 0; i < all.length; i++) {
      xmin = Math.min(xmin, all[i].x * 100);
      xmax = Math.max(xmax, all[i].x * 100);
      ymin = Math.min(ymin, all[i].y * 100);
      ymax = Math.max(ymax, all[i].y * 100);
    }
    xmin = Math.floor(xmin) - 1; xmax = Math.ceil(xmax) + 1;
    ymin = Math.floor(ymin) - 1; ymax = Math.ceil(ymax) + 1;
    var s = 36;           // Pixel pro cm
    var pad = 34;
    var w = (xmax - xmin) * s + 2 * pad + 90;   // rechts Platz für Beschriftungen
    var h = (ymax - ymin) * s + 2 * pad;
    function X(cm) { return pad + (cm - xmin) * s; }
    function Y(cm) { return pad + (ymax - cm) * s; }

    var body = '';
    // Raster
    for (var gx = xmin; gx <= xmax; gx++) body += line(X(gx), Y(ymin), X(gx), Y(ymax), 'grid');
    for (var gy = ymin; gy <= ymax; gy++) body += line(X(xmin), Y(gy), X(xmax), Y(gy), 'grid');
    // Achsen
    body += arrow(X(xmin), Y(0), X(xmax) + 14, Y(0)) + text(X(xmax) + 16, Y(0) + 16, 'x / cm', 'start', 'muted');
    body += arrow(X(0), Y(ymin), X(0), Y(ymax) - 14) + text(X(0) + 8, Y(ymax) - 16, 'y / cm', 'start', 'muted');
    // Achsenbeschriftung
    for (var tx = xmin + 1; tx < xmax; tx++) if (tx !== 0) body += text(X(tx), Y(0) + 15, num(tx), 'middle', 'tick');
    for (var ty = ymin + 1; ty < ymax; ty++) if (ty !== 0) body += text(X(0) - 6, Y(ty) + 4, num(ty), 'end', 'tick');
    body += text(X(0) - 6, Y(0) + 15, '0', 'end', 'tick');

    for (var c = 0; c < charges.length; c++) {
      var q = charges[c];
      // Beschriftungen abwechselnd über und unter der Ladung, damit sie sich nicht überlappen
      body += charge(X(q.x * 100), Y(q.y * 100), q.Q, q.label, 14, c % 2 === 0 ? -15 : 27);
    }
    for (var p = 0; p < points.length; p++) {
      body += point(X(points[p].x * 100), Y(points[p].y * 100), points[p].label);
    }
    return svg(w, h, body);
  }

  // ---------- Zwei Ladungen im Abstand r ----------
  function twoCharges(Q1, Q2, label1, label2, distLabel, medium) {
    var w = 380, h = 120;
    var x1 = 70, x2 = 310, y = 55;
    var body = '';
    if (medium) body += rect(20, 20, w - 40, 80, 'diel') + text(w - 26, 94, medium, 'end', 'muted');
    body += charge(x1, y, Q1, label1, 0, -20) + charge(x2, y, Q2, label2, 0, -20);
    body += dim(x1, y + 26, x2, y + 26, distLabel, -12);
    return svg(w, h, body);
  }

  // ---------- Plattenkondensator (Platten waagrecht) ----------
  // opts.layers: Schichten von oben nach unten [{ h: Pixel, diel: bool, label }]
  // opts.split:  statt Schichten: Anteil der Breite links mit Dielektrikum (Schichtung parallel)
  // opts.dims:   Maßpfeile rechts [{ from, to, label }] in Pixel ab Oberkante der oberen Platte
  function plateCap(opts) {
    var x0 = 110, width = 220, top = 34, plate = 7;
    var gap = 0, i;
    for (i = 0; i < opts.layers.length; i++) gap += opts.layers[i].h;
    var bottom = top + plate + gap;
    var w = x0 + width + 140, h = bottom + plate + 34;
    var body = '';

    // Füllung zwischen den Platten
    var y = top + plate;
    for (i = 0; i < opts.layers.length; i++) {
      var L = opts.layers[i];
      if (opts.split !== undefined) {
        var wd = width * opts.split;
        body += rect(x0, y, wd, L.h, 'diel') + text(x0 + wd / 2, y + L.h / 2 + 4, opts.splitLabel || '', 'middle');
        body += line(x0 + wd, y, x0 + wd, y + L.h, 'dash');
        body += text(x0 + wd + (width - wd) / 2, y + L.h / 2 + 4, 'Luft', 'middle', 'muted');
      } else {
        if (L.diel) body += rect(x0, y, width, L.h, 'diel');
        if (i > 0) body += line(x0, y, x0 + width, y, 'dash');
        if (L.label) body += text(x0 + width / 2, y + L.h / 2 + 5, L.label, 'middle', L.diel ? '' : 'muted');
      }
      y += L.h;
    }
    // Platten
    body += rect(x0, top, width, plate, 'plate') + rect(x0, bottom, width, plate, 'plate');
    if (opts.topLabel) body += text(x0 + width / 2, top - 8, opts.topLabel, 'middle');
    // Spannung bzw. Ladung links
    if (opts.leftTop) body += text(x0 - 10, top + 7, opts.leftTop, 'end');
    if (opts.leftBottom) body += text(x0 - 10, bottom + 7, opts.leftBottom, 'end');
    if (opts.leftMid) body += text(x0 - 10, (top + bottom) / 2 + 9, opts.leftMid, 'end');
    // Maßpfeile rechts
    var dims = opts.dims || [];
    for (i = 0; i < dims.length; i++) {
      var dx = x0 + width + 16 + (dims[i].offset || 0);
      body += line(x0 + width + 2, top + plate + dims[i].from, dx + 6, top + plate + dims[i].from, 'thin');
      body += line(x0 + width + 2, top + plate + dims[i].to, dx + 6, top + plate + dims[i].to, 'thin');
      body += dim(dx, top + plate + dims[i].from, dx, top + plate + dims[i].to, dims[i].label, -8, 'start');
    }
    if (opts.extra) body += opts.extra(x0, top, width, bottom, plate);
    return svg(w, h, body);
  }

  // ---------- Konzentrische Kreise (Kugel/Zylinder im Schnitt) ----------
  // circles: [{ r: m, cls, label, angle (Grad, Richtung des Radiuspfeils) }]
  // maxPx: Radius des größten Kreises in Pixel
  function concentric(circles, opts) {
    var rmax = 0, i;
    for (i = 0; i < circles.length; i++) rmax = Math.max(rmax, circles[i].r);
    var maxPx = opts.maxPx || 110;
    var s = maxPx / rmax;
    var cx = maxPx + 30, cy = maxPx + 22;
    var w = 2 * maxPx + 60 + (opts.side || 270), h = Math.max(2 * maxPx + 44, 40 + (opts.notes || []).length * 22);
    var body = '';
    // große Kreise zuerst (Füllung liegt unten)
    var order = circles.slice().sort(function (a, b) { return b.r - a.r; });
    for (i = 0; i < order.length; i++) body += circle(cx, cy, order[i].r * s, order[i].cls);
    for (i = 0; i < circles.length; i++) {
      var c = circles[i];
      if (!c.label) continue;
      var a = (c.angle || 0) * Math.PI / 180;
      var ex = cx + c.r * s * Math.cos(a), ey = cy - c.r * s * Math.sin(a);
      body += arrow(cx, cy, ex, ey, 'thin');
      // Beschriftung kurz hinter der Pfeilspitze
      body += text(ex + 8 * Math.cos(a), ey - 8 * Math.sin(a) + 4, c.label, Math.cos(a) < -0.3 ? 'end' : 'start');
    }
    if (opts.center) body += opts.center(cx, cy);
    else body += circle(cx, cy, 2.5, 'dot');
    // Beschriftungen rechts neben der Abbildung
    var notes = opts.notes || [];
    for (i = 0; i < notes.length; i++) body += text(2 * maxPx + 70, 30 + i * 22, notes[i], 'start');
    if (opts.extra) body += opts.extra(cx, cy, s);
    return svg(w, h, body);
  }

  // =====================================================================
  //  Abbildungen je Aufgabentyp
  // =====================================================================

  function coulomb(p) {
    return twoCharges(p.Q1, p.Q2, 'Q_1 = ' + qText(p.Q1), 'Q_2 = ' + qText(p.Q2),
      'r = ' + val(p.r, p.rUnit || 'cm', p.rUnit === 'mm' ? 1e-3 : 1e-2),
      (p.epsR || 1) !== 1 ? 'ε_r = ' + p.epsR : '');
  }

  function feldPunkt(p) {
    return coordSystem([{ x: p.qx, y: p.qy, Q: p.Q, label: 'Q = ' + qText(p.Q) }], [{ x: p.px, y: p.py, label: 'P' }]);
  }

  function superposition(p) {
    return coordSystem([
      { x: p.x1, y: p.y1, Q: p.Q1, label: 'Q_1 = ' + qText(p.Q1) },
      { x: p.x2, y: p.y2, Q: p.Q2, label: 'Q_2 = ' + qText(p.Q2) }
    ], [{ x: p.px, y: p.py, label: 'P' }]);
  }

  function platte(p) {
    var AUnit = p.AUnit || 'cm²';
    return plateCap({
      layers: [{ h: 70, diel: true, label: 'ε_r = ' + p.epsR }],
      topLabel: 'A = ' + val(p.A, AUnit, AUnit === 'mm²' ? 1e-6 : 1e-4),
      leftTop: '+', leftBottom: '−', leftMid: 'U = ' + val(p.U, 'V', 1),
      dims: [{ from: 0, to: 70, label: 'd = ' + val(p.d, 'mm', 1e-3) }]
    });
  }

  // abgeklemmter Kondensator, Abstand wird von d1 auf d2 vergrößert
  function energieKraft(p) {
    var h1 = 40, h2 = 40 * p.d2 / p.d1;
    var x0 = 70, width = 220, top = 40, plate = 7;
    var bottom = top + plate + h2;
    var body = '';
    // untere Platte fest, obere Platte vorher (gestrichelt) und nachher
    var yBefore = bottom - h1 - plate;
    body += rect(x0, yBefore, width, plate, 'ghost') + text(x0 - 10, yBefore + 7, 'vorher', 'end', 'muted');
    body += rect(x0, top, width, plate, 'plate') + text(x0 - 10, top + 7, '+Q', 'end');
    body += rect(x0, bottom, width, plate, 'plate') + text(x0 - 10, bottom + 7, '−Q', 'end');
    body += arrow(x0 + width / 2, top - 26, x0 + width / 2, top - 4) + text(x0 + width / 2 + 8, top - 16, 'F ?', 'start');
    body += text(x0 + width / 2, bottom + plate + 22, 'A = ' + val(p.A, 'cm²', 1e-4) + ', Q = ' + val(p.Q, 'nAs', 1e-9) + ', Luft, abgeklemmt', 'middle');
    var dx1 = x0 + width + 18, dx2 = x0 + width + 92;
    body += dim(dx1, yBefore + plate, dx1, bottom, 'd_1 = ' + val(p.d1, 'mm', 1e-3), -6, 'start');
    body += dim(dx2, top + plate, dx2, bottom, 'd_2 = ' + val(p.d2, 'mm', 1e-3), -6, 'start');
    return svg(x0 + width + 200, bottom + plate + 34, body);
  }

  function gaussKugel(p) {
    return concentric([
      { r: p.R, cls: 'rho', label: 'R', angle: 90 },
      { r: p.r1, cls: 'dash', label: 'r_1', angle: 200 },
      { r: p.r2, cls: 'dash', label: 'r_2', angle: 330 }
    ], {
      maxPx: 105,
      notes: ['ϱ = ' + val(p.rho, 'µAs/m³', 1e-6), 'R = ' + val(p.R, 'cm', 1e-2), 'r_1 = ' + val(p.r1, 'cm', 1e-2), 'r_2 = ' + val(p.r2, 'cm', 1e-2), 'Vakuum']
    });
  }

  function gaussZylinder(p, rho) {
    if ((p.variant || 'linie') === 'linie') {
      return concentric([{ r: rho, cls: 'dash', label: 'ρ', angle: 35 }], {
        maxPx: 80,
        center: function (cx, cy) { return circle(cx, cy, 5, 'pos') + text(cx - 10, cy + 20, 'λ', 'end'); },
        notes: ['Querschnitt (Linienladung ⟂ Bildebene)', 'λ = ' + val(p.lambda, 'nAs/m', 1e-9), 'ρ = ' + val(rho, 'mm', 1e-3),
          'Länge des Gauß-Zylinders:', 'l = ' + val(p.l, 'cm', 1e-2)]
      });
    }
    return concentric([
      { r: p.R, cls: 'tube', label: 'R', angle: 120 },
      { r: rho, cls: 'dash', label: 'ρ', angle: 20 }
    ], {
      maxPx: 100,
      notes: ['Querschnitt des Rohrs', 'σ = ' + val(p.sigma, 'nAs/m²', 1e-9), 'R = ' + val(p.R, 'cm', 1e-2), 'ρ = ' + val(rho, 'cm', 1e-2)]
    });
  }

  function potentialArbeit(p) {
    var rmax = Math.max(p.r1, p.r2);
    var s = 230 / rmax;
    var qx = 90, qy = 120;
    var a1 = 12 * Math.PI / 180, a2 = -28 * Math.PI / 180;
    var x1 = qx + p.r1 * s * Math.cos(a1), y1 = qy - p.r1 * s * Math.sin(a1);
    var x2 = qx + p.r2 * s * Math.cos(a2), y2 = qy - p.r2 * s * Math.sin(a2);
    var body = '';
    body += line(qx, qy, x1, y1, 'thin') + line(qx, qy, x2, y2, 'thin');
    body += charge(qx, qy, p.Q, 'Q', 0, 32);
    body += point(x1, y1, '1', 6, -8) + point(x2, y2, '2', 6, 16);
    // an den Strecken nur die Namen, die Werte stehen rechts
    body += text((qx + x1) / 2, (qy + y1) / 2 - 8, 'r_1', 'middle');
    body += text((qx + x2) / 2, (qy + y2) / 2 + 18, 'r_2', 'middle');
    // Weg der Probeladung
    var mx = Math.max(x1, x2) + 40, my = (y1 + y2) / 2;
    body += '<path class="dash" d="M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' Q' + mx.toFixed(1) + ',' + my.toFixed(1) + ' ' + x2.toFixed(1) + ',' + y2.toFixed(1) + '"/>';
    body += text(mx + 4, my + 4, 'q', 'start');
    var nx = Math.max(x1, x2, mx) + 40;
    var notes = ['Q = ' + qText(p.Q), 'q = ' + qText(p.q), 'r_1 = ' + val(p.r1, 'cm', 1e-2), 'r_2 = ' + val(p.r2, 'cm', 1e-2), 'Vakuum'];
    for (var i = 0; i < notes.length; i++) body += text(nx, 40 + i * 22, notes[i], 'start');
    return svg(nx + 120, 250, body);
  }

  function linienSpannung(p) {
    return concentric([
      { r: p.rho1, cls: 'dash', label: 'ρ_1', angle: 150 },
      { r: p.rho2, cls: 'dash', label: 'ρ_2', angle: 30 }
    ], {
      maxPx: 105,
      center: function (cx, cy) { return circle(cx, cy, 5, 'pos') + text(cx + 10, cy + 18, 'λ', 'start'); },
      notes: ['Querschnitt (Linienladung ⟂ Bildebene)', 'λ = ' + val(p.lambda, 'nAs/m', 1e-9), 'ρ_1 = ' + val(p.rho1, 'mm', 1e-3),
        'ρ_2 = ' + val(p.rho2, 'cm', 1e-2), (p.epsR || 1) === 1 ? 'Vakuum' : 'ε_r = ' + p.epsR]
    });
  }

  function schichtReihe(p) {
    var total = 90;
    var h1 = total * p.d1 / (p.d1 + p.d2);
    h1 = Math.max(22, Math.min(68, h1));    // lesbar halten (nicht maßstäblich bei extremen Werten)
    var h2 = total - h1;
    return plateCap({
      layers: [{ h: h1, diel: false, label: 'Luft' }, { h: h2, diel: true, label: 'ε_r = ' + p.epsR }],
      topLabel: 'A = ' + val(p.A, 'cm²', 1e-4),
      leftTop: '+', leftBottom: '−', leftMid: 'U = ' + val(p.U, 'V', 1),
      dims: [{ from: 0, to: h1, label: 'd_1 = ' + val(p.d1, 'mm', 1e-3) }, { from: h1, to: total, label: 'd_2 = ' + val(p.d2, 'mm', 1e-3) }]
    });
  }

  function schichtParallel(p) {
    return plateCap({
      layers: [{ h: 70 }],
      split: p.frac,
      splitLabel: 'ε_r = ' + p.epsR,
      topLabel: 'A = ' + val(p.A, 'cm²', 1e-4) + ' (gesamt), ' + num(p.frac * 100) + ' % mit Dielektrikum',
      leftTop: '+', leftBottom: '−', leftMid: 'U = ' + val(p.U, 'V', 1),
      dims: [{ from: 0, to: 70, label: 'd = ' + val(p.d, 'mm', 1e-3) }]
    });
  }

  function kugelkondensator(p, uText) {
    var epsR = p.epsR || 1;
    return concentric([
      { r: p.ra, cls: epsR === 1 ? 'shell' : 'shell diel', label: 'r_a', angle: 40 },
      { r: p.ri, cls: 'metal', label: 'r_i', angle: 160 }
    ], {
      maxPx: 100,
      notes: ['r_i = ' + val(p.ri, 'cm', 1e-2), 'r_a = ' + val(p.ra, 'cm', 1e-2), epsR === 1 ? 'Luft' : 'ε_r = ' + epsR, uText]
    });
  }

  function zylinderkondensator(p) {
    var epsR = p.epsR || 1;
    return concentric([
      { r: p.ra, cls: epsR === 1 ? 'shell' : 'shell diel', label: 'r_a', angle: 40 },
      { r: p.ri, cls: 'metal', label: 'r_i', angle: 200 }
    ], {
      maxPx: 100,
      notes: ['Querschnitt, Länge l = ' + val(p.l, 'cm', 1e-2), 'r_i = ' + val(p.ri, 'mm', 1e-3), 'r_a = ' + val(p.ra, 'mm', 1e-3),
        epsR === 1 ? 'Luft' : 'ε_r = ' + epsR, 'U = ' + val(p.U, 'V', 1)]
    });
  }

  // zwei Bilder nebeneinander: vorher (Luft) und nachher (Dielektrikum)
  function dielektrikum(p) {
    var mode = p.mode || 'abgeklemmt';
    var width = 150, gap = 60, top = 30, plate = 6, x0 = 100, x1 = x0 + width + 90;
    var body = '';
    function cap(x, diel, title) {
      var b = text(x + width / 2, 18, title, 'middle', 'muted');
      if (diel) b += rect(x, top + plate, width, gap, 'diel') + text(x + width / 2, top + plate + gap / 2 + 5, 'ε_r = ' + p.epsR, 'middle');
      else b += text(x + width / 2, top + plate + gap / 2 + 5, 'Luft', 'middle', 'muted');
      b += rect(x, top, width, plate, 'plate') + rect(x, top + plate + gap, width, plate, 'plate');
      return b;
    }
    body += cap(x0, false, 'vorher') + cap(x1, true, 'nachher');
    body += arrow(x0 + width + 18, top + plate + gap / 2, x1 - 18, top + plate + gap / 2);
    body += text(x0 - 6, top + plate + gap / 2 + 5, 'U_0 = ' + val(p.U0, 'V', 1), 'end');
    var yb = top + 2 * plate + gap + 26;
    body += text(x0 + width / 2, yb, 'A = ' + val(p.A, 'cm²', 1e-4) + ', d = ' + val(p.d, 'mm', 1e-3), 'middle');
    body += text(x1 + width / 2, yb, mode === 'abgeklemmt' ? 'von der Quelle getrennt' : 'an der Quelle (U_0 bleibt)', 'middle');
    return svg(x1 + width + 20, yb + 14, body);
  }

  // Ladungsanordnung auf Quadrat- oder Dreiecksecken (Werte nur im Bild)
  // corners: [{ x, y (m), Q (As oder 0 = leer), label }], center: { x, y, label } oder null, a: Seitenlänge (m)
  function anordnung(corners, center, a, opts) {
    var s = 220 / a;                     // Seitenlänge 220 px
    var xs = corners.map(function (c) { return c.x; });
    var ys = corners.map(function (c) { return c.y; });
    var xmin = Math.min.apply(null, xs), ymax = Math.max.apply(null, ys);
    var ox = 110, oy = 60;
    function X(x) { return ox + (x - xmin) * s; }
    function Y(y) { return oy + (ymax - y) * s; }
    var body = '';
    // Kanten der Figur
    for (var i = 0; i < corners.length; i++) {
      var c1 = corners[i], c2 = corners[(i + 1) % corners.length];
      body += line(X(c1.x), Y(c1.y), X(c2.x), Y(c2.y), 'dash');
    }
    // Seitenlänge an der unteren Kante
    var bl = corners[opts.dimFrom], br = corners[opts.dimTo];
    body += dim(X(bl.x), Y(bl.y) + 34, X(br.x), Y(br.y) + 34, 'a = ' + val(a, 'cm', 1e-2), -12);
    // Koordinatenachsen (Richtungen) am Ursprung
    var o = opts.origin;
    body += arrow(X(o.x), Y(o.y), X(o.x) + 46, Y(o.y), 'axis') + text(X(o.x) + 50, Y(o.y) + 4, 'x', 'start', 'muted');
    body += arrow(X(o.x), Y(o.y), X(o.x), Y(o.y) - 46, 'axis') + text(X(o.x) + 4, Y(o.y) - 50, 'y', 'start', 'muted');
    if (center) body += point(X(center.x), Y(center.y), center.label, 8, 16);
    for (var k = 0; k < corners.length; k++) {
      var c = corners[k];
      var right = X(c.x) > ox + 110;
      if (c.Q === 0) {
        body += circle(X(c.x), Y(c.y), 4, 'hollow');
      } else {
        body += charge(X(c.x), Y(c.y), c.Q, c.label, right ? 16 : -16, -16);
      }
    }
    var w = 440, h = oy + (ymax - Math.min.apply(null, ys)) * s + 70;
    return svg(w, h, body);
  }

  // =====================================================================
  //  Abbildungen für MC-Fragen (schematisch, mit Platzhaltern statt Zahlen)
  // =====================================================================

  // Ein Kondensator-Bild für "vorher/nachher".
  // o: { gap (px), diel (bool), dielLabel, dimLabel, source: 'quelle' | 'abgeklemmt' | null, title, uLabel }
  function capPanel(x, top, o) {
    var width = 130, plate = 6;
    var bottom = top + plate + o.gap;
    var b = '';
    if (o.title) b += text(x + width / 2, top - 12, o.title, 'middle', 'muted');
    if (o.diel) b += rect(x, top + plate, width, o.gap, 'diel') + text(x + width / 2, top + plate + o.gap / 2 + 5, o.dielLabel || 'ε_r', 'middle');
    b += rect(x, top, width, plate, 'plate') + rect(x, bottom, width, plate, 'plate');
    // Zuleitungen links
    var wx = x - 26;
    b += line(x, top + 3, wx, top + 3) + line(x, bottom + 3, wx, bottom + 3);
    var my = (top + bottom + plate) / 2;
    if (o.source === 'quelle') {
      // Spannungsquelle: langer dünner und kurzer dicker Strich
      b += line(wx, top + 3, wx, my - 5) + line(wx, my + 5, wx, bottom + 3);
      b += line(wx - 12, my - 5, wx + 12, my - 5) + '<line x1="' + (wx - 6) + '" y1="' + (my + 5) + '" x2="' + (wx + 6) + '" y2="' + (my + 5) + '" class="thick"/>';
      if (o.uLabel) b += text(wx - 16, my + 5, o.uLabel, 'end');
    } else if (o.source === 'abgeklemmt') {
      // offene Anschlüsse
      b += circle(wx - 3, top + 3, 3, 'hollow') + circle(wx - 3, bottom + 3, 3, 'hollow');
      b += text(wx - 10, top + 8, '+Q', 'end') + text(wx - 10, bottom + 8, '−Q', 'end');
    }
    if (o.dimLabel) b += dim(x + width + 12, top + plate, x + width + 12, bottom, o.dimLabel, -6, 'start');
    return { svg: b, bottom: bottom + plate };
  }

  // Zwei Kondensatoren nebeneinander mit Pfeil dazwischen
  function capChange(left, right, note) {
    var top = 34;
    var l = capPanel(90, top, left);
    var r = capPanel(430, top, right);   // rechts genug Platz für die Quelle des zweiten Kondensators
    var h = Math.max(l.bottom, r.bottom);
    var my = top + 3 + Math.min(left.gap, right.gap) / 2 + 3;
    var body = l.svg + r.svg + arrow(262, my, 330, my);
    if (note) body += text(320, h + 26, note, 'middle', 'muted');
    return svg(640, h + (note ? 40 : 20), body);
  }

  // Abstand zweier Ladungen ändert sich: zwei Zeilen "vorher" und "nachher"
  function chargesChange(rBefore, rAfter) {
    var body = '';
    function row(y, len, label, title) {
      var x1 = 110, x2 = 110 + len;
      return text(20, y + 5, title, 'start', 'muted') + charge(x1, y, 1, 'Q_1', 0, -18) + charge(x2, y, 1, 'Q_2', 0, -18) +
        dim(x1, y + 24, x2, y + 24, label, -12);
    }
    body += row(40, rBefore.len, rBefore.label, 'vorher') + row(130, rAfter.len, rAfter.label, 'nachher');
    return svg(Math.max(rBefore.len, rAfter.len) + 170, 180, body);
  }

  // Punktladung Q und Aufpunkt P im Abstand r, vorher und nachher
  function pointChange(qBefore, rBefore, qAfter, rAfter, lenBefore, lenAfter) {
    var body = '';
    function row(y, len, qLabel, rLabel, title) {
      return text(20, y + 5, title, 'start', 'muted') + charge(110, y, 1, qLabel, 0, -18) + point(110 + len, y, 'P', 8, -8) +
        dim(110, y + 24, 110 + len, y + 24, rLabel, -12);
    }
    body += row(40, lenBefore, qBefore, rBefore, 'vorher') + row(130, lenAfter, qAfter, rAfter, 'nachher');
    return svg(Math.max(lenBefore, lenAfter) + 170, 180, body);
  }

  // Linienladung im Querschnitt mit zwei Abständen
  function lineChange(n) {
    return concentric([
      { r: 1, cls: 'dash', label: 'ρ', angle: 150 },
      { r: n, cls: 'dash', label: n + 'ρ', angle: 20 }
    ], {
      maxPx: 95, side: 230,
      center: function (cx, cy) { return circle(cx, cy, 5, 'pos') + text(cx + 10, cy + 18, 'λ', 'start'); },
      notes: ['Querschnitt: lange Linienladung λ', 'senkrecht zur Bildebene']
    });
  }

  // Geschichteter Kondensator: 'reihe' (Schichten übereinander) oder 'parallel' (nebeneinander)
  // labels: Beschriftung der beiden Materialien; arrows: Feldlinien zeichnen
  function layers(kind, label1, label2) {
    var x0 = 70, width = 240, top = 30, plate = 7, gap = 100;
    var bottom = top + plate + gap;
    var body = '';
    if (kind === 'reihe') {
      body += rect(x0, top + plate, width, gap / 2, 'diel light') + rect(x0, top + plate + gap / 2, width, gap / 2, 'diel');
      body += line(x0, top + plate + gap / 2, x0 + width, top + plate + gap / 2, 'boundary');
      body += text(x0 + width + 10, top + plate + gap / 4 + 5, label1, 'start') + text(x0 + width + 10, top + plate + 3 * gap / 4 + 5, label2, 'start');
    } else {
      body += rect(x0, top + plate, width / 2, gap, 'diel light') + rect(x0 + width / 2, top + plate, width / 2, gap, 'diel');
      body += line(x0 + width / 2, top + plate, x0 + width / 2, bottom, 'boundary');
      body += text(x0 + width / 4, bottom + plate + 20, label1, 'middle') + text(x0 + 3 * width / 4, bottom + plate + 20, label2, 'middle');
    }
    // Feldlinien von oben (+) nach unten (−)
    for (var i = 1; i <= 5; i++) {
      var fx = x0 + i * width / 6;
      body += arrow(fx, top + plate + 4, fx, bottom - 4, 'fieldline');
    }
    body += rect(x0, top, width, plate, 'plate') + rect(x0, bottom, width, plate, 'plate');
    body += text(x0 - 10, top + 7, '+', 'end') + text(x0 - 10, bottom + 7, '−', 'end');
    body += text(x0 + width / 2, top - 8, kind === 'reihe' ? 'Grenzfläche quer zum Feld' : 'Grenzfläche entlang des Feldes', 'middle', 'muted');
    return svg(x0 + width + 110, bottom + plate + (kind === 'reihe' ? 16 : 34), body);
  }

  // Zwei Dielektrika nebeneinander mit Grenzfläche (Grenzflächenkraft)
  function interfaceFig() {
    var x0 = 40, top = 20, w = 300, h = 120;
    var body = rect(x0, top, w / 2, h, 'diel') + rect(x0 + w / 2, top, w / 2, h, 'diel light');
    body += line(x0 + w / 2, top, x0 + w / 2, top + h, 'boundary');
    for (var i = 1; i <= 4; i++) {
      var y = top + i * h / 5;
      body += arrow(x0 + 10, y, x0 + w - 10, y, 'fieldline');
    }
    body += text(x0 + w / 4, top + h + 20, 'ε_1 (größer)', 'middle') + text(x0 + 3 * w / 4, top + h + 20, 'ε_2 (kleiner)', 'middle');
    body += text(x0 + w / 2, top + h + 40, 'Grenzfläche: Kraft in welche Richtung?', 'middle', 'muted');
    return svg(x0 + w + 40, top + h + 50, body);
  }

  // Faraday-Käfig: Metallkasten, Ladung außen, Punkt P innen
  function faradayFig() {
    var body = charge(50, 80, 1, 'Q', 0, -18);
    body += rect(130, 25, 180, 110, 'box') + rect(140, 35, 160, 90, 'cavity');
    body += point(220, 80, 'P', 8, -8) + text(220, 155, 'Metallkasten, ungeladen', 'middle', 'muted');
    return svg(340, 165, body);
  }

  // Influenz: Punktladung und ungeladene Metallkugel
  function influenzFig(positive) {
    var body = charge(60, 70, positive ? 1 : -1, 'Q', 0, -18);
    body += circle(230, 70, 45, 'metal') + text(230, 140, 'Metallkugel, ungeladen, isoliert', 'middle', 'muted');
    return svg(330, 150, body);
  }

  // +Q und −Q mit Mittelpunkt M
  function dipoleFig() {
    var body = charge(60, 60, 1, '+Q', 0, -18) + charge(300, 60, -1, '−Q', 0, -18) + point(180, 60, 'M', 0, -12);
    body += dim(60, 92, 300, 92, 'd', -12) + text(180, 125, 'φ(M) = 0', 'middle');
    return svg(360, 135, body);
  }

  // geschlossene Hüllfläche, Ladung außerhalb
  function gaussOutsideFig() {
    var body = '<ellipse cx="150" cy="80" rx="100" ry="58" class="dash"/>' + text(150, 85, 'Hüllfläche A', 'middle', 'muted');
    body += charge(320, 80, 1, 'Q', 0, -18);
    return svg(370, 160, body);
  }

  // Punktladung in kugelförmiger Hüllfläche, Radius vergrößert
  function gaussRadiusFig(n) {
    return concentric([
      { r: 1, cls: 'dash', label: 'R', angle: 140 },
      { r: n, cls: 'dash', label: n + 'R', angle: 20 }
    ], {
      maxPx: 95, side: 200,
      center: function (cx, cy) { return circle(cx, cy, 8, 'pos') + text(cx, cy + 4, '+', 'middle', 'sign small'); },
      notes: ['Punktladung im Mittelpunkt', 'Hüllfläche: Radius R → ' + n + 'R']
    });
  }

  // leitende Hohlkugel mit Ladung Q, Punkt P im Hohlraum
  function hollowFig() {
    return concentric([{ r: 1, cls: 'shell', label: '', angle: 0 }], {
      maxPx: 80, side: 220,
      center: function (cx, cy) { return point(cx - 25, cy + 15, 'P', 8, -8); },
      notes: ['leitende Hohlkugel', 'Ladung Q auf der Hülle', 'innen keine Ladung']
    });
  }

  // homogen geladene Kugel mit Radiuspfeil r innen
  function sphereInsideFig() {
    return concentric([{ r: 1, cls: 'rho', label: 'R', angle: 90 }, { r: 0.55, cls: 'dash', label: 'r', angle: 330 }], {
      maxPx: 85, side: 220,
      notes: ['homogene Raumladung ϱ', 'Aufpunkt innen: r < R']
    });
  }

  // Äquipotentiallinien um eine Ladung, A und B auf derselben Linie
  function equipotentialFig() {
    var cx = 70, cy = 95;
    var body = '';
    var radii = [45, 85, 125];
    for (var i = 0; i < radii.length; i++) {
      body += '<path class="dash" d="M' + (cx + radii[i] * Math.cos(-1.1)).toFixed(1) + ',' + (cy + radii[i] * Math.sin(-1.1)).toFixed(1) +
        ' A' + radii[i] + ',' + radii[i] + ' 0 0 1 ' + (cx + radii[i] * Math.cos(1.1)).toFixed(1) + ',' + (cy + radii[i] * Math.sin(1.1)).toFixed(1) + '"/>';
    }
    body += charge(cx, cy, 1, 'Q', 0, 30);
    var a = -0.7, b = 0.6, r = 85;
    body += point(cx + r * Math.cos(a), cy + r * Math.sin(a), 'A', 8, -6) + point(cx + r * Math.cos(b), cy + r * Math.sin(b), 'B', 8, 14);
    body += text(cx + 140, cy + 5, 'φ = const', 'start', 'muted');
    return svg(300, 195, body);
  }

  // Schaltbild: zwei Kondensatoren in Reihe oder parallel
  function circuitFig(series, c1, c2) {
    function capV(x, y, label) {     // senkrechter Kondensator bei (x, y), Leitung waagrecht
      return line(x - 5, y - 16, x - 5, y + 16, 'thick') + line(x + 5, y - 16, x + 5, y + 16, 'thick') + text(x, y - 24, label, 'middle');
    }
    var body = '';
    if (series) {
      body += line(30, 70, 145, 70) + line(155, 70, 245, 70) + line(255, 70, 370, 70);
      body += capV(150, 70, 'C_1 = ' + c1) + capV(250, 70, 'C_2 = ' + c2);
      body += circle(30, 70, 4, 'hollow') + circle(370, 70, 4, 'hollow');
      return svg(400, 110, body);
    }
    body += line(30, 90, 120, 90) + line(280, 90, 370, 90);
    body += line(120, 50, 120, 130) + line(280, 50, 280, 130);
    body += line(120, 50, 195, 50) + line(205, 50, 280, 50) + line(120, 130, 195, 130) + line(205, 130, 280, 130);
    body += capV(200, 50, 'C_1 = ' + c1) + capV(200, 130, '');
    body += text(200, 166, 'C_2 = ' + c2, 'middle');
    body += circle(30, 90, 4, 'hollow') + circle(370, 90, 4, 'hollow');
    return svg(400, 175, body);
  }

  // Elektron wird zwischen zwei Platten beschleunigt
  function electronFig(uLabel) {
    var body = rect(60, 20, 7, 110, 'plate') + rect(260, 20, 7, 110, 'plate');
    body += text(63, 148, '−', 'middle') + text(263, 148, '+', 'middle');
    body += charge(85, 75, -1, 'e', 0, -18) + arrow(100, 75, 170, 75);
    body += text(165, 15, 'U = ' + uLabel, 'middle');
    body += text(63, 165, 'Start (v = 0)', 'middle', 'muted');
    return svg(330, 175, body);
  }

  // =====================================================================
  //  Abbildungen der Altklausur-Rechenaufgaben
  // =====================================================================

  // Ladungsbilanz: Metallstück mit Masse und Stoff
  function ladungsbilanz(massLabel, stoffLabel) {
    var body = rect(40, 30, 150, 80, 'metal') + text(115, 66, stoffLabel, 'middle') + text(115, 90, massLabel, 'middle');
    body += arrow(205, 70, 265, 70) + text(275, 66, 'Elektronen:', 'start', 'muted') + text(275, 88, 'N_e, Q = ?', 'start');
    return svg(380, 140, body);
  }

  // Zwei Körper mit Masse und Ladung im Abstand r (Coulomb gegen Gravitation)
  function gravitation(label1, label2, sign1, sign2, distLabel) {
    var y = 60, x1 = 70, x2 = 310;
    var body = charge(x1, y, sign1, label1, 0, -20) + charge(x2, y, sign2, label2, 0, -20);
    body += dim(x1, y + 26, x2, y + 26, distLabel, -12);
    return svg(380, 125, body);
  }

  // Pendel: zwei geladene Kugeln an Fäden vom selben Aufhängepunkt
  function pendel(qLabel, aLabel, alphaDeg) {
    var cx = 190, top = 20, L = 130;
    var al = Math.min(alphaDeg, 35) * Math.PI / 180;           // Darstellung: höchstens 35°
    var dx = L * Math.sin(al), dy = L * Math.cos(al);
    var x1 = cx - dx, x2 = cx + dx, y = top + dy;
    var body = line(cx - 60, top, cx + 60, top, 'thick');
    body += line(cx, top, cx, y + 10, 'dash');
    body += line(cx, top, x1, y) + line(cx, top, x2, y);
    // Winkelbogen rechts
    var r = 38;
    body += '<path class="thin" d="M' + cx + ',' + (top + r) + ' A' + r + ',' + r + ' 0 0 0 ' +
      (cx + r * Math.sin(al)).toFixed(1) + ',' + (top + r * Math.cos(al)).toFixed(1) + '"/>';
    body += text(cx + 8, top + r + 14, 'α', 'start');
    body += charge(x1, y, 1, qLabel, -16, 4) + charge(x2, y, 1, qLabel, 16, 4);
    body += dim(x1, y + 28, cx, y + 28, aLabel, -12) + dim(cx, y + 28, x2, y + 28, aLabel, -12);
    return svg(380, y + 52, body);
  }

  // Senkrechter Plattenkondensator, bis zur Höhe h mit Flüssigkeit gefüllt
  function teilgefuellt(hFrac, labels) {
    var x0 = 150, gap = 70, top = 20, H = 150, pw = 7;
    var hpx = H * hFrac;
    var body = rect(x0 + pw, top + H - hpx, gap, hpx, 'diel') + text(x0 + pw + gap / 2, top + H - hpx / 2 + 5, labels.eps, 'middle');
    body += text(x0 + pw + gap / 2, top + (H - hpx) / 2 + 5, 'Luft', 'middle', 'muted');
    body += line(x0 + pw - 30, top + H - hpx, x0 + pw + gap + 30, top + H - hpx, 'dash');
    body += rect(x0, top, pw, H, 'plate') + rect(x0 + pw + gap, top, pw, H, 'plate');
    // Maße
    body += dim(x0 - 20, top, x0 - 20, top + H, labels.H, 8, 'end');
    body += dim(x0 + 2 * pw + gap + 22, top + H - hpx, x0 + 2 * pw + gap + 22, top + H, labels.h, -8, 'start');
    body += dim(x0 + pw, top + H + 18, x0 + pw + gap, top + H + 18, labels.d, -12);
    if (labels.note) body += text(x0 + pw + gap / 2, top + H + 50, labels.note, 'middle', 'muted');
    return svg(400, top + H + 62, body);
  }

  // Leitende Kugelschale (r_i, r_a) mit Punktladung q im Mittelpunkt und Aufpunkt P
  function kugelschale(p, notes) {
    var rP = p.r;
    return concentric([
      { r: p.ra, cls: 'metal', label: 'r_a', angle: 40 },
      { r: p.ri, cls: 'cavity', label: 'r_i', angle: 150 },
      { r: rP, cls: 'dash', label: '', angle: 0 }
    ], {
      maxPx: 100, side: 260,
      center: function (cx, cy) { return circle(cx, cy, 8, p.q > 0 ? 'pos' : 'neg') + text(cx, cy + 4, p.q > 0 ? '+' : '−', 'middle', 'sign small') + text(cx + 10, cy + 20, 'q', 'start'); },
      extra: function (cx, cy, sc) { return point(cx + rP * sc * Math.cos(-0.6), cy - rP * sc * Math.sin(-0.6), 'P', 8, 10); },
      notes: notes
    });
  }

  // Teilweise (flächenteilig) gefülltes Dielektrikum: Fall abgeklemmt und Fall an der Quelle
  function energieZwei(f, epsLabel) {
    function panel(x, title, src) {
      var width = 130, top = 40, pw = 6, gap = 50;
      var b = text(x + width / 2, top - 14, title, 'middle', 'muted');
      b += rect(x, top + pw, width * f, gap, 'diel') + text(x + width * f / 2, top + pw + gap / 2 + 5, f >= 0.5 ? epsLabel : '', 'middle');
      if (f < 1) b += line(x + width * f, top + pw, x + width * f, top + pw + gap, 'dash');
      b += rect(x, top, width, pw, 'plate') + rect(x, top + pw + gap, width, pw, 'plate');
      var wx = x - 26, bottom = top + pw + gap, my = (top + bottom + pw) / 2;
      b += line(x, top + 3, wx, top + 3) + line(x, bottom + 3, wx, bottom + 3);
      if (src) {
        b += line(wx, top + 3, wx, my - 5) + line(wx, my + 5, wx, bottom + 3);
        b += line(wx - 12, my - 5, wx + 12, my - 5) + line(wx - 6, my + 5, wx + 6, my + 5, 'thick') + text(wx - 16, my + 5, 'U_0', 'end');
      } else {
        b += circle(wx - 3, top + 3, 3, 'hollow') + circle(wx - 3, bottom + 3, 3, 'hollow');
      }
      return b;
    }
    var body = panel(90, 'Fall 1: abgeklemmt', false) + panel(380, 'Fall 2: an der Quelle', true);
    if (f < 0.5) body += text(310, 150, 'Dielektrikum ' + epsLabel + ' füllt einen Teil der Fläche', 'middle', 'muted');
    return svg(560, 160, body);
  }

  // Punktladung mit gedachter Gauß-Kugel (Radius r)
  function punktKugel(notes) {
    return concentric([{ r: 1, cls: 'dash', label: 'r', angle: 30 }], {
      maxPx: 80, side: 230,
      center: function (cx, cy) { return circle(cx, cy, 8, 'pos') + text(cx, cy + 4, '+', 'middle', 'sign small') + text(cx - 12, cy + 20, 'Q', 'end'); },
      notes: notes
    });
  }

  // Würfel (Schrägbild) mit Ladung im Mittelpunkt
  function wuerfel(qLabel, aLabel) {
    var x = 80, y = 50, a = 120, o = 45;
    var body = rect(x, y, a, a, 'ghost');
    body += '<polygon class="ghost" points="' + x + ',' + y + ' ' + (x + o) + ',' + (y - o * 0.7) + ' ' + (x + a + o) + ',' + (y - o * 0.7) + ' ' + (x + a) + ',' + y + '"/>';
    body += '<polygon class="ghost" points="' + (x + a) + ',' + y + ' ' + (x + a + o) + ',' + (y - o * 0.7) + ' ' + (x + a + o) + ',' + (y + a - o * 0.7) + ' ' + (x + a) + ',' + (y + a) + '"/>';
    body += charge(x + a / 2 + o / 2, y + a / 2 - o * 0.35, 1, qLabel, 0, -18);
    body += dim(x, y + a + 16, x + a, y + a + 16, aLabel, -12);
    body += text(x + a + o + 20, y + 40, 'geschlossene Würfelfläche', 'start', 'muted');
    return svg(500, y + a + 40, body);
  }

  // =====================================================================
  //  Abbildungen für die Aufgabentypen aus den Altklausuren (Umkehraufgaben, Richtungen, Feldbilder)
  // =====================================================================

  // Beschriftung "n·a" für ein Vielfaches von a: 1 -> "a", −2 -> "−2a", 0 -> "0"
  function aText(n, unit) {
    unit = unit || 'a';
    if (n === 0) return '0';
    if (n === 1) return unit;
    if (n === -1) return '−' + unit;
    return num(n) + unit;
  }

  // Ladungen auf einer Geraden, mehrere Zeilen untereinander (z. B. "gegeben" und "Ersatz").
  // rows: [{ title, items: [{ x (in Einheiten von a), Q (Vorzeichen, 0 = unbekannt), label }], dims: [{ from, to, label }] }]
  function lineRows(rows) {
    var s = 110, x0 = 70, rowH = 110;
    var xmax = 0;
    rows.forEach(function (r) { r.items.forEach(function (it) { xmax = Math.max(xmax, it.x); }); });
    var body = '';
    rows.forEach(function (r, i) {
      var y = 60 + i * rowH;
      if (r.title) body += text(10, y - 42, r.title, 'start', 'muted');
      body += arrow(x0 - 40, y, x0 + xmax * s + 60, y, 'axis') + text(x0 + xmax * s + 64, y + 4, 'x', 'start', 'muted');
      r.items.forEach(function (it) {
        var X = x0 + it.x * s;
        if (it.point) body += point(X, y, it.label, -4, -12);
        else if (it.Q === 0) body += circle(X, y, 11, 'hollow') + text(X, y - 18, it.label, 'middle');
        else body += charge(X, y, it.Q, it.label, 0, -20);
      });
      (r.dims || []).forEach(function (d) {
        body += dim(x0 + d.from * s, y + 30, x0 + d.to * s, y + 30, d.label, -12);
      });
    });
    return svg(x0 + xmax * s + 100, 60 + rows.length * rowH - 40, body);
  }

  // Endliche Linienladung auf der y-Achse von −L bis L, Aufpunkt P und Punktladung Q auf der x-Achse.
  // o: { L, xP, xQ (in Einheiten von a), lambdaLabel, qSign, qLabel }
  function lineSegmentPoint(o) {
    var s = 60, ox = 60;
    var ymaxU = Math.max(o.L, 1) + 0.6;
    var oy = 24 + ymaxU * s;
    function X(u) { return ox + u * s; }
    function Y(u) { return oy - u * s; }
    var body = '';
    body += arrow(X(-0.6), Y(0), X(o.xQ + 1), Y(0), 'axis') + text(X(o.xQ + 1) + 4, Y(0) + 4, 'x', 'start', 'muted');
    body += arrow(X(0), Y(-ymaxU), X(0), Y(ymaxU), 'axis') + text(X(0) + 6, Y(ymaxU) + 4, 'y', 'start', 'muted');
    body += '<line x1="' + X(0) + '" y1="' + Y(o.L).toFixed(1) + '" x2="' + X(0) + '" y2="' + Y(-o.L).toFixed(1) + '" class="' + (o.lambdaSign < 0 ? 'arcneg' : 'arcpos') + '"/>';
    body += text(X(0) - 10, Y(o.L * 0.55), o.lambdaLabel, 'end');
    body += line(X(-0.12), Y(o.L), X(0.12), Y(o.L)) + text(X(-0.2), Y(o.L) + 4, aText(o.L), 'end', 'tick');
    body += line(X(-0.12), Y(-o.L), X(0.12), Y(-o.L)) + text(X(-0.2), Y(-o.L) + 4, aText(-o.L), 'end', 'tick');
    body += point(X(o.xP), Y(0), 'P', -4, -10) + text(X(o.xP), Y(0) + 20, '(' + aText(o.xP) + ', 0)', 'middle', 'tick');
    body += charge(X(o.xQ), Y(0), o.qSign, o.qLabel, 0, -20) + text(X(o.xQ), Y(0) + 28, '(' + aText(o.xQ) + ', 0)', 'middle', 'tick');
    return svg(X(o.xQ + 1) + 30, oy + ymaxU * s + 12, body);
  }

  // Senkrechter Plattenkondensator mit Flüssigkeit, aber Platten oben und unten (Quader, Schichtung in Reihe)
  function fuellstandLiegend(hFrac, labels) {
    var H = 130, hpx = H * hFrac;
    return plateCap({
      layers: [{ h: H - hpx, diel: false, label: 'Luft' }, { h: hpx, diel: true, label: labels.eps }],
      leftTop: '+', leftBottom: '−',
      topLabel: labels.top,
      dims: [{ from: 0, to: H, label: labels.H, offset: 50 }, { from: H - hpx, to: H, label: labels.h }]
    });
  }

  // Metalldraht im Querschnitt (Linienladung aus Elektronendichte) oder Kette von Ionen auf einer Länge l
  function drahtFig(kind, labels) {
    var body = '';
    if (kind === 'draht') {
      body += '<ellipse cx="80" cy="70" rx="16" ry="40" class="metal"/>';
      body += line(80, 30, 300, 30) + line(80, 110, 300, 110);
      body += '<path class="ln" d="M300,30 A16,40 0 0 1 300,110"/>';
      body += '<path class="dash" d="M300,30 A16,40 0 0 0 300,110"/>';
      body += dim(80, 70, 80, 30, labels.r, -16, 'start');
      body += text(190, 75, labels.n, 'middle');
      body += text(190, 140, labels.note, 'middle', 'muted');
      return svg(380, 152, body);
    }
    for (var i = 0; i < 9; i++) body += charge(50 + i * 34, 60, labels.sign, '', 0, 0);
    body += dim(50, 96, 50 + 8 * 34, 96, labels.l, -12);
    body += text(190, 24, labels.n, 'middle');
    return svg(380, 130, body);
  }

  // Raster in Einheiten von a mit Ladungen, Strecken und Punkten. Liefert { body, w, h } ab (ox, oy).
  // o: { xmin, xmax, ymin, ymax, s (px je a), charges: [{ x, y, Q, label }], segments: [{ x1, y1, x2, y2, sign, label }],
  //      points: [{ x, y, label }], ticks (bool), unit }
  function gridBody(o, ox, oy) {
    var s = o.s || 46;
    function X(u) { return ox + 20 + (u - o.xmin) * s; }
    function Y(u) { return oy + 20 + (o.ymax - u) * s; }
    var body = '';
    for (var gx = o.xmin; gx <= o.xmax; gx++) body += line(X(gx), Y(o.ymin), X(gx), Y(o.ymax), 'grid');
    for (var gy = o.ymin; gy <= o.ymax; gy++) body += line(X(o.xmin), Y(gy), X(o.xmax), Y(gy), 'grid');
    body += arrow(X(o.xmin), Y(0), X(o.xmax) + 14, Y(0), 'axis') + text(X(o.xmax) + 14, Y(0) + 16, 'x', 'start', 'muted');
    body += arrow(X(0), Y(o.ymin), X(0), Y(o.ymax) - 14, 'axis') + text(X(0) + 6, Y(o.ymax) - 10, 'y', 'start', 'muted');
    if (o.ticks) {
      for (var tx = o.xmin; tx <= o.xmax; tx++) if (tx !== 0) body += text(X(tx), Y(0) + 15, aText(tx, o.unit), 'middle', 'tick');
      for (var ty = o.ymin; ty <= o.ymax; ty++) if (ty !== 0) body += text(X(0) - 5, Y(ty) + 4, aText(ty, o.unit), 'end', 'tick');
    }
    (o.segments || []).forEach(function (g) {
      body += '<line x1="' + X(g.x1).toFixed(1) + '" y1="' + Y(g.y1).toFixed(1) + '" x2="' + X(g.x2).toFixed(1) + '" y2="' + Y(g.y2).toFixed(1) +
        '" class="' + (g.sign < 0 ? 'arcneg' : 'arcpos') + '"/>';
      if (g.label) {
        // Beschriftung seitlich der Strecke (senkrecht versetzt), Seite je Segment wählbar
        var len = Math.hypot(X(g.x2) - X(g.x1), Y(g.y2) - Y(g.y1)) || 1;
        var nx = (Y(g.y1) - Y(g.y2)) / len, ny = (X(g.x2) - X(g.x1)) / len;
        var side = g.side || 1;
        body += text((X(g.x1) + X(g.x2)) / 2 + side * nx * 16, (Y(g.y1) + Y(g.y2)) / 2 + side * ny * 16 + 4, g.label, 'middle');
      }
      body += circle(X(g.x1), Y(g.y1), 3, 'dot') + circle(X(g.x2), Y(g.y2), 3, 'dot');
    });
    (o.points || []).forEach(function (p) { body += point(X(p.x), Y(p.y), p.label); });
    (o.charges || []).forEach(function (c) {
      body += charge(X(c.x), Y(c.y), c.Q, c.label, 0, c.y >= o.ymax - 0.01 ? 26 : -16);
    });
    return { body: body, w: (o.xmax - o.xmin) * s + 50, h: (o.ymax - o.ymin) * s + 44 };
  }

  function gridFig(o) {
    var g = gridBody(o, 0, 0);
    return svg(g.w + 20, g.h, g.body);
  }

  // Vier kleine Anordnungen A–D nebeneinander (Rangfolge der Kraft auf q im Ursprung)
  function rankPanels(panels) {
    var body = '', x = 0, h = 0;
    panels.forEach(function (p, i) {
      var g = gridBody({ xmin: -2, xmax: 2, ymin: -2, ymax: 2, s: 30, charges: p.charges }, x, 20);
      body += text(x + g.w / 2, 14, String.fromCharCode(65 + i), 'middle');
      body += g.body;
      x += g.w + 14;
      h = Math.max(h, g.h + 20);
    });
    return svg(x, h + 16, body);
  }

  // Viertelkreisbögen um den Mittelpunkt M. arcs: [{ q (Quadrant 0..3), sign }]
  function arcsFig(arcs, rLabel) {
    var cx = 150, cy = 130, R = 90;
    var body = arrow(cx - 120, cy, cx + 125, cy, 'axis') + text(cx + 128, cy + 4, 'x', 'start', 'muted');
    body += arrow(cx, cy + 115, cx, cy - 120, 'axis') + text(cx + 6, cy - 112, 'y', 'start', 'muted');
    body += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" class="ghost"/>';
    arcs.forEach(function (a) {
      var t0 = a.q * Math.PI / 2, t1 = t0 + Math.PI / 2;
      var x0 = cx + R * Math.cos(t0), y0 = cy - R * Math.sin(t0);
      var x1 = cx + R * Math.cos(t1), y1 = cy - R * Math.sin(t1);
      body += '<path class="' + (a.sign < 0 ? 'arcneg' : 'arcpos') + '" d="M' + x0.toFixed(1) + ',' + y0.toFixed(1) +
        ' A' + R + ',' + R + ' 0 0 0 ' + x1.toFixed(1) + ',' + y1.toFixed(1) + '"/>';
      var tm = t0 + Math.PI / 4;
      body += text(cx + (R + 22) * Math.cos(tm), cy - (R + 22) * Math.sin(tm) + 5, a.sign < 0 ? '−λ' : '+λ', 'middle');
    });
    body += point(cx, cy, 'M', -8, 18);
    body += dim(cx, cy, cx + R * Math.cos(-Math.PI / 8 * 3), cy + R * Math.sin(Math.PI / 8 * 3), rLabel, 12);
    return svg(310, 265, body);
  }

  // Feldlinienbild zweier Punktladungen, bei (−1, 0) und (1, 0) (Modelleinheiten).
  // Die Linien werden nur für die Darstellung numerisch verfolgt (Schritte entlang E).
  // q1, q2: Ladungen als kleine ganze Zahlen mit Vorzeichen. points: [{ x, y, label }]
  // Die Zahl der Linien ist proportional zu |Q| (4 Linien je Einheit). Vorzeichen werden nicht gezeigt.
  function fieldLines(q1, q2, points) {
    var Qs = [{ x: -1, y: 0, q: q1 }, { x: 1, y: 0, q: q2 }];
    var s = 70, W = 3.1, H = 2.1;
    function X(u) { return 20 + (u + W) * s; }
    function Y(v) { return 20 + (H - v) * s; }
    function E(x, y) {
      var ex = 0, ey = 0;
      for (var i = 0; i < 2; i++) {
        var dx = x - Qs[i].x, dy = y - Qs[i].y;
        var r3 = Math.pow(dx * dx + dy * dy, 1.5);
        ex += Qs[i].q * dx / r3;
        ey += Qs[i].q * dy / r3;
      }
      return { x: ex, y: ey };
    }
    // Quellen der Linien: gleiche Vorzeichen -> beide; verschiedene -> nur die betragsgrößere Ladung
    var sources = [];
    if (q1 * q2 > 0) sources = [0, 1];
    else sources = [Math.abs(q1) >= Math.abs(q2) ? 0 : 1];
    var body = '';
    sources.forEach(function (si) {
      var c = Qs[si];
      var dir = c.q > 0 ? 1 : -1;               // positive Ladung: entlang E, negative: gegen E
      var n = 4 * Math.abs(c.q);
      for (var k = 0; k < n; k++) {
        var ang = 2 * Math.PI * (k + 0.5) / n;
        var x = c.x + 0.12 * Math.cos(ang), y = c.y + 0.12 * Math.sin(ang);
        var pts = [[x, y]];
        var mid = null;
        for (var step = 0; step < 900; step++) {
          var e1 = E(x, y), m1 = Math.hypot(e1.x, e1.y);
          if (m1 < 1e-3) break;
          var hx = x + dir * 0.01 * e1.x / m1, hy = y + dir * 0.01 * e1.y / m1;   // Halbschritt (RK2)
          var e2 = E(hx, hy), m2 = Math.hypot(e2.x, e2.y);
          if (m2 < 1e-3) break;
          x += dir * 0.02 * e2.x / m2;
          y += dir * 0.02 * e2.y / m2;
          pts.push([x, y]);
          if (step === 30) mid = { x: x, y: y, ex: e2.x / m2, ey: e2.y / m2 };
          var other = Qs[1 - si];
          if (Math.hypot(x - other.x, y - other.y) < 0.12) break;
          if (Math.abs(x) > W || Math.abs(y) > H) break;
        }
        body += '<polyline class="fieldline" fill="none" points="' + pts.map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ') + '"/>';
        if (mid) {
          // Pfeilspitze zeigt in Richtung von E (nicht in Laufrichtung der Verfolgung)
          body += head(X(mid.x - 0.05 * mid.ex), Y(mid.y - 0.05 * mid.ey), X(mid.x), Y(mid.y), 7);
        }
      }
    });
    Qs.forEach(function (c, i) {
      body += circle(X(c.x), Y(c.y), 11, 'cavity') + text(X(c.x), Y(c.y) - 18, 'Q_' + (i + 1), 'middle');
    });
    (points || []).forEach(function (p) { body += point(X(p.x), Y(p.y), p.label); });
    return svg(2 * W * s + 40, 2 * H * s + 40, body);
  }

  // Plattenkondensator mit 2 oder 3 Dielektrika (Platten oben und unten, Feld senkrecht).
  // layout: 'reihe2' | 'parallel2' | 'oben_voll' | 'unten_voll' | 'links_voll' | 'rechts_voll'
  function regionsCap(layout) {
    var x0 = 70, wd = 240, top = 30, plate = 7, gap = 120;
    var y0 = top + plate, y1 = y0 + gap, xm = x0 + wd / 2, ym = y0 + gap / 2;
    // Bereiche als [x, y, Breite, Höhe]
    var R = {
      reihe2: [[x0, y0, wd, gap / 2], [x0, ym, wd, gap / 2]],
      parallel2: [[x0, y0, wd / 2, gap], [xm, y0, wd / 2, gap]],
      oben_voll: [[x0, y0, wd, gap / 2], [x0, ym, wd / 2, gap / 2], [xm, ym, wd / 2, gap / 2]],
      unten_voll: [[x0, y0, wd / 2, gap / 2], [xm, y0, wd / 2, gap / 2], [x0, ym, wd, gap / 2]],
      links_voll: [[x0, y0, wd / 2, gap], [xm, y0, wd / 2, gap / 2], [xm, ym, wd / 2, gap / 2]],
      rechts_voll: [[x0, y0, wd / 2, gap / 2], [x0, ym, wd / 2, gap / 2], [xm, y0, wd / 2, gap]]
    }[layout];
    var shades = [0.25, 0.6, 1];
    var body = '';
    R.forEach(function (r, i) {
      body += '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" class="diel" fill-opacity="' + shades[i] + '"/>';
      body += '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" class="thin"/>';
      body += text(r[0] + r[2] / 2, r[1] + r[3] / 2 + 5, 'ε_' + (i + 1), 'middle');
    });
    body += rect(x0, top, wd, plate, 'plate') + rect(x0, y1, wd, plate, 'plate');
    body += text(x0 - 10, top + 7, '+', 'end') + text(x0 - 10, y1 + 7, '−', 'end');
    body += text(x0 + wd / 2, top - 10, 'Feld von oben nach unten', 'middle', 'muted');
    return svg(x0 + wd + 40, y1 + plate + 16, body);
  }

  // Kleines Ersatzschaltbild aus einem Baum: Zahl n = Kondensator C_n, { s: [...] } = Reihe, { p: [...] } = parallel
  function circuitTree(tree) {
    function lay(t) {
      if (typeof t === 'number') {
        return {
          w: 46, h: 54, draw: function (x, y) {
            return line(x, y, x + 19, y) + line(x + 19, y - 11, x + 19, y + 11, 'thick') +
              line(x + 27, y - 11, x + 27, y + 11, 'thick') + line(x + 27, y, x + 46, y) + text(x + 23, y - 16, 'C_' + t, 'middle');
          }
        };
      }
      var kids = (t.s || t.p).map(lay);
      if (t.s) {
        return {
          w: kids.reduce(function (a, k) { return a + k.w; }, 0),
          h: Math.max.apply(null, kids.map(function (k) { return k.h; })),
          draw: function (x, y) {
            var out = '';
            kids.forEach(function (k) { out += k.draw(x, y); x += k.w; });
            return out;
          }
        };
      }
      var inner = Math.max.apply(null, kids.map(function (k) { return k.w; }));
      var h = kids.reduce(function (a, k) { return a + k.h; }, 0);
      return {
        w: inner + 24, h: h, draw: function (x, y) {
          var out = line(x, y, x + 12, y) + line(x + inner + 12, y, x + inner + 24, y);
          var yy = y - h / 2, mids = [];
          kids.forEach(function (k) {
            var my = yy + k.h / 2 + 6;          // +6: Platz für die Beschriftung über dem Kondensator
            var kx = x + 12 + (inner - k.w) / 2;
            out += line(x + 12, my, kx, my) + k.draw(kx, my) + line(kx + k.w, my, x + inner + 12, my);
            mids.push(my);
            yy += k.h;
          });
          out += line(x + 12, mids[0], x + 12, mids[mids.length - 1]) + line(x + inner + 12, mids[0], x + inner + 12, mids[mids.length - 1]);
          return out;
        }
      };
    }
    var L = lay(tree);
    var y = L.h / 2 + 2;
    var body = circle(6, y, 3.5, 'hollow') + line(9.5, y, 16, y) + L.draw(16, y) +
      line(16 + L.w, y, 22.5 + L.w, y) + circle(26 + L.w, y, 3.5, 'hollow');
    return svg(L.w + 34, L.h + 8, body);
  }

  return {
    capChange: capChange, chargesChange: chargesChange, pointChange: pointChange, lineChange: lineChange,
    layers: layers, interfaceFig: interfaceFig, faradayFig: faradayFig, influenzFig: influenzFig,
    dipoleFig: dipoleFig, gaussOutsideFig: gaussOutsideFig, gaussRadiusFig: gaussRadiusFig,
    hollowFig: hollowFig, sphereInsideFig: sphereInsideFig, equipotentialFig: equipotentialFig,
    circuitFig: circuitFig, electronFig: electronFig,
    ladungsbilanz: ladungsbilanz, gravitation: gravitation, pendel: pendel, teilgefuellt: teilgefuellt,
    kugelschale: kugelschale, energieZwei: energieZwei, wuerfel: wuerfel, punktKugel: punktKugel, plateCap: plateCap,
    coulomb: coulomb, feldPunkt: feldPunkt, superposition: superposition, platte: platte,
    energieKraft: energieKraft, gaussKugel: gaussKugel, gaussZylinder: gaussZylinder,
    potentialArbeit: potentialArbeit, linienSpannung: linienSpannung, schichtReihe: schichtReihe,
    schichtParallel: schichtParallel, kugelkondensator: kugelkondensator,
    zylinderkondensator: zylinderkondensator, dielektrikum: dielektrikum, anordnung: anordnung,
    lineRows: lineRows, lineSegmentPoint: lineSegmentPoint, fuellstandLiegend: fuellstandLiegend, drahtFig: drahtFig,
    gridFig: gridFig, rankPanels: rankPanels, arcsFig: arcsFig, fieldLines: fieldLines, regionsCap: regionsCap,
    circuitTree: circuitTree, aText: aText,
    qText: qText, val: val
  };
})();

if (typeof module !== 'undefined') module.exports = Fig;
