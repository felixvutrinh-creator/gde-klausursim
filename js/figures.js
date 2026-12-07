// figures.js: Abbildungen zu den Aufgaben als SVG, bei jeder Aufgabe neu aus den Zufallswerten gezeichnet.
// Nur Optik: die Physik steckt in physics.js, die Werte kommen aus tasks.js.
// Farben kommen aus style.css (Klassen .fig ...), damit der Dunkelmodus funktioniert.
// Alle Eingaben in SI (m, As, V); Beschriftungen zeigen die Werte in der Einheit, die übergeben wird.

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
        out += esc(s.slice(i, j));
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

  return {
    coulomb: coulomb, feldPunkt: feldPunkt, superposition: superposition, platte: platte,
    energieKraft: energieKraft, gaussKugel: gaussKugel, gaussZylinder: gaussZylinder,
    potentialArbeit: potentialArbeit, linienSpannung: linienSpannung, schichtReihe: schichtReihe,
    schichtParallel: schichtParallel, kugelkondensator: kugelkondensator,
    zylinderkondensator: zylinderkondensator, dielektrikum: dielektrikum, anordnung: anordnung,
    qText: qText, val: val
  };
})();

if (typeof module !== 'undefined') module.exports = Fig;
