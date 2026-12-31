// Depth for the first three scenes: mountains, clouds and moonbeams behind,
// dark trunks and ferns in front, weather, and a slow parallax camera.
(function () {
  var TILE = 360, built = {}, on = null, cam = 0;
  var COL = {
    mist: { rock: '#4a5d67', lit: '#5b7179', snow: '#94a6a8', cloud: '#4b6069', beam: '#94a6a8', rim: '#374b54' },
    night: { rock: '#3a3670', lit: '#4a4a86', snow: '#b59ae0', cloud: '#544079', beam: '#7d7cb4', rim: '#2a5150' }
  };
  var INK = '#10121f';

  function sheet() { var c = document.createElement('canvas'); c.width = TILE; c.height = G.H; return c; }
  function dots(x, color, x0, y0, w, h, k) {
    x.fillStyle = color;
    for (var py = y0; py < y0 + h; py++) for (var px = x0; px < x0 + w; px++)
      if (G.bayer(px, py) < k) x.fillRect(px, py, 1, 1);
  }

  function build(name) {
    if (built[name]) return built[name];
    var m = COL[name], hills = sheet(), clouds = sheet(), beams = sheet();
    var x = hills.getContext('2d'), peaks = [[30, 148], [105, 172], [168, 140], [250, 166], [318, 154]];
    for (var px = 0; px < TILE; px++) {
      var top = 214, peak = 0;
      peaks.forEach(function (p) {
        var d = px - p[0]; d -= Math.round(d / TILE) * TILE;
        var y = p[1] + Math.abs(d) * 0.9 + ((px * 7) % 5 > 2 ? 1 : 0);
        if (y < top) { top = Math.round(y); peak = d; }
      });
      x.fillStyle = peak < 0 ? m.lit : m.rock; x.fillRect(px, top, 1, 238 - top);
      var cap = Math.max(0, 178 - top) * 0.45 + (px % 6 < 2 ? 3 : 0);
      if (top < 172) { x.fillStyle = m.snow; x.fillRect(px, top, 1, Math.round(cap)); }
    }
    x = clouds.getContext('2d');
    [[40, 104, 34], [70, 110, 24], [190, 88, 30], [260, 126, 44], [330, 118, 22]].forEach(function (c) {
      for (var j = -5; j <= 3; j++) {
        var half = Math.round(c[2] * Math.sqrt(1 - j * j / 36));
        dots(x, m.cloud, c[0] - half, c[1] + j, half * 2, 1, j < 0 ? 0.6 : 0.35);
      }
    });
    x = beams.getContext('2d');
    for (var y = 74; y < 256; y++) {
      var k = 0.075 * Math.min(1, (y - 74) / 40) * (1 - (y - 74) / 200), run = y - 62;
      if (k <= 0) continue;
      dots(x, m.beam, Math.round(40 + run * 0.2), y, 8 + Math.round(run * 0.22), 1, k);
      dots(x, m.beam, Math.round(48 + run * 0.66), y, 5 + Math.round(run * 0.16), 1, k);
    }
    return (built[name] = { hills: hills, clouds: clouds, beams: beams });
  }

  function slide(ctx, layer, offset) {
    var x = -(((Math.round(offset) % TILE) + TILE) % TILE);
    ctx.drawImage(layer, x, 0); ctx.drawImage(layer, x + TILE, 0);
  }

  // Called by the backdrop between the stars and the pines.
  G.behind = function (ctx, mood) {
    if (!on) return;
    var b = build(mood);
    slide(ctx, b.clouds, G.time * 2.5 - cam * 0.05);
    ctx.drawImage(b.beams, 0, 0);
    slide(ctx, b.hills, -cam * 0.9);
  };

  // side: 1 = left edge of the screen, -1 = right edge.
  function trunk(ctx, edge, w, rim, side, seed) {
    function wide(y) { return Math.round(w * (0.4 + 0.6 * y / G.H) + Math.sin(y / 23 + seed) * 2 + (y > 290 ? (y - 290) * (y - 290) / 40 : 0)); }
    for (var y = 0; y < G.H; y++) {
      var n = wide(y), x = side > 0 ? edge : edge - n;
      ctx.fillStyle = INK; ctx.fillRect(x, y, n, 1);
      ctx.fillStyle = rim;
      if ((y + seed * 7) % 13 < 7) ctx.fillRect(side > 0 ? x + n - 1 : x, y, 1, 1);
      if ((y + seed * 11) % 31 < 9) ctx.fillRect(side > 0 ? x + n - 4 : x + 3, y, 1, 1);
    }
    [[120, 13], [196, 9]].forEach(function (b) {          // broken limbs
      var at = b[0] + seed * 9;
      for (var i = 0; i < b[1]; i++) {
        var bx = edge + side * (wide(at) + i), by = at - Math.round(i * 0.7);
        ctx.fillStyle = INK; ctx.fillRect(bx, by, 1, Math.max(1, 4 - Math.round(i / 3)));
        ctx.fillStyle = rim; if (i % 2) ctx.fillRect(bx, by - 1, 1, 1);
      }
    });
  }
  function fern(ctx, x, y, size, rim, seed) {
    var sway = Math.sin(G.time * 1.5 + seed) * 2;
    for (var f = -2; f <= 2; f++) for (var i = 0; i < size; i++) {
      var k = i / size;
      var px = Math.round(x + f * i * 0.55 + sway * k), py = Math.round(y - i * (1.3 - Math.abs(f) * 0.3) + k * k * size * 0.55);
      var leaf = Math.round((1 - k) * 4) + 1;
      ctx.fillStyle = INK; ctx.fillRect(px - leaf, py + (i % 2), leaf * 2 + 1, 2);
      if (i % 2 === 0) { ctx.fillStyle = rim; ctx.fillRect(px - leaf, py, leaf, 1); }
    }
  }
  function front(ctx, mood, open) {
    var rim = COL[mood].rim, s = -cam * 0.6;
    trunk(ctx, Math.round(-9 + s), 18, rim, 1, 1);
    if (!open) trunk(ctx, Math.round(190 + s), 22, rim, -1, 3);
    else for (var i = 0; i < 11; i++) {          // reeds: the lake keeps its own tree
      var rx = 178 - i * 3 + s, h = 26 + (i * 17) % 30, sway = Math.sin(G.time * 1.4 + i) * 3;
      for (var j = 0; j < h; j++) { ctx.fillStyle = INK; ctx.fillRect(Math.round(rx + sway * j * j / h / h), 320 - j, 2, 1); }
      ctx.fillStyle = rim; ctx.fillRect(Math.round(rx + sway), 318 - h, 2, 5);
    }
    fern(ctx, 14 + s, 318, 24, rim, 0); fern(ctx, 46 + s, 326, 17, rim, 2);
    fern(ctx, 140 + s, 324, 19, rim, 4); fern(ctx, 170 + s, 314, 26, rim, 1);
  }

  // strength 0..1
  function rain(ctx, strength) {
    var t = G.time, i;
    for (i = 0; i < 90 * strength; i++) {
      var near = i % 3 === 0, v = near ? 210 : 150;
      var y = Math.floor((i * 83 + t * v) % 300), x = Math.floor(((i * 47 - t * v * 0.25) % 200 + 200) % 200) - 10;
      ctx.fillStyle = near ? '#b9c6c4' : '#718c84';
      ctx.fillRect(x + 1, y, 1, 3); ctx.fillRect(x, y + 3, 1, near ? 3 : 1);
    }
    for (i = 0; i < 14 * strength; i++) {
      var age = (t * 2.4 + i * 0.37) % 1, n = Math.floor(t * 2.4 + i * 0.37);
      var sx = (i * 61 + n * 43) % 180, sy = 258 + (i * 17 + n * 11) % 36, r = 1 + Math.floor(age * 3);
      ctx.fillStyle = '#94a6a8';
      if (age < 0.6) { ctx.fillRect(sx - r, sy, 1, 1); ctx.fillRect(sx + r, sy, 1, 1); ctx.fillRect(sx, sy - (age < 0.3 ? 2 : 0), 1, 1); }
    }
  }
  // A wet patch holding the lantern's light.
  function puddle(ctx, x, y, lit) {
    if (lit <= 0) return;
    for (var j = 0; j < 14; j++) {
      var w = Math.round((20 - j) * lit), wob = Math.round(Math.sin(G.time * 3 + j * 1.7) * 2);
      dots(ctx, '#b97455', x - w + wob, y + j, w * 2, 1, 0.3 - j * 0.015);
      if (j % 3 === 1) { ctx.fillStyle = '#ffd35c'; ctx.fillRect(x - 3 + wob, y + j, 6, 1); }
    }
  }
  G.wisp = function (ctx, x, y) {
    x = Math.round(x + Math.sin(G.time * 2.1) * 2); y = Math.round(y + Math.sin(G.time * 3.3) * 2);
    G.glow(ctx, x, y, 1, 7, '#ffd35c', 0.55);
    ctx.fillStyle = '#fff6d8'; ctx.fillRect(x, y, 2, 2);
  };
  G.rain = rain; G.puddle = puddle;

  // Wrap a scene: aim() says where the camera wants to be.
  G.deepen = function (scene, mood, aim, open) {
    var draw = scene.draw, enter = scene.enter, last = 0;
    scene.enter = function () { enter.apply(scene, arguments); cam = aim(); last = G.time; };
    scene.draw = function (ctx) {
      var dt = Math.min(0.1, Math.max(0, G.time - last)); last = G.time;
      cam += (aim() - cam) * Math.min(1, dt * 1.5);
      on = scene; G.camera = cam;
      draw.call(scene, ctx);
      front(ctx, mood(), open);
      on = null; G.camera = 0;
    };
  };
})();
// Depth for the journey and the finale, and the little lantern they keep.
(function () {
  var INK = '#10121f';
  function wrap(v, n) { return ((v % n) + n) % n; }

  // A hand lantern: (x, y) is the top of its handle.
  G.lamp = function (ctx, x, y) {
    x = Math.round(x); y = Math.round(y);
    var f = Math.sin(G.time * 9) > 0.5 ? 1 : 0;
    G.glow(ctx, x, y + 6, 3, 12 + f, '#ffb05c', 0.38);
    ctx.fillStyle = '#1a1430';
    ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x - 2, y + 1, 1, 2); ctx.fillRect(x + 2, y + 1, 1, 2);
    ctx.fillRect(x - 4, y + 2, 9, 10);
    ctx.fillStyle = '#ffb05c'; ctx.fillRect(x - 3, y + 4, 7, 6);
    ctx.fillStyle = '#ffd35c'; ctx.fillRect(x - 2, y + 5, 5, 4);
    ctx.fillStyle = '#fff6d8'; ctx.fillRect(x - 1, y + 6 + f, 3, 2);
  };

  // A jagged far range; scroll = how far it has slid.
  function range(ctx, scroll, base, depth, color, cap) {
    for (var x = 0; x < G.W; x++) {
      var u = x + Math.round(scroll);
      var a = Math.abs(wrap(u, 94) - 47), b = Math.abs(wrap(u + 31, 61) - 30);
      var top = Math.round(base + Math.min(a * 0.8, b * 0.8 + 12) + ((u * 7) % 5 > 2 ? 1 : 0));
      ctx.fillStyle = color; ctx.fillRect(x, top, 1, depth - top);
      if (cap && top < base + 14) { ctx.fillStyle = cap; ctx.fillRect(x, top, 1, Math.max(1, Math.round((base + 14 - top) * 0.6) + (u % 5 < 2 ? 2 : 0))); }
    }
  }
  function cloud(ctx, cx, cy, w, color) {
    ctx.fillStyle = color;
    for (var j = -4; j <= 2; j++) {
      var half = Math.round(w * Math.sqrt(1 - j * j / 25));
      for (var x = cx - half; x < cx + half; x++)
        if (x >= 0 && x < G.W && G.bayer(x, cy + j) < (j < 0 ? 0.55 : 0.3)) ctx.fillRect(x, cy + j, 1, 1);
    }
  }
  // Ferns and stones close to the eye; snow lies on them higher up.
  function clump(ctx, x, y, size, rim, seed) {
    var sway = Math.sin(G.time * 1.5 + seed) * 2;
    for (var f = -2; f <= 2; f++) for (var i = 0; i < size; i++) {
      var k = i / size, px = Math.round(x + f * i * 0.55 + sway * k);
      var py = Math.round(y - i * (1.3 - Math.abs(f) * 0.3) + k * k * size * 0.55), leaf = Math.round((1 - k) * 3) + 1;
      ctx.fillStyle = INK; ctx.fillRect(px - leaf, py, leaf * 2 + 1, 2);
      if (i % 2 === 0) { ctx.fillStyle = rim; ctx.fillRect(px - leaf, py, leaf, 1); }
    }
  }
  // A low uneven bank: snow drift or rock, never a smooth dome.
  function mound(ctx, cx, w, h, body, top) {
    for (var x = -w; x <= w; x++) {
      var k = 1 - Math.abs(x) / (w + 1);
      var y = Math.round(G.H - h * k * (2 - k) + Math.sin((x + w) * 0.45) * 2 + ((x * 7 + 700) % 5 > 2 ? 1 : 0));
      ctx.fillStyle = body; ctx.fillRect(Math.round(cx + x), y, 1, G.H - y);
      ctx.fillStyle = top; ctx.fillRect(Math.round(cx + x), y, 1, 1 + (x < 0 ? 1 : 0));
    }
  }
  // A pine bough reaching in from a side of the screen.
  function bough(ctx, x0, y0, dir, len, snowy) {
    for (var i = 0; i < len; i++) {
      var y = Math.round(y0 + i * i / (len * 3) + Math.sin(G.time * 0.8 + y0) * i / len * 2);
      var tall = Math.round(13 * (1 - i / len)) + (i * 7) % 5;
      ctx.fillStyle = i % 4 < 2 ? '#2a5150' : '#22384c'; ctx.fillRect(x0 + dir * i, y, 1, tall);
      if (snowy && i % 9 < 6) { ctx.fillStyle = i % 9 < 2 ? '#d0dee8' : '#a8b9c4'; ctx.fillRect(x0 + dir * i, y - 1, 1, 2); }
    }
  }

  G.roadBack = function (ctx, dist) {
    var t = G.time;
    [[20, 112, 30], [120, 96, 24], [190, 130, 36]].forEach(function (c) {
      cloud(ctx, Math.round(wrap(c[0] + t * 2.5 - dist * 0.04, 260) - 40), c[1], c[2], '#46447c');
    });
    range(ctx, dist * 0.08, 164, 240, '#3a3670', '#8d849e');
  };
  G.roadFront = function (ctx, dist) {
    var snowy = dist > 560;
    for (var i = 0; i < 16; i++) {
      var x = Math.round(i * 93 + 20 - dist * 1.6);
      if (x < -40 || x > G.W + 40) continue;
      if (snowy) mound(ctx, x, 28 + (i % 3) * 6, 11 + (i % 2) * 5, '#7d90ae', '#d0dee8');
      else if (i % 3 === 2) mound(ctx, x, 26, 11, INK, '#45406a');
      else clump(ctx, x, 322, 20 + (i % 3) * 4, '#2f4a63', i);
    }
  };
  G.frogAhead = function (ctx, dist, ground) {
    var k = (dist - 130) / 190;               // he rolls in, leads them a while, rolls off
    if (k <= 0 || k >= 1) return;
    var x = k < 0.2 ? 200 - k / 0.2 * 48 : k > 0.8 ? 152 + (k - 0.8) / 0.2 * 48 : 152;
    G.drawFrog(ctx, x, ground, 1);
  };

  G.snowBack = function (ctx) {
    var sway = Math.sin(G.time * 0.2) * 5;
    range(ctx, 20 + sway, 158, 250, '#343169', '#899baa');
    range(ctx, 63 + sway * 1.8, 184, 250, '#2b2a5a', '#5b6f8c');
  };
  G.snowFront = function (ctx) {
    var s = Math.sin(G.time * 0.2) * -4, t = G.time, i;
    // window light lying on the snow
    ctx.fillStyle = '#ffd35c';
    for (var y = 253; y < 264; y++) for (var x = 0; x < 16; x++) {
      if (G.bayer(x, y) < 0.32 - (y - 253) * 0.025) { ctx.fillRect(106 + x - (y - 253), y, 1, 1); ctx.fillRect(139 + x + (y - 253), y, 1, 1); }
    }
    bough(ctx, -6 + Math.round(s), 2, 1, 62, true); bough(ctx, 186 + Math.round(s), 24, -1, 40, true);
    mound(ctx, 2 + s, 62, 19, '#65779a', '#d0dee8');
    mound(ctx, 184 + s, 54, 15, '#65779a', '#d0dee8');
    for (i = 0; i < 9; i++) {                 // big flakes, near the eye
      var fx = wrap(i * 59 + Math.sin(t * 0.6 + i) * 14 + s * 2, G.W), fy = wrap(i * 71 + t * 34, G.H);
      ctx.fillStyle = '#fff6d8';
      ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2); ctx.fillRect(Math.round(fx) - 1, Math.round(fy), 4, 1);
    }
  };
})();
