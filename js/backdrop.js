// The forest: sky, two pine layers, moon, ground, fog and fireflies.
(function () {
  var TILE = 360;
  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  function disc(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    for (var y = -r; y <= r; y++) {
      var w = Math.floor(Math.sqrt(r * r - y * y) + 0.5);
      ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
    }
  }
  // Dithered ring of light: density falls off with distance.
  function glow(ctx, cx, cy, r0, r1, color, strength) {
    ctx.fillStyle = color;
    for (var y = -r1; y <= r1; y++) for (var x = -r1; x <= r1; x++) {
      var d = Math.sqrt(x * x + y * y);
      if (d < r0 || d > r1) continue;
      var k = (1 - (d - r0) / (r1 - r0)) * strength;
      if (G.bayer(cx + x, cy + y) < k) ctx.fillRect(cx + x, cy + y, 1, 1);
    }
  }
  G.disc = disc; G.glow = glow;

  // Same forest, two moods. 'night' is in colour, 'mist' is before the colour comes.
  var MOODS = {
    night: {
      sky: ['#0f1026', '#171a3a', '#222552', '#343169', '#544079', '#84507f', '#b4687c'],
      halo: '#4a4a86', moon: ['#f3e6b8', '#fff6d8', '#e3cfa6'], star: ['#fff6d8', '#7d7cb4'],
      far: ['#2b2a5a', '#46447c'], near: ['#191f3f', '#2f4a63'],
      moss: ['#3d7363', '#2a5150'], earth: ['#4d3c5c', '#2c2a4c', '#1d2244', '#14172f'],
      stone: ['#45406a', '#2b2e55', '#6a5d8c', '#3d416c'], root: '#6b4a60',
      grass: '#62a07a', pebble: '#7a6288', flowers: ['#f7a8b8', '#f3e6b8', '#eef0f4', '#b59ae0'], heart: '#e8a860'
    },
    mist: {
      sky: ['#1b2430', '#232f3c', '#2e3d49', '#3b4d58', '#4b6069', '#60757c', '#788c90'],
      halo: '#4b6069', moon: ['#b9c6c4', '#d5ddd8', '#9fb0b0'], star: ['#b9c6c4', '#60757c'],
      far: ['#465a64', '#5b7179'], near: ['#22313b', '#374b54'],
      moss: ['#55706c', '#3d5455'], earth: ['#3a4650', '#2c3541', '#222a37', '#1a202c'],
      stone: ['#46535e', '#2f3945', '#627079', '#414d59'], root: '#4d525c',
      grass: '#718c84', pebble: '#697780', flowers: ['#94a6a8', '#a9b6b2', '#bcc6c4', '#8b98a6'], heart: '#788c90'
    }
  };

  function sky(m) {
    var c = canvas(G.W, G.H), x = c.getContext('2d');
    var stops = [0, 46, 92, 138, 176, 208, 232];
    for (var y = 0; y < G.H; y++) {
      var i = 0;
      while (i < stops.length - 1 && y >= stops[i + 1]) i++;
      x.fillStyle = m.sky[i]; x.fillRect(0, y, G.W, 1);
      if (i < stops.length - 1) {
        var t = (y - stops[i]) / (stops[i + 1] - stops[i]);
        x.fillStyle = m.sky[i + 1];
        for (var px = 0; px < G.W; px++) if (G.bayer(px, y) < t) x.fillRect(px, y, 1, 1);
      }
    }
    glow(x, 40, 62, 13, 30, m.halo, 0.75);
    disc(x, 40, 62, 12, m.moon[0]);
    disc(x, 38, 60, 9, m.moon[1]);
    disc(x, 44, 59, 2, m.moon[2]); disc(x, 36, 67, 2, m.moon[2]); disc(x, 46, 68, 1, m.moon[2]);
    return c;
  }

  function pine(ctx, cx, base, h, dark, lit) {
    for (var y = 0; y < h; y++) {
      var w = Math.floor((y % 9) * 0.7 + y * 0.22) + 1;
      ctx.fillStyle = dark; ctx.fillRect(cx - w, base - h + y, w * 2 + 1, 1);
      ctx.fillStyle = lit; ctx.fillRect(cx - w, base - h + y, y % 9 > 6 ? 3 : 1, 1); // moonlit edge
    }
  }
  function forest(base, minH, maxH, gap, dark, lit) {
    var c = canvas(TILE, G.H), x = c.getContext('2d');
    for (var px = 0; px < TILE; px += gap) {
      var h = Math.floor(minH + rnd() * (maxH - minH));
      var cx = px + Math.floor(rnd() * 6);
      for (var k = -TILE; k <= TILE; k += TILE) pine(x, cx + k, base, h, dark, lit);
    }
    x.fillStyle = dark; x.fillRect(0, base, TILE, G.H - base);
    return c;
  }

  // Ground strip from y 256 down: moss, path, then earth with stones and roots.
  function ground(m) {
    var c = canvas(TILE, G.H - 256), x = c.getContext('2d'), i, px, py;
    function band(y0, h, color) { x.fillStyle = color; x.fillRect(0, y0, TILE, h); }
    function blend(y0, h, color) {          // dithered hand-over into the next band
      x.fillStyle = color;
      for (py = 0; py < h; py++) for (px = 0; px < TILE; px++)
        if (G.bayer(px, py) < (py + 1) / (h + 1)) x.fillRect(px, y0 + py, 1, 1);
    }
    function wrapRect(rx, ry, w, h) { x.fillRect(rx, ry, w, h); x.fillRect(rx - TILE, ry, w, h); }
    band(0, 3, m.moss[0]); band(3, 5, m.moss[1]); blend(5, 3, m.earth[0]);
    band(8, 10, m.earth[0]); blend(14, 4, m.earth[1]);
    band(18, 14, m.earth[1]); blend(24, 8, m.earth[2]);
    band(32, 14, m.earth[2]); blend(38, 8, m.earth[3]);
    band(46, G.H - 302, m.earth[3]);
    for (i = 0; i < 34; i++) {              // buried stones, lit from above
      var sx = Math.floor(rnd() * TILE), sy = 20 + Math.floor(rnd() * 38), w = 3 + Math.floor(rnd() * 5);
      x.fillStyle = sy < 34 ? m.stone[0] : m.stone[1]; wrapRect(sx + 1, sy, w - 2, 1); wrapRect(sx, sy + 1, w, 2);
      x.fillStyle = sy < 34 ? m.stone[2] : m.stone[3]; wrapRect(sx + 1, sy, Math.max(1, w - 3), 1);
    }
    for (i = 0; i < 16; i++) {              // roots
      var rx = Math.floor(rnd() * TILE), ry = 8;
      x.fillStyle = m.root;
      for (var k = 0; k < 6 + rnd() * 12; k++) { wrapRect(rx, ry + k, 1, 1); if (rnd() < 0.4) rx += rnd() < 0.5 ? -1 : 1; }
    }
    return c;
  }

  var built = {}, stars = [], flies = [], tufts = [], leaves = [], veils = null, paint = null;
  function build(name) {
    if (built[name]) return built[name];
    var m = MOODS[name];
    seed = 7;                                   // same trees and stones in every mood
    var b = built[name] = {
      m: m,
      sky: sky(m),
      far: forest(236, 26, 52, 11, m.far[0], m.far[1]),
      near: forest(252, 34, 74, 23, m.near[0], m.near[1]),
      ground: ground(m)
    };
    if (!stars.length) {
      var i;
      for (i = 0; i < 46; i++) stars.push({ x: Math.floor(rnd() * G.W), y: Math.floor(rnd() * 150), p: rnd() * 6 });
      for (i = 0; i < 12; i++) flies.push({ x: rnd() * G.W, y: 196 + rnd() * 66, p: rnd() * 6, s: 0.4 + rnd() * 0.6 });
      for (i = 0; i < 70; i++) tufts.push({ x: Math.floor(rnd() * TILE), y: Math.floor(rnd() * 56), p: rnd() * 6 });
      for (i = 0; i < 6; i++) leaves.push({ x: rnd() * G.W, y: rnd() * 260, p: rnd() * 6 });
    }
    return b;
  }

  function scroll(ctx, layer, offset) {
    var x = -(((Math.floor(offset) % TILE) + TILE) % TILE);
    ctx.drawImage(layer, x, 0); ctx.drawImage(layer, x + TILE, 0);
  }

  // A band of fog: long flat puffs, dithered so it thins out at the edges.
  function veil(y, spread, color, strength) {
    var c = canvas(TILE, G.H), x = c.getContext('2d'), puffs = [], i, px, py;
    for (i = 0; i < 11; i++) puffs.push({ x: i * TILE / 11 + rnd() * 20, y: y + (rnd() - 0.5) * spread, w: 26 + rnd() * 30, h: 4 + rnd() * 7 });
    x.fillStyle = color;
    for (py = y - spread; py < y + spread; py++) for (px = 0; px < TILE; px++) {
      var k = 0;
      for (i = 0; i < puffs.length; i++) {
        var p = puffs[i], dx = Math.abs(px - p.x);
        dx = Math.min(dx, TILE - dx) / p.w;
        var d = dx * dx + (py - p.y) * (py - p.y) / (p.h * p.h);
        if (d < 1) k = Math.max(k, 1 - d);
      }
      if (G.bayer(px, py) < k * strength) x.fillRect(px, py, 1, 1);
    }
    return c;
  }
  function fog() {
    if (!veils) {
      seed = 31;
      veils = [veil(196, 30, '#60757c', 0.55), veil(228, 16, '#60757c', 0.3), veil(262, 8, '#697780', 0.22)];
    }
    return veils;
  }

  function scene(ctx, cam, name) {
    var b = build(name), m = b.m, t = G.time, i, mist = name === 'mist';
    ctx.drawImage(b.sky, 0, 0);
    for (i = 0; i < stars.length; i++) {
      var s = stars[i], tw = Math.sin(t * 1.6 + s.p * 3);
      if (Math.abs(s.x - 40) < 22 && Math.abs(s.y - 62) < 22) continue;
      if (mist && i % 3) continue;               // few stars get through the haze
      ctx.fillStyle = tw > 0.3 ? m.star[0] : m.star[1];
      ctx.fillRect(s.x, s.y, 1, 1);
      if (!mist && i % 9 === 0 && tw > 0.8) { ctx.fillRect(s.x - 1, s.y, 3, 1); ctx.fillRect(s.x, s.y - 1, 1, 3); }
    }
    var pan = G.camera || 0;                   // parallax sway, scenes 1-3 only
    if (G.behind) G.behind(ctx, name);
    scroll(ctx, b.far, cam * 0.2 - pan * 0.7);
    if (mist) scroll(ctx, fog()[0], cam * 0.3 + t * 3);
    scroll(ctx, b.near, cam * 0.5 - pan * 0.3);
    if (mist) scroll(ctx, fog()[1], cam * 0.7 - t * 4);

    var gx = -(((Math.floor(cam) % TILE) + TILE) % TILE);
    ctx.drawImage(b.ground, gx, 256); ctx.drawImage(b.ground, gx + TILE, 256);
    for (i = 0; i < tufts.length; i++) {
      var f = tufts[i], fx = (((f.x - Math.floor(cam)) % TILE) + TILE) % TILE;
      if (fx >= G.W) continue;
      var sway = Math.sin(t * 2 + f.p) > 0.4 ? 1 : 0;
      if (f.y < 14) {               // swaying grass on the lip
        ctx.fillStyle = m.grass;
        ctx.fillRect(fx, 254, 1, 2); ctx.fillRect(fx + sway, 252, 1, 2); ctx.fillRect(fx + 2, 255, 1, 1);
      } else if (f.y < 24) {        // pebbles on the path
        ctx.fillStyle = m.pebble; ctx.fillRect(fx, 265 + (f.y - 14), 2, 1);
      } else if (f.y < 34) {        // small flowers
        ctx.fillStyle = m.grass; ctx.fillRect(fx, 254, 1, 2);
        ctx.fillStyle = m.flowers[i % 4];
        ctx.fillRect(fx - 1 + sway, 253, 3, 1); ctx.fillRect(fx + sway, 252, 1, 3);
        ctx.fillStyle = m.heart; ctx.fillRect(fx + sway, 253, 1, 1);
      }
    }
  }

  // cam = world x of the left edge; ground starts at y 256.
  // bloom = { x, y, r }: a circle of colour inside the misty forest.
  G.backdrop = function (ctx, cam, mood, bloom) {
    scene(ctx, cam, mood || 'night');
    if (!bloom || bloom.r < 1) return;
    if (!paint) paint = canvas(G.W, G.H);
    scene(paint.getContext('2d'), cam, 'night');
    var r = bloom.r;
    for (var y = Math.max(0, Math.floor(bloom.y - r - 4)); y < Math.min(G.H, bloom.y + r + 4); y++) {
      var dy = y - bloom.y, edge = r + (G.bayer(1, y) - 0.5) * 7;     // ragged, pixelly rim
      if (Math.abs(dy) >= edge) continue;
      var half = Math.sqrt(edge * edge - dy * dy);
      var x0 = Math.max(0, Math.round(bloom.x - half)), x1 = Math.min(G.W, Math.round(bloom.x + half));
      if (x1 > x0) ctx.drawImage(paint, x0, y, x1 - x0, 1, x0, y, x1 - x0, 1);
    }
    for (var i = 0; i < 18; i++) {                        // motes drifting round the rim
      var a = i * Math.PI / 9 + G.time * 0.25, d = r + Math.sin(G.time * 2 + i) * 3;
      var mx = Math.round(bloom.x + Math.cos(a) * d), my = Math.round(bloom.y + Math.sin(a) * d * 0.98);
      if (my > 262 || Math.sin(G.time * 3 + i * 2) < 0) continue;
      ctx.fillStyle = i % 3 ? '#fde5e2' : '#ffd35c';
      ctx.fillRect(mx, my, 1, 1);
    }
  };

  // Drawn after characters so they pass in front.
  G.foreground = function (ctx, cam, mood, bloom) {
    var t = G.time, i, mist = mood === 'mist';
    if (mist) scroll(ctx, fog()[2], cam * 1.1 + t * 6);
    for (i = 0; i < leaves.length; i++) {
      var l = leaves[i];
      var ly = Math.floor((l.y + t * 11) % 262);
      var lx = Math.floor(((l.x + Math.sin(t * 1.3 + l.p) * 9 - cam * 0.8) % G.W + G.W) % G.W);
      ctx.fillStyle = mist ? (i % 2 ? '#94a6a8' : '#718c84') : (i % 2 ? '#d98a7a' : '#c9a15f');
      ctx.fillRect(lx, ly, 2, 1); ctx.fillRect(lx + (Math.sin(t * 5 + l.p) > 0 ? 1 : 0), ly + 1, 1, 1);
    }
    for (i = 0; i < flies.length; i++) {
      var f = flies[i];
      var x = Math.floor(((f.x + Math.sin(t * f.s + f.p) * 14 - cam * 0.6) % G.W + G.W) % G.W);
      var y = Math.floor(f.y + Math.sin(t * f.s * 1.7 + f.p * 2) * 7);
      var on = Math.sin(t * 2.2 + f.p * 4);
      if (on < -0.3) continue;
      if (mist && !(bloom && Math.abs(x - bloom.x) < bloom.r && Math.abs(y - bloom.y) < bloom.r)) continue;
      if (on > 0.5) glow(ctx, x, y, 1, 3, '#b8c96a', 0.4);
      ctx.fillStyle = '#f6ff9e'; ctx.fillRect(x, y, 1, 1);
    }
  };
})();
