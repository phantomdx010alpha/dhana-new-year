// s4: the long way. Forest, waterfall, mist, mountain pass, snow.
// Three scrolling layers; hold to walk, and the places arrive by themselves.
(function () {
  var END = 820, SPEED = 26, GROUND = 262, PAIR_X = 104, HER = -10;
  var FAR = 0.2, MID = 0.5, TOP = 248, FALL_X = 218;
  var art = null, dist, walking, since, pet;

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  // 0 far from a place, 1 in the middle of it.
  function near(at, reach) { return clamp(1.5 * (1 - Math.abs(dist - at) / reach)); }
  function wrap(v, n) { return ((v % n) + n) % n; }

  function sky(bands, step, halo) {
    var c = canvas(G.W, G.H), x = c.getContext('2d');
    for (var y = 0; y < G.H; y++) {
      var f = Math.min(bands.length - 1.001, y / step), n = Math.floor(f);
      for (var px = 0; px < G.W; px++) {
        x.fillStyle = G.bayer(px, y) < f - n ? bands[n + 1] : bands[n];
        x.fillRect(px, y, 1, 1);
      }
    }
    G.glow(x, 40, 62, 13, 30, halo, 0.7);
    G.disc(x, 40, 62, 12, '#f3e6b8'); G.disc(x, 38, 60, 9, '#fff6d8');
    G.disc(x, 44, 59, 2, '#e8e6d6'); G.disc(x, 36, 67, 2, '#e8e6d6');
    return c;
  }

  function pine(x, cx, base, h, dark, lit, snow) {
    for (var y = 0; y < h; y++) {
      var w = Math.floor((y % 9) * 0.7 + y * 0.22) + 1;
      x.fillStyle = dark; x.fillRect(cx - w, base - h + y, w * 2 + 1, 1);
      x.fillStyle = lit; x.fillRect(cx - w, base - h + y, y % 9 > 6 ? 3 : 1, 1);
      if (snow && y % 9 < 2) {
        x.fillStyle = '#a8b9c4';
        x.fillRect(cx - w, base - h + y, 3, 1); x.fillRect(cx + w - 2, base - h + y, 3, 1);
      }
    }
  }

  // Jagged peak: moonlit left face, shaded right face, snow on top.
  function mountain(x, cx, top, slope, snow, base) {
    var ridge = 0;
    for (var y = top; y < base; y++) {
      var half = Math.round((y - top) * slope) + 1;
      if (y % 3 === 0) ridge = Math.round((rnd() - 0.5) * 7);
      var mid = cx + Math.round(ridge * Math.min(1, (y - top) / 20));
      x.fillStyle = '#544079'; x.fillRect(cx - half, y, mid - cx + half, 1);
      x.fillStyle = '#343169'; x.fillRect(mid, y, cx + half - mid, 1);
      var d = y - top;
      for (var px = cx - half; px < cx + half; px++) {
        var tongue = snow + ((px * 7) % 11) - (px % 5 === 0 ? -6 : 0);
        if (d < tongue) { x.fillStyle = px < mid ? '#d0dee8' : '#899baa'; x.fillRect(px, y, 1, 1); }
      }
    }
  }

  function farLayer() {
    var w = G.W + END * FAR + 4, c = canvas(w, G.H), x = c.getContext('2d'), i;
    mountain(x, 150, 156, 1.1, 9, 240);
    mountain(x, 208, 106, 0.72, 30, 240);
    mountain(x, 250, 156, 1.2, 12, 240);
    mountain(x, 316, 122, 0.95, 24, 240);
    for (i = 0; i < 17; i++) pine(x, i * 10, 238, 24 + Math.floor(rnd() * 26), '#2b2a5a', '#46447c');
    for (i = 17; i < 36; i++) pine(x, i * 10, 240, 10 + Math.floor(rnd() * 14), '#2b2a5a', '#46447c', i > 24);
    x.fillStyle = '#2b2a5a'; x.fillRect(0, 238, w, G.H - 238);
    return c;
  }

  function cliff(x) {
    var y, i, left = 168, right = 290;
    for (y = 142; y < 252; y++) {
      var step = Math.floor((y - 142) / 18);
      var a = left + 20 - step * 4 + Math.round(Math.sin(y * 0.7) * 2);
      var b = right - 22 + step * 4 + Math.round(Math.sin(y * 0.9) * 2);
      x.fillStyle = '#2b2e55'; x.fillRect(a, y, b - a, 1);
      x.fillStyle = '#45406a'; x.fillRect(a, y, 5, 1);
      x.fillStyle = '#1d2244'; x.fillRect(b - 9, y, 9, 1);
    }
    for (i = 0; i < 46; i++) {                       // rock ledges, moss on some
      var rx = 182 + Math.floor(rnd() * 82), ry = 148 + Math.floor(rnd() * 94), rw = 5 + Math.floor(rnd() * 10);
      x.fillStyle = '#45406a'; x.fillRect(rx, ry, rw, 2);
      x.fillStyle = '#1a1430'; x.fillRect(rx, ry + 2, rw, 2);
      x.fillStyle = i % 3 ? '#6a5d8c' : '#3d7363'; x.fillRect(rx + 1, ry, rw - 2, 1);
    }
    x.fillStyle = '#3d7363'; x.fillRect(188, 140, right - left - 80, 3);
    for (i = 0; i < 8; i++) {
      var px = 186 + i * 12;
      if (Math.abs(px - FALL_X) > 16) pine(x, px, 142, 16 + (i * 7) % 14, '#191f3f', '#3d7363');
    }
    for (y = 139; y < 248; y++) {                    // the cleft, ragged sides
      var l = 11 + Math.round(Math.sin(y * 0.23) * 2 + Math.sin(y * 0.71)), r = 11 + Math.round(Math.sin(y * 0.31 + 2) * 2 + Math.sin(y * 0.9));
      x.fillStyle = '#1d2244'; x.fillRect(FALL_X - l, y, l + r, 1);
      x.fillStyle = '#6a5d8c'; if ((y >> 3) % 3) x.fillRect(FALL_X - l - 1, y, 2, 1);
    }
  }

  function cabin(x, cx, base) {
    var y, i;
    x.fillStyle = '#1a1430'; x.fillRect(cx - 17, base - 18, 34, 19);
    for (y = base - 16; y < base; y += 4) { x.fillStyle = '#6b4a60'; x.fillRect(cx - 16, y, 32, 2); }
    x.fillStyle = '#1a1430'; x.fillRect(cx + 7, base - 34, 7, 12);
    x.fillStyle = '#5b4a6e'; x.fillRect(cx + 8, base - 33, 5, 11);
    for (i = 0; i < 14; i++) {
      x.fillStyle = i > 11 ? '#a8b9c4' : '#e8e6d6';
      x.fillRect(cx - 8 - i, base - 30 + i, 16 + i * 2, 1);
    }
    [cx - 11, cx + 4].forEach(function (wx) {
      x.fillStyle = '#1a1430'; x.fillRect(wx - 1, base - 12, 10, 9);
      x.fillStyle = '#ffb05c'; x.fillRect(wx, base - 11, 8, 7);
      x.fillStyle = '#ffd35c'; x.fillRect(wx + 1, base - 10, 6, 4);
      x.fillStyle = '#1a1430'; x.fillRect(wx + 4, base - 11, 1, 7);
    });
  }

  function midLayer() {
    var w = G.W + END * MID + 4, c = canvas(w, G.H), x = c.getContext('2d'), i, px, y;
    for (i = 0; i < 9; i++) pine(x, i * 21 + Math.floor(rnd() * 6), 254, 40 + Math.floor(rnd() * 42), '#191f3f', '#2f4a63');
    cliff(x);
    for (i = 0; i < 7; i++) pine(x, 296 + i * 15, 254, 34 + Math.floor(rnd() * 44), '#374b54', '#60757c');
    for (i = 0; i < 3; i++) {                        // crags in the pass
      var cx = [392, 424, 448][i], top = [204, 188, 214][i];
      var jl = 0, jr = 0;
      for (y = top; y < 254; y++) {
        if (y % 5 === 0) { jl = Math.floor(rnd() * 6); jr = Math.floor(rnd() * 6); }
        var l = Math.round((y - top) * 0.42) + 2 + jl, r = Math.round((y - top) * 0.36) + 2 + jr;
        var mid = Math.round(Math.sin(y / 9 + i) * 3);
        x.fillStyle = '#45406a'; x.fillRect(cx - l, y, l + mid, 1);
        x.fillStyle = '#2b2e55'; x.fillRect(cx + mid, y, r - mid, 1);
        x.fillStyle = '#6a5d8c'; x.fillRect(cx - l, y, 2, 1);
        if (y - top < 7 + (jl & 3)) { x.fillStyle = '#d0dee8'; x.fillRect(cx - l, y, l + mid, 1); x.fillStyle = '#899baa'; x.fillRect(cx + mid, y, r - mid, 1); }
        else if (y % 17 === 3) { x.fillStyle = '#a8b9c4'; x.fillRect(cx - l + 3, y, 7, 1); }
      }
    }
    // the snow rises to a ridge, where the cabin waits
    for (px = 440; px < w; px++) {
      var rise = clamp((px - 468) / 66), h = Math.round(222 + (1 - rise) * 30 + Math.sin(px / 17) * 2);
      x.fillStyle = '#5b6f8c'; x.fillRect(px, h, 1, G.H - h);
      x.fillStyle = '#d0dee8'; x.fillRect(px, h, 1, 2);
      x.fillStyle = '#a8b9c4';
      for (y = h + 2; y < h + 20; y++) if (G.bayer(px, y) > (y - h - 2) / 18) x.fillRect(px, y, 1, 1);
    }
    [[470, 252, 50], [486, 250, 34], [515, 232, 40], [580, 228, 52], [595, 234, 36]].forEach(function (p) {
      pine(x, p[0], p[1], p[2], '#191f3f', '#2e4276', true);
    });
    cabin(x, 548, 224);
    return c;
  }

  // What lies underfoot, by world x: top, lip, then three deeper bands.
  var SOILS = [
    { from: 0, c: ['#62a07a', '#3d7363', '#4d3c5c', '#2c2a4c', '#14172f'], pebble: '#7a6288' },
    { from: 440, c: ['#718c84', '#55706c', '#3a4650', '#2c3541', '#1a202c'], pebble: '#697780' },
    { from: 590, c: ['#8d849e', '#6a5d8c', '#45406a', '#2b2e55', '#1a1430'], pebble: '#a8b9c4' },
    { from: 730, c: ['#fff6d8', '#e8e6d6', '#d0dee8', '#a8b9c4', '#5b6f8c'], pebble: '#a8b9c4' }
  ];
  var BRIDGE = [300, 436];

  function groundLayer() {
    var w = G.W + END + 4, c = canvas(w, G.H - TOP), x = c.getContext('2d'), px, y, i;
    var edges = [0, 3, 8, 20, 36];                   // depth below the surface
    for (px = 0; px < w; px++) for (y = 0; y < G.H - 256; y++) {
      var n = 0, wide = (G.bayer(px, y) - 0.5) * 10 + Math.sin(y * 0.35) * 5 + Math.sin(px * 0.3 + y) * 2;
      for (i = 1; i < SOILS.length; i++) if (px + wide >= SOILS[i].from) n = i;
      var band = 0, soft = y > 4 ? (G.bayer(px, y) - 0.5) * 8 : 0;
      for (i = 1; i < edges.length; i++) if (y + soft >= edges[i]) band = i;
      x.fillStyle = SOILS[n].c[band]; x.fillRect(px, y + 256 - TOP, 1, 1);
    }
    for (i = 0; i < 260; i++) {                      // pebbles and tufts
      var sx = Math.floor(rnd() * w), sy = Math.floor(rnd() * 30), m = 0;
      for (var k = 1; k < SOILS.length; k++) if (sx >= SOILS[k].from) m = k;
      if (sy < 6 && m < 2) { x.fillStyle = SOILS[m].c[0]; x.fillRect(sx, 5 + (sy & 1), 1, 3); x.fillRect(sx + 2, 6, 1, 2); }
      else { x.fillStyle = SOILS[m].pebble; x.fillRect(sx, 268 - TOP + sy, 2 + (i & 1), 1); }
    }
    // a plank bridge below the falls
    var x0 = BRIDGE[0], len = BRIDGE[1] - BRIDGE[0];
    for (y = 8; y < G.H - 256; y++) {                // a ravine with rough banks
      var lip = Math.round((y - 8) * 0.45 + Math.sin(y * 0.8) * 2);
      x.fillStyle = y < 22 ? '#1d2244' : y < 40 ? '#2e4276' : '#222552';
      x.fillRect(x0 + lip, y + 256 - TOP, len - lip * 2, 1);
      x.fillStyle = '#6a5d8c'; x.fillRect(x0 + lip - 2, y + 256 - TOP, 2, 1);
      x.fillStyle = '#1a1430'; x.fillRect(x0 + len - lip, y + 256 - TOP, 2, 1);
    }
    for (px = x0; px < x0 + len; px += 8) {
      x.fillStyle = '#1a1430'; x.fillRect(px, 8, 8, 9);
      x.fillStyle = '#8f4f45'; x.fillRect(px + 1, 9, 6, 7);
      x.fillStyle = '#b97455'; x.fillRect(px + 1, 9, 6, 2);
    }
    for (px = x0 + 4; px < x0 + len; px += 42) {
      x.fillStyle = '#1a1430'; x.fillRect(px, 17, 5, 30);
      x.fillStyle = '#6b4a60'; x.fillRect(px + 1, 17, 2, 29);
    }
    return c;
  }

  // Rope rail behind the walkers on the bridge.
  function rail(ctx) {
    var x0 = BRIDGE[0] - dist, x1 = BRIDGE[1] - dist, px;
    for (px = Math.max(-4, x0); px < Math.min(G.W, x1); px++) {
      var u = wrap(px - x0, 34) / 34;
      ctx.fillStyle = '#b97455'; ctx.fillRect(Math.round(px), 240 + Math.round(Math.sin(u * Math.PI) * 4), 1, 1);
    }
    for (px = x0; px <= x1; px += 34) {
      ctx.fillStyle = '#1a1430'; ctx.fillRect(Math.round(px) - 1, 237, 4, 20);
      ctx.fillStyle = '#6b4a60'; ctx.fillRect(Math.round(px), 238, 2, 18);
    }
  }

  function fogBand() {
    var c = canvas(G.W, 90), x = c.getContext('2d'), puffs = [], i, px, py;
    for (i = 0; i < 9; i++) puffs.push({ x: i * 20 + rnd() * 12, y: 18 + rnd() * 56, w: 22 + rnd() * 26, h: 5 + rnd() * 8 });
    x.fillStyle = '#788c90';
    for (py = 0; py < 90; py++) for (px = 0; px < G.W; px++) {
      var k = 0;
      for (i = 0; i < puffs.length; i++) {
        var p = puffs[i], dx = Math.abs(px - p.x);
        dx = Math.min(dx, G.W - dx) / p.w;
        k = Math.max(k, 1 - dx * dx - (py - p.y) * (py - p.y) / (p.h * p.h));
      }
      if (G.bayer(px, py) < k * 0.6) x.fillRect(px, py, 1, 1);
    }
    return c;
  }

  function build() {
    seed = 11;
    art = {
      warm: sky(['#0f1026', '#171a3a', '#222552', '#343169', '#544079', '#84507f', '#b4687c'], 38, '#4a4a86'),
      cold: sky(['#0f1026', '#171a3a', '#222552', '#2e4276', '#34627f'], 60, '#2e4276'),
      grey: sky(['#1b2430', '#232f3c', '#2e3d49', '#3b4d58', '#4b6069', '#60757c'], 46, '#4b6069'),
      far: farLayer(), mid: midLayer(), ground: groundLayer(), fog: fogBand()
    };
  }

  function fog(ctx, y, drift, amount) {
    if (amount <= 0) return;
    var x = -Math.floor(wrap(drift, G.W));
    ctx.globalAlpha = amount;
    ctx.drawImage(art.fog, x, y); ctx.drawImage(art.fog, x + G.W, y);
    ctx.globalAlpha = 1;
  }

  function waterfall(ctx) {
    var t = G.time, x = Math.round(FALL_X - dist * MID), i, y;
    if (x < -70 || x > G.W + 70) return;
    for (y = 0; y < 100; y++) {                      // the curtain spreads as it drops
      var half = 5 + Math.floor(y / 24) + (Math.sin(y * 0.4 - t * 5) > 0.5 ? 1 : 0);
      ctx.fillStyle = '#34627f'; ctx.fillRect(x - half, 140 + y, half * 2 + 1, 1);
      for (i = -half; i <= half; i++) {              // falling streaks
        var col = i + 12, v = wrap(y - t * (62 + (col * 23) % 34) + col * 37, 29);
        if (v > 12) continue;
        ctx.fillStyle = v < 3 ? '#fff6d8' : (col % 3 ? '#a8b9c4' : '#46b9be');
        ctx.fillRect(x + i, 140 + y, 1, 1);
      }
    }
    ctx.fillStyle = '#d0dee8'; ctx.fillRect(x - 5, 140, 11, 1);
    for (y = 236; y < 256; y++) {                    // pool
      var wide = Math.round(52 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 249) / 15, 2))));
      ctx.fillStyle = y < 240 ? '#46b9be' : y < 248 ? '#34627f' : '#2e4276';
      ctx.fillRect(x - wide, y, wide * 2, 1);
    }
    for (i = 0; i < 14; i++) {
      var w = wrap(t * 14 + i * 13, 46), side = i % 2 ? 1 : -1;
      ctx.fillStyle = w < 22 ? '#d0dee8' : '#899baa';
      ctx.fillRect(Math.round(x + side * w) - 2, 240 + (i * 5) % 12, 5, 1);
    }
    for (i = 0; i < 6; i++) G.disc(ctx, x - 13 + i * 5, 238 - Math.round(Math.abs(Math.sin(t * 2.3 + i * 1.7)) * 3), 3, i % 2 ? '#d0dee8' : '#a8b9c4');
    for (i = 0; i < 16; i++) {                       // spray
      var a = (t * 0.6 + i / 16) % 1;
      ctx.fillStyle = a < 0.5 ? '#fff6d8' : '#899baa';
      ctx.fillRect(Math.round(x + Math.sin(i * 2.4) * (6 + a * 30)), Math.round(236 - Math.sin(a * Math.PI) * (8 + i % 4 * 5)), 1, 1);
    }
  }

  function cabinLife(ctx) {
    var x = Math.round(548 - dist * MID), t = G.time, i;
    if (x > G.W + 40) return;
    var flick = Math.sin(t * 7) > 0.6 ? 1 : 0;
    G.glow(ctx, x - 7, 216, 5, 12 + flick, '#e89a62', 0.3);
    G.glow(ctx, x + 8, 216, 5, 12 + flick, '#e89a62', 0.3);
    for (i = 0; i < 6; i++) {
      var a = (t * 0.22 + i / 6) % 1;
      G.disc(ctx, Math.round(x + 10 + Math.sin(a * 5 + i) * 3 + a * 9), Math.round(187 - a * 34), 1 + Math.round(a * 2), a < 0.5 ? '#8d849e' : '#5b4a6e');
    }
  }

  function weather(ctx) {
    var t = G.time, i, n, x, y;
    var woods = clamp(1.6 - dist / 170);
    for (i = 0; i < Math.round(10 * woods); i++) {   // fireflies, then leaves
      x = Math.floor(wrap(i * 47 + Math.sin(t * 0.8 + i) * 14 - dist * 0.6, G.W));
      y = Math.floor(184 + (i * 29) % 70 + Math.sin(t * 1.3 + i * 2) * 6);
      if (Math.sin(t * 2.2 + i * 4) < -0.3) continue;
      G.glow(ctx, x, y, 1, 3, '#ffd35c', 0.4);
      ctx.fillStyle = '#fff6d8'; ctx.fillRect(x, y, 1, 1);
    }
    for (i = 0; i < Math.round(9 * clamp(1.8 - dist / 260)); i++) {
      y = Math.floor(wrap(i * 61 + t * 13, 254));
      x = Math.floor(wrap(i * 43 + Math.sin(t * 1.3 + i) * 9 - dist * 0.8, G.W));
      ctx.fillStyle = i % 2 ? '#d5946c' : '#cf8fa9';
      ctx.fillRect(x, y, 2, 1); ctx.fillRect(x + (Math.sin(t * 5 + i) > 0 ? 1 : 0), y + 1, 1, 1);
    }
    n = Math.round(80 * clamp((dist - 500) / 240));  // snow begins in the pass
    for (i = 0; i < n; i++) {
      x = Math.floor(wrap(i * 53 + Math.sin(t * 0.8 + i) * 8 - dist * 0.7, G.W));
      y = Math.floor(wrap(i * 97 + t * (10 + i % 4 * 5), 300));
      ctx.fillStyle = i % 3 ? '#d0dee8' : '#fff6d8';
      ctx.fillRect(x, y, i % 7 ? 1 : 2, i % 7 ? 1 : 2);
    }
  }

  G.scenes.push({
    id: 's4',
    done: false,
    enter: function () {
      if (!art) build();
      dist = 0; walking = false; since = 0;
      pet = G.follower(PAIR_X + HER);
    },
    update: function (dt, input) {
      walking = input.hold && dist < END;
      if (walking) {
        var on = dist + PAIR_X;
        var kind = on > BRIDGE[0] && on < BRIDGE[1] ? 'plank' : on > SOILS[3].from ? 'crunch' : 'step';
        G.footfall(dist, Math.min(END, dist + SPEED * dt), kind);
        dist = Math.min(END, dist + SPEED * dt);
      }
      pet.update(dt, dist + PAIR_X + HER, 1);
      if (dist >= END) {
        if (since === 0) { pet.hop = 0.3; G.sfx('chime'); }
        since += dt;
        if (since > 4) this.done = true;
      }
    },
    air: function () {
      return { water: near(280, 190), wind: Math.max(near(470, 180) * 0.6, clamp((dist - 500) / 200)) };
    },
    draw: function (ctx) {
      var t = G.time, i;
      var cold = clamp((dist - 380) / 320), mist = near(420, 160);
      ctx.drawImage(art.warm, 0, 0);
      if (cold > 0) { ctx.globalAlpha = cold; ctx.drawImage(art.cold, 0, 0); ctx.globalAlpha = 1; }
      if (mist > 0) { ctx.globalAlpha = mist * 0.85; ctx.drawImage(art.grey, 0, 0); ctx.globalAlpha = 1; }
      var aurora = clamp((dist - 660) / 140);
      if (aurora > 0) {
        G.aurora(ctx, aurora);
        G.disc(ctx, 40, 62, 12, '#f3e6b8'); G.disc(ctx, 38, 60, 9, '#fff6d8');
        G.disc(ctx, 44, 59, 2, '#e8e6d6'); G.disc(ctx, 36, 67, 2, '#e8e6d6');
      }
      for (i = 0; i < 40; i++) {
        var sx = (i * 71 + 13) % G.W, sy = (i * 47 + i * i) % 150;
        if (Math.abs(sx - 40) < 22 && Math.abs(sy - 62) < 22) continue;
        if (mist > 0.5 && i % 3) continue;
        ctx.fillStyle = Math.sin(t * 1.6 + i * 3) > 0.3 ? '#fff6d8' : '#8d849e';
        ctx.fillRect(sx, sy, 1, 1);
      }
      G.roadBack(ctx, dist);
      ctx.drawImage(art.far, -Math.round(dist * FAR), 0);
      fog(ctx, 150, t * 3 + dist * 0.3, mist);
      ctx.drawImage(art.mid, -Math.round(dist * MID), 0);
      waterfall(ctx);
      cabinLife(ctx);
      fog(ctx, 180, 90 - t * 4 + dist * 0.7, mist * 0.9);
      ctx.drawImage(art.ground, -Math.round(dist), TOP);
      for (i = 0; i < 9; i++) {                       // moving water under the bridge
        var wx = BRIDGE[0] + 24 - dist + wrap(i * 29 + t * 16, BRIDGE[1] - BRIDGE[0] - 54);
        ctx.fillStyle = i % 2 ? '#60757c' : '#a8b9c4';
        ctx.fillRect(Math.round(wx), 281 + (i * 7) % 26, 6, 1);
      }
      rail(ctx);
      if (dist < END - 30) G.trail(ctx, PAIR_X + 22, G.W - 6, function () { return GROUND + 5; });
      pet.draw(ctx, Math.round(dist), GROUND);
      G.drawPair(ctx, PAIR_X, GROUND, walking, dist);
      var swing = walking && Math.floor(dist / 6) % 2 ? 1 : 0;    // held out on a short stick
      ctx.fillStyle = '#6b4a60'; ctx.fillRect(PAIR_X + 12, GROUND - 12, 11 + swing, 1);
      G.lamp(ctx, PAIR_X + 23 + swing, GROUND - 12);
      G.frogAhead(ctx, dist, GROUND + 3);
      G.roadFront(ctx, dist);
      weather(ctx);
      fog(ctx, 214, t * 7 + dist * 1.1, mist * 0.55);
    },
    auto: function () {
      return { hold: dist < END, tap: null, swipeUp: false };
    }
  });
})();
