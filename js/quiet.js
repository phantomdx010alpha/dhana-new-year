// The quiet minute: seen from behind, under the lights. Holding draws them
// closer; the snow slows to a stop and only a heartbeat is left.
(function () {
  var k, since, full, holding, beat, pulse, fall, snow, lag, art = null;
  var back, head, hair, his;
  var INK = '#100d22';

  function ease(v) { return v * v * (3 - 2 * v); }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rect(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }

  // ---- a tiny pixel painter: smooth shapes, then shading and an ink line ----
  function grid(w, h) { return { w: w, h: h, p: new Array(w * h) }; }
  function set(g, x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.p[y * g.w + x] = c; }
  function get(g, x, y) { return x >= 0 && y >= 0 && x < g.w && y < g.h ? g.p[y * g.w + x] : undefined; }
  function curve(pts, closed) {                    // Catmull-Rom through the points
    var out = [], n = pts.length, last = closed ? n : n - 1;
    function at(i) { return closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]; }
    for (var i = 0; i < last; i++) {
      var a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      for (var s = 0; s < 16; s++) {
        var t = s / 16, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(function (j) {
          return 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
        }));
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }
  function shape(g, pts, col) {
    var p = curve(pts, true);
    for (var y = 0; y < g.h; y++) {
      var xs = [];
      for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
        var a = p[i], b = p[j], yy = y + 0.5;
        if ((a[1] > yy) !== (b[1] > yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort(function (m, n) { return m - n; });
      for (var q = 0; q + 1 < xs.length; q += 2) for (var x = Math.ceil(xs[q] - 0.5); x <= xs[q + 1] - 0.5; x++) set(g, x, y, col);
    }
  }
  function line(g, pts, col, onto) {               // onto: only paint over this colour
    var p = curve(pts, false);
    for (var i = 1; i < p.length; i++) {
      var n = Math.ceil(Math.max(Math.abs(p[i][0] - p[i - 1][0]), Math.abs(p[i][1] - p[i - 1][1]))) || 1;
      for (var s = 0; s <= n; s++) {
        var x = Math.round(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * s / n), y = Math.round(p[i - 1][1] + (p[i][1] - p[i - 1][1]) * s / n);
        if (!onto || get(g, x, y) === onto) set(g, x, y, col);
      }
    }
  }
  // Paint pixels of one colour that sit within d of the edge in direction (dx, dy).
  function edge(g, from, to, dx, dy, d, dither) {
    var hits = [];
    for (var y = 0; y < g.h; y++) for (var x = 0; x < g.w; x++) {
      if (get(g, x, y) !== from) continue;
      for (var i = 1; i <= d; i++) if (get(g, x + dx * i, y + dy * i) === undefined) {
        if (!dither || i <= d / 2 || (x + y) % 2) hits.push([x, y]);
        break;
      }
    }
    hits.forEach(function (h) { set(g, h[0], h[1], to); });
  }
  function bake(g) {
    var c = canvas(g.w + 2, g.h + 2), x = c.getContext('2d'), px = grid(g.w + 2, g.h + 2);
    for (var j = -1; j <= g.h; j++) for (var i = -1; i <= g.w; i++) {
      var col = get(g, i, j);
      if (col === undefined && (get(g, i - 1, j) || get(g, i + 1, j) || get(g, i, j - 1) || get(g, i, j + 1))) col = INK;
      if (col) { rect(x, col, i + 1, j + 1, 1, 1); set(px, i + 1, j + 1, col); }
    }
    c.big = double(double(px));
    return c;
  }

  // Scale2x: doubles a sprite without turning diagonals into stairs.
  function double(g) {
    var o = grid(g.w * 2, g.h * 2);
    for (var y = 0; y < g.h; y++) for (var x = 0; x < g.w; x++) {
      var p = get(g, x, y), a = get(g, x, y - 1), b = get(g, x + 1, y), c = get(g, x - 1, y), d = get(g, x, y + 1);
      set(o, x * 2, y * 2, c === a && c !== d && a !== b ? a : p);
      set(o, x * 2 + 1, y * 2, a === b && a !== c && b !== d ? b : p);
      set(o, x * 2, y * 2 + 1, d === c && d !== b && c !== a ? c : p);
      set(o, x * 2 + 1, y * 2 + 1, b === d && b !== a && d !== c ? d : p);
    }
    return o;
  }
  // Draw a sprite turned about its point (ox, oy), placed at (x, y). The angle
  // may differ from row to row, so a back can curve and hair can hang.
  function warp(ctx, img, ox, oy, x, y, angle) {
    var g = img.big, w = img.width, h = img.height, R = Math.ceil(Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy))) + 1;
    for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
      var a = angle(oy + dy), sx, sy, i;
      for (i = 0; i < 2; i++) {                    // find which source row lands here
        var c = Math.cos(a), n = Math.sin(a);
        sx = ox + dx * c + dy * n; sy = oy - dx * n + dy * c;
        a = angle(sy);
      }
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      var col = g.p[Math.floor(sy * 4) * g.w + Math.floor(sx * 4)];
      if (col) rect(ctx, col, x + dx, y + dy, 1, 1);
    }
  }
  // Re-bend a sprite only when its pose has visibly changed.
  function posed(ctx, img, ox, oy, x, y, pose, angle) {
    var key = pose.map(function (v) { return Math.round(v * 120); }).join();
    var R = Math.ceil(Math.hypot(Math.max(ox, img.width - ox), Math.max(oy, img.height - oy))) + 1;
    if (img.key !== key) {
      if (!img.cache) img.cache = canvas(R * 2 + 1, R * 2 + 1);
      var c = img.cache.getContext('2d');
      c.clearRect(0, 0, R * 2 + 1, R * 2 + 1);
      warp(c, img, ox, oy, R, R, angle);
      img.key = key;
    }
    ctx.drawImage(img.cache, x - R, y - R);
  }
  function smooth(a, b, v) { return ease(Math.max(0, Math.min(1, (v - a) / (b - a)))); }
  // A damped spring: eases toward the target and settles like something with weight.
  function spring(o, target, dt, stiff, damp) {
    o.v += ((target - o.x) * stiff - o.v * damp) * dt;
    o.x += o.v * dt;
  }

  // ---- him, from behind ----
  function hisBody(noArm) {       // noArm: his near arm is drawn as its own jointed piece
    var g = grid(64, 76), B = '#2b2a42', S = '#1f1e33', R = '#3f6f86', K = '#b97455';
    function low(pts) { return pts.map(function (p) { return [p[0], p[1] + 10]; }); }
    var near = noArm ? [[15, 32], [14, 20], [17, 13]] : [[15, 32], [13, 42], [9, 58], [3, 56], [2, 40], [5, 22], [12, 14]];
    shape(g, low([[26, 2], [38, 2], [40, 9], [52, 14], [59, 22], [62, 40], [61, 56], [55, 58], [51, 42], [49, 32], [47, 48], [48, 65], [16, 65], [17, 48]].concat(near, [[24, 9]])), B);
    edge(g, B, S, -1, 0, 5, true); edge(g, B, S, 0, 1, 8, true);
    edge(g, B, R, 0, -1, 1); edge(g, B, R, 1, 0, 1);
    [[[14, 30], [17, 20], [24, 12]], [[50, 30], [47, 20], [40, 12]], [[32, 16], [33, 34], [31, 52]], [[22, 46], [28, 50], [34, 48]], [[40, 56], [44, 52], [47, 53]]].forEach(function (q) { line(g, low(q), S); });
    // one solid neck, part of the body, running up under the hair
    shape(g, [[26, 0], [38, 0], [38, 9], [38.2, 15], [40, 18], [32, 19], [24, 18], [25.8, 15], [26, 9]], K);
    edge(g, K, '#98583f', -1, 0, 2, true);
    shape(g, [[26, 8], [38, 8], [36.5, 12], [32, 13.5], [27.5, 12]], '#98583f');                            // shadow under the hair
    line(g, [[22, 19], [27, 18], [32, 18], [37, 18], [42, 19]], '#4a4a68');                          // back collar
    return bake(g);
  }
  function hisHead() {
    var g = grid(36, 36), H = '#1c1830', L = '#3d3560', R = '#62a07a';
    shape(g, [[5, 19], [7, 22], [6, 24], [9, 26], [10, 22]], '#b97455');                              // ears
    shape(g, [[31, 19], [29, 22], [30, 24], [27, 26], [26, 22]], '#b97455');
    shape(g, [[6, 16], [4, 11], [9, 10], [9, 5], [14, 6], [17, 2], [21, 5], [27, 3], [27, 8], [33, 10], [30, 14], [32, 20], [28, 23], [24, 27], [18, 29], [12, 27], [8, 23], [4, 21]], H);
    edge(g, H, R, 1, 0, 1); edge(g, H, L, 0, -1, 2);
    [[[18, 9], [12, 14], [9, 21]], [[19, 9], [17, 17], [15, 26]], [[19, 9], [22, 18], [21, 26]], [[20, 9], [27, 14], [28, 20]], [[17, 8], [11, 9], [7, 13]], [[20, 8], [25, 8], [29, 11]]].forEach(function (q) { line(g, q, L, H); });
    return bake(g);
  }
  // ---- her, from behind ----
  function herBody() {
    var g = grid(50, 58), B = '#e98fb8', S = '#b9658f', R = '#fde5e2', K = '#c9805c';
    shape(g, [[3, 24], [8, 20], [10, 34], [9, 46], [13, 51], [10, 54], [4, 48], [2, 36]], K);
    shape(g, [[47, 24], [42, 20], [40, 34], [41, 46], [37, 51], [40, 54], [46, 48], [48, 36]], K);
    shape(g, [[19, 2], [31, 2], [34, 8], [44, 13], [48, 22], [47, 28], [41, 29], [39, 24], [37, 38], [40, 57], [10, 57], [13, 38], [11, 24], [9, 29], [3, 28], [2, 22], [6, 13], [16, 8]], B);
    edge(g, B, S, -1, 0, 4, true); edge(g, B, S, 0, 1, 7, true);
    edge(g, B, R, 1, 0, 1); edge(g, B, R, 0, -1, 1);
    line(g, [[14, 40], [20, 43], [26, 41]], S); line(g, [[30, 46], [34, 44], [37, 45]], S);
    line(g, [[11, 24], [13, 16]], S); line(g, [[39, 24], [37, 16]], S);
    line(g, [[3, 42], [9, 43]], '#f4c6cd'); line(g, [[3, 44], [9, 45]], '#e14669');
    return bake(g);
  }
  function herHead() {
    var g = grid(42, 66), H = '#1d1730', M = '#332749', L = '#5b4a6e', R = '#46b9be';
    shape(g, [[21, 2], [31, 5], [35, 14], [35, 24], [38, 32], [35, 40], [39, 49], [36, 56], [39, 62], [32, 60], [30, 65], [25, 59], [21, 64], [16, 59], [11, 64], [9, 58], [3, 61], [6, 53], [3, 46], [7, 39], [4, 31], [7, 24], [7, 14], [11, 5]], H);
    edge(g, H, R, 1, 0, 1); edge(g, H, L, 0, -1, 2);
    [[[20, 6], [12, 14], [11, 28], [14, 40], [10, 50], [11, 57]],
     [[20, 6], [17, 18], [19, 32], [16, 44], [19, 54], [17, 59]],
     [[22, 6], [26, 17], [24, 31], [28, 42], [25, 52], [27, 60]],
     [[23, 6], [31, 14], [30, 27], [34, 38], [31, 47], [34, 56]],
     [[19, 6], [9, 15], [9, 26], [6, 34]]].forEach(function (q, i) {
      line(g, q, M, H);
      line(g, q.map(function (v) { return [v[0] + 1, v[1]]; }), i % 2 ? L : M, H);
    });
    line(g, [[12, 11], [18, 8], [26, 9], [31, 13]], L, H);
    return bake(g);
  }

  // ---- the creature, from behind like them, facing the same way ----
  function creature() {
    var g = grid(54, 62), B = '#a9bcc6', S = '#8498a6', C = '#d5dfd8', D = '#93a9b5';
    shape(g, [[17, 30], [32, 30], [35, 41], [43, 51], [42, 61], [8, 61], [7, 51], [15, 41]], B);     // back
    edge(g, B, S, -1, 0, 5, true); edge(g, B, S, 0, 1, 6, true);
    line(g, [[24, 36], [23, 47], [25, 57]], D, B);                                                  // spine
    line(g, [[13, 50], [12, 56], [15, 61]], D, B); line(g, [[37, 50], [39, 56], [36, 61]], D, B);     // haunches
    shape(g, [[25, 53], [29, 55], [29, 59], [25, 61], [21, 59], [21, 55]], C);                                 // tail
    function ear(a, b) { shape(g, a, INK); shape(g, a.map(function (p) { return [p[0] * 0.86 + b[0] * 0.14, p[1] * 0.86 + b[1] * 0.14]; }), B); }
    ear([[15, 17], [9, 9], [11, 2], [18, 2], [23, 10], [22, 17]], [16, 10]);
    ear([[31, 14], [37, 6], [45, 5], [47, 10], [42, 17], [35, 20]], [39, 12]);
    var head = [[25, 10], [34, 12], [40, 19], [42, 28], [37, 36], [25, 39], [13, 36], [8, 28], [10, 19], [16, 12]];
    shape(g, head.map(function (p) { return [25 + (p[0] - 25) * 1.07, 25 + (p[1] - 25) * 1.07]; }), INK);
    shape(g, head, B);
    edge(g, B, S, -1, 0, 3, true);
    line(g, [[12, 21], [17, 14], [25, 12], [33, 14], [38, 21]], C, B);
    line(g, [[14, 36], [25, 40], [36, 36]], S, B);                                                   // neck fold
    return bake(g);
  }

  // ---- his near arm: shoulder, elbow, hand ----
  var UPPER = 19, FORE = 19, ARM_AT = 1.8, ARM_TIME = 2.5, DRAW_AT = 4.5, DRAW_TIME = 1.6;
  // His hand: fingers on the left, a black thread at the wrist on the right.
  var HAND = [
    '...iiiiii....',
    '.iikkkkkkii..',
    'ikkkkkkkkkki.',
    '.iiiiiikkkbi.',
    'ikkkkkkkkkbi.',
    'ikkkkkkkkkbi.',
    '.iiiiiikkkbi.',
    '.ikkkkkkkkbi.',
    '.issssssssi..',
    '..iiiiiiii...'
  ];
  var SKIN = { i: INK, k: '#c9805c', s: '#98583f', b: '#14101f' };

  var handArt = null;
  function hand(ctx, wrist, turn) {
    if (!handArt) {
      var g = grid(HAND[0].length, HAND.length);
      HAND.forEach(function (row, j) { for (var i = 0; i < row.length; i++) if (SKIN[row[i]]) set(g, i, j, SKIN[row[i]]); });
      handArt = { big: double(double(g)), width: g.w, height: g.h };
    }
    warp(ctx, handArt, 11.5, 5, Math.round(wrist[0]), Math.round(wrist[1]), function () { return turn; });
  }

  // Two rounded, tapering lengths of sleeve with an ink line round them.
  function sleeve(ctx, a, b, c) {       // a is his shoulder: the sleeve melts into his shirt there
    var parts = [[a, b, 5.5, 4.4], [b, c, 4.6, 4.3]], cells = {}, x, y, i;
    function near(px, py) {
      for (var n = 0; n < 2; n++) {
        var q = parts[n], dx = q[1][0] - q[0][0], dy = q[1][1] - q[0][1];
        var t = Math.max(0, Math.min(1, ((px - q[0][0]) * dx + (py - q[0][1]) * dy) / (dx * dx + dy * dy || 1)));
        if (Math.hypot(px - q[0][0] - dx * t, py - q[0][1] - dy * t) <= q[2] + (q[3] - q[2]) * t) return true;
      }
      return false;
    }
    // how much a pixel still belongs to his shirt: 1 at the shoulder, 0 down the arm
    function shirt(px, py) { return px > a[0] - 6 ? Math.max(0, Math.min(1, (16 - Math.hypot(px - a[0], py - a[1])) / 9)) : 0; }
    function joined(px, py) { return shirt(px, py) > 0.45; }
    var x0 = Math.floor(Math.min(a[0], b[0], c[0])) - 8, x1 = Math.ceil(Math.max(a[0], b[0], c[0])) + 8;
    var y0 = Math.floor(Math.min(a[1], b[1], c[1])) - 8, y1 = Math.ceil(Math.max(a[1], b[1], c[1])) + 8;
    for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) if (near(x, y)) cells[x + ',' + y] = [x, y];
    for (i in cells) {
      x = cells[i][0]; y = cells[i][1];
      var open = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
      for (var n = 0; n < 4; n++) if (!cells[open[n].join()] && !joined(open[n][0], open[n][1])) rect(ctx, INK, open[n][0], open[n][1], 1, 1);
    }
    for (i in cells) {
      x = cells[i][0]; y = cells[i][1];
      // a lit upper edge, so it stands out against her hair and his back
      var col = !cells[x + ',' + (y - 1)] ? '#4f7f98' : !cells[x + ',' + (y + 2)] ? '#222138' : '#38375a';
      if (shirt(x, y) > G.bayer(x, y)) col = '#2b2a42';
      rect(ctx, col, x, y, 1, 1);
    }
  }

  // His arm swings from the shoulder like a real one: two bones of fixed length,
  // turning at the joints. Angles are on screen: 90 degrees hangs straight down,
  // 180 points at her. t: 0 = hanging by his side, 1 = round her.
  // rest = the outer edge of her far shoulder.
  function armPose(t, himX, lift, rest) {
    var shoulder = [himX - 13, 218 + lift], DEG = Math.PI / 180;
    // the joint angles that put his hand on her shoulder, elbow hanging low
    var dx = rest[0] + 6.5 - shoulder[0], dy = rest[1] + 2 - shoulder[1];
    var line = Math.atan2(dy, dx), bend = Math.acos(Math.min(1, Math.hypot(dx, dy) / (UPPER + FORE)));
    function glide(v) { v = Math.max(0, Math.min(1, v)); return v * v * v * (v * (v * 6 - 15) + 10); }
    var u = glide(t / 0.92), f = glide((t - 0.08) / 0.92);       // the forearm follows the upper arm
    var upper = 80 * DEG + (line - bend - 80 * DEG) * u;
    var fore = 84 * DEG + (line + bend - 84 * DEG) * f;
    fore += Math.sin(Math.PI * glide((t - 0.45) / 0.55)) * 11 * DEG;   // lifts over her shoulder, then lays down
    var elbow = [shoulder[0] + Math.cos(upper) * UPPER, shoulder[1] + Math.sin(upper) * UPPER];
    var wrist = [elbow[0] + Math.cos(fore) * FORE, elbow[1] + Math.sin(fore) * FORE];
    return { shoulder: shoulder, elbow: elbow, wrist: wrist, turn: fore - Math.PI };
  }

  // ---- the world behind them ----
  function backdrop() {
    var c = canvas(G.W, G.H), x = c.getContext('2d'), i, y, px;
    var bands = ['#0d0e22', '#141634', '#1d1f48', '#27305e', '#35507a', '#4a6f8c'];
    for (y = 0; y < 232; y++) for (px = 0; px < G.W; px++) {
      var f = Math.min(4.999, y / 44), n = Math.floor(f);
      rect(x, G.bayer(px, y) < f - n ? bands[n + 1] : bands[n], px, y, 1, 1);
    }
    function range(pts, lit, dim, cap, capDim) {
      for (var p = 0; p < G.W; p++) {
        var s = 1; while (pts[s][0] < p) s++;
        var a = pts[s - 1], b = pts[s], top = Math.round(a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]) + ((p * 7) % 5 === 0 ? 1 : 0));
        var down = b[1] > a[1];                      // the face turned from the moon
        rect(x, down ? dim : lit, p, top, 1, 236 - top);
        var snowline = Math.max(0, 196 - top) * 0.55 + ((p * 13) % 7) - 3;
        if (snowline > 1) rect(x, down ? capDim : cap, p, top, 1, Math.round(snowline));
      }
    }
    range([[0, 190], [28, 158], [46, 178], [62, 168], [96, 205], [128, 150], [150, 172], [162, 164], [180, 186]], '#4a6f8c', '#34567a', '#e2ebf0', '#9fb6cb');
    range([[0, 208], [22, 196], [54, 218], [88, 200], [118, 222], [156, 198], [180, 210]], '#2c4569', '#233658', '#8ea8c0', '#6d86a4');
    function pine(cx, base, h, col, tip) {
      for (var j = 0; j < h; j++) {
        var w = Math.floor(j * 0.22 + (j % 6) * 0.55);
        rect(x, col, cx - w, base - h + j, w * 2 + 1, 1);
        if (tip && j % 6 === 5) { rect(x, tip, cx - w, base - h + j, 2, 1); rect(x, tip, cx + w - 1, base - h + j, 2, 1); }
      }
    }
    for (i = 0; i < 24; i++) pine(i * 8 + 2, 238, 14 + (i * 11) % 13, '#1c2a4a');
    pine(4, 262, 74, '#121a33', '#4a6f8c'); pine(20, 250, 44, '#121a33'); pine(176, 266, 86, '#121a33', '#4a6f8c'); pine(160, 248, 36, '#121a33');
    var ground = ['#c3d3e2', '#aebfd4', '#96a9c3', '#7d90ae', '#65779a'];
    for (y = 236; y < G.H; y++) for (px = 0; px < G.W; px++) {
      var v = Math.max(0, Math.min(3.999, (y - 238 - Math.sin(px / 29) * 4) / 20)), m = Math.floor(v);
      rect(x, G.bayer(px, y) < v - m ? ground[m + 1] : ground[m], px, y, 1, 1);
    }
    for (i = 0; i < 90; i++) rect(x, '#e8f0f5', (i * 67) % G.W, 238 + (i * 31) % 60, 1 + i % 2, 1);
    // the log they share
    var g = grid(156, 24), W1 = '#6b4356', W2 = '#8a5a5c', D = '#4a2e48';
    shape(g, [[4, 5], [70, 3], [144, 5], [150, 12], [144, 20], [70, 22], [5, 20], [2, 12]], W1);
    edge(g, W1, D, 0, 1, 7, true); edge(g, W1, W2, 0, -1, 3);
    for (i = 0; i < 26; i++) { var bx = 6 + (i * 23) % 130, by = 8 + (i * 7) % 11; line(g, [[bx, by], [bx + 5 + i % 7, by + (i % 3 - 1)]], D, W1); }
    shape(g, [[147, 3], [154, 12], [147, 22], [140, 12]], '#c58a62');
    line(g, [[147, 7], [151, 12], [147, 17], [143, 12], [147, 7]], '#8a5a5c'); set(g, 147, 12, '#4a2e48');
    for (i = 4; i < 140; i++) { var deep = 2 + Math.round(Math.sin(i / 7) + Math.sin(i / 3) * 0.6); for (y = 0; y < deep; y++) if (i < 34 || i > 118) set(g, i, 3 + y, y ? '#c3d3e2' : '#f2f7fa'); }
    x.drawImage(bake(g), 11, 254);
    return c;
  }

  function aurora(ctx, amount) {
    var t = G.time;
    [[86, 58, '#66578c', '#8a6fa8', 2.4, 0.5], [104, 70, '#2f8f96', '#46b9be', 0, 0.75]].forEach(function (a) {
      for (var x = 0; x < G.W; x++) {
        var hem = Math.round(a[0] + Math.sin(x / 31 + t * 0.25 + a[4]) * 17 + Math.sin(x / 11 - t * 0.45) * 4);
        var ray = 0.55 + 0.45 * Math.abs(Math.sin(x / 4.3 + Math.sin(x / 13 + t * 0.5) * 2 + a[4]));
        var tall = a[1] * ray;
        for (var j = 0; j < tall; j++) {
          if (G.bayer(x, hem - j) >= (1 - j / tall) * a[5] * amount) continue;
          rect(ctx, j < 2 ? '#e4f2b0' : j < 7 ? '#b5db87' : j < tall * 0.5 ? a[3] : a[2], x, hem - j, 1, 1);
        }
      }
    });
  }

  var sky = null, skyAt = -1, shade = null, shadeAt = -1;
  function scene(ctx) {
    var t = G.time, near = ease(k), i;
    if (!art) art = { bg: backdrop(), himB: hisBody(), himArmless: hisBody(true), himH: hisHead(), herB: herBody(), herH: herHead(), pet: creature() };
    ctx.drawImage(art.bg, 0, 0);
    for (i = 0; i < 70; i++) {
      var on = Math.sin(t * (1.6 - k) + i * 3) > 0.6 - k;
      var sx = (i * 71 + 9) % G.W, sy = (i * 37 + i * i) % 120;
      rect(ctx, on ? '#fff6d8' : '#6d6a92', sx, sy, 1, 1);
      if (on && i % 9 === 0) { rect(ctx, '#8d849e', sx - 1, sy, 3, 1); rect(ctx, '#8d849e', sx, sy - 1, 1, 3); rect(ctx, '#fff6d8', sx, sy, 1, 1); }
    }
    var tick = Math.floor(t * 15);
    if (!sky) sky = canvas(G.W, G.H);
    if (tick !== skyAt) { var sx2 = sky.getContext('2d'); sx2.clearRect(0, 0, G.W, G.H); aurora(sx2, 0.75 + 0.25 * near); skyAt = tick; }
    ctx.drawImage(sky, 0, 0);
    if (full && since < 1.5) for (i = 0; i < 22; i++)
      rect(ctx, i < 4 ? '#fff6d8' : '#8d849e', 14 + since * 100 - i * 3, 24 + since * 32 - i, 3 - (i > 12 ? 2 : 0), 1);
    var close = smooth(0, 0.55, k);
    var reach = full ? Math.max(0, Math.min(1, (since - ARM_AT) / ARM_TIME)) : 0;
    var drawn = full ? smooth(DRAW_AT, DRAW_AT + DRAW_TIME, since) : 0;
    var himX = Math.round(132 - 14 * near), herX = Math.round(68 + 10 * close + 5 * drawn);   // body centres
    var b1 = Math.sin(t * 1.7) > 0.4 ? 1 : 0, b2 = Math.sin(t * 1.7 + (1 - k) * 2.2) > 0.4 ? 1 : 0;
    var settle = Math.max(0, Math.min(1, his.x));    // his shoulder gives a little
    G.glow(ctx, (himX + herX) / 2, 256, 6, Math.round(26 + 34 * near + pulse * 8), '#e89a62', 0.08 + 0.2 * near);
    ctx.drawImage(reach > 0 ? art.himArmless : art.himB, himX - 33, 188 + b2 + Math.round(settle));
    var tip = -0.13 * his.x;
    posed(ctx, art.himH, 19, 31, himX, 201 + b2 + Math.round(settle), [tip], function () { return tip; });
    // her: the back curves from the hips, the head follows, the hair hangs behind it
    var bend = 0.23 * back.x, roll = bend + 0.34 * head.x + 0.04 * drawn, hang = 0.16 * hair.x + 0.09 * (drawn - lag.x);
    function spine(row) { return bend * smooth(0, 44, 58 - row); }
    // the outer edge of her far shoulder, carried round with the curve of her back
    var turn = spine(25), rest = [Math.round(herX - 22 * Math.cos(turn) + 33 * Math.sin(turn)), Math.round(266 - 22 * Math.sin(turn) - 33 * Math.cos(turn))];
    var arm = reach > 0 ? armPose(reach, himX, b2 + Math.round(settle), rest) : null;
    posed(ctx, art.herB, 26, 58, herX, 266, [bend], spine);
    var nx = herX - Math.round(2 * drawn) + Math.round(Math.sin(bend * 0.8) * 56), ny = 266 - Math.round(Math.cos(bend * 0.8) * 56) + b1;
    posed(ctx, art.herH, 22, 31, nx, ny, [roll, hang], function (row) { return roll + (hang - roll) * smooth(24, 58, row); });
    if (arm) {                               // his arm, across her back and over her hair
      ctx.globalAlpha = Math.min(1, reach / 0.14);          // eases in, no sudden pop
      sleeve(ctx, arm.shoulder, arm.elbow, arm.wrist);
      hand(ctx, arm.wrist, arm.turn);
      ctx.globalAlpha = 1;
    }
    // the creature, close by her as always
    ctx.drawImage(art.pet, Math.round(3 * near), 218 + (Math.sin(t * 2.1) > 0.5 ? 1 : 0));
    G.lamp(ctx, 158, 283);                   // set down in the snow
    for (i = 0; i < snow.length; i++) {
      var f = snow[i], x = ((f.x + Math.sin(fall * 0.8 + f.p) * 6) % G.W + G.W) % G.W, y = (f.y + fall * f.s) % G.H;
      var big = i % 9 === 0;
      rect(ctx, i % 3 ? '#c3d3e2' : '#fff6d8', x, y, big ? 2 : 1, big ? 2 : 1);
      if (big && k > 0.9) { rect(ctx, '#8ea8c0', x - 1, y, 4, 1); rect(ctx, '#8ea8c0', x, y - 1, 1, 4); rect(ctx, '#fff6d8', x, y, 2, 2); }
    }
    var dim = near * 0.55 + pulse * 0.15;            // the edges of the world fall away
    var level = Math.round(dim * 25);
    if (!shade) shade = canvas(G.W, G.H);
    if (level !== shadeAt) {
      var sc = shade.getContext('2d'); sc.clearRect(0, 0, G.W, G.H); shadeAt = level;
      for (var yy = 0; yy < G.H; yy++) for (var xx = 0; xx < G.W; xx++) {
        var d = Math.hypot((xx - 92) / 92, (yy - 215) / 190) - 0.8;
        if (d > 0 && G.bayer(xx, yy) < d * level / 25) rect(sc, INK, xx, yy, 1, 1);
      }
    }
    ctx.drawImage(shade, 0, 0);
    // a warm spot under the thumb: keep it held
    if (!full) {
      if (holding) G.glow(ctx, 90, 301, 3, 14 + Math.round(pulse * 4), '#ffb05c', 0.5);
      else G.cue(ctx, 90, 301, 9, '#ffb05c');
    }
  }

  G.scenes.push({
    id: 'quiet',
    done: false,
    enter: function () {
      k = 0; since = 0; full = false; holding = false; beat = 0.6; pulse = 0; fall = 0;
      snow = [];
      for (var i = 0; i < 80; i++) snow.push({ x: (i * 53) % G.W, y: (i * 97) % G.H, s: 12 + i % 4 * 6, p: i });
      G.hush = true;
      lag = { x: 0, v: 0 }; back = { x: 0, v: 0 }; head = { x: 0, v: 0 }; hair = { x: 0, v: 0 }; his = { x: 0, v: 0 };
    },
    update: function (dt, input) {
      holding = !!input.hold;
      if (!full) {
        k = Math.max(0, Math.min(1, k + (holding ? dt / 9 : -dt / 30)));
        if (k >= 1) { full = true; G.sfx('chime'); }
      } else since += dt;
      if (full && since > DRAW_AT) G.hush = false;      // the music comes back, softly
      fall += dt * Math.max(0, 1 - k * 1.05);      // the snow stops in mid-air
      var step = Math.min(dt, 0.05);
      spring(back, smooth(0.3, 0.85, k), step, 14, 6.5);   // first her back tips over
      spring(head, smooth(0.55, 1, k), step, 16, 5.5);     // then her head gives in
      spring(hair, head.x, step, 9, 2.6);                  // the hair swings after it
      spring(lag, full ? smooth(DRAW_AT, DRAW_AT + DRAW_TIME, since) : 0, step, 9, 3);   // and trails as he draws her in
      spring(his, smooth(0.6, 1.4, head.x + (full ? Math.min(1, since) * 0.45 : 0)), step, 8, 5);
      pulse = Math.max(0, pulse - dt * 3);
      beat -= dt;
      if (beat <= 0 && k > 0.08) { beat = 1.15 - 0.45 * k; pulse = 1; G.sfx('beat'); }
      if (full && since > 11) { this.done = true; G.hush = false; }
    },
    air: function () { return { wind: 0.25 * (1 - k) }; },
    draw: function (ctx) { scene(ctx); },
    auto: function () { return { hold: !full, tap: null, swipeUp: false }; }
  });
})();
