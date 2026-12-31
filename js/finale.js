// The finale: snow, a cabin, a fire and the aurora. Then the closing note.
(function () {
  var GROUND = 264, bg = null, stars, extra, snow, pet, age, hugged, since, gap, met;
  // Seconds into the scene: she leans, they hug, the little two arrive, the note.
  var LEAN = 3.5, HUG = 9, MEET = 12.5, NOTE = 17, EVERY = 2.6, FADE = 1.4;
  var AGAIN = { x: 90, y: 303 };

  function canvas() { var c = document.createElement('canvas'); c.width = G.W; c.height = G.H; return c; }

  function build() {
    var sky = canvas(), s = sky.getContext('2d'), land = canvas(), x = land.getContext('2d'), i, y, px;
    var bands = ['#0f1026', '#171a3a', '#222552', '#2e4276', '#34627f'];
    for (y = 0; y < G.H; y++) {
      var f = Math.min(3.999, y / 60), n = Math.floor(f);
      for (px = 0; px < G.W; px++) {
        s.fillStyle = G.bayer(px, y) < f - n ? bands[n + 1] : bands[n];
        s.fillRect(px, y, 1, 1);
      }
    }
    function pine(cx, base, h, dark) {
      for (var j = 0; j < h; j++) {
        var w = Math.floor((j % 9) * 0.7 + j * 0.2) + 1;
        x.fillStyle = dark; x.fillRect(cx - w, base - h + j, w * 2 + 1, 1);
        if (j % 9 === 0 || j % 9 === 1) {          // snow resting on the tips only
          x.fillStyle = '#a8b9c4';
          x.fillRect(cx - w, base - h + j, 3, 1); x.fillRect(cx + w - 2, base - h + j, 3, 1);
        }
      }
    }
    for (i = 0; i < 17; i++) pine(i * 12, 240, 30 + (i * 17) % 26, '#2e4276');
    pine(6, 254, 70, '#191f3f'); pine(22, 252, 46, '#191f3f'); pine(174, 254, 76, '#191f3f');
    // snow ground
    x.fillStyle = '#d0dee8'; x.fillRect(0, 248, G.W, G.H - 248);
    var tones = [[258, '#a8b9c4'], [276, '#899baa'], [296, '#5b6f8c']];
    tones.forEach(function (t) {
      x.fillStyle = t[1];
      for (var yy = t[0]; yy < G.H; yy++) for (var xx = 0; xx < G.W; xx++)
        if (G.bayer(xx, yy) < (yy - t[0]) / 18) x.fillRect(xx, yy, 1, 1);
    });
    // cabin
    x.fillStyle = '#1a1430'; x.fillRect(100, 208, 62, 44);
    for (y = 210; y < 251; y += 5) { x.fillStyle = '#6b4a60'; x.fillRect(101, y, 60, 3); x.fillStyle = '#8f4f45'; x.fillRect(101, y, 60, 1); }
    x.fillStyle = '#1a1430'; x.fillRect(143, 172, 10, 24);
    x.fillStyle = '#5b4a6e'; x.fillRect(144, 173, 8, 22);
    x.fillStyle = '#e8e6d6'; x.fillRect(142, 170, 12, 4);
    for (i = 0; i < 30; i++) {                 // snowy roof
      x.fillStyle = '#e8e6d6'; x.fillRect(131 - i - 8, 182 + i, (i + 8) * 2, 1);
      if (i > 24) { x.fillStyle = '#a8b9c4'; x.fillRect(131 - i - 8, 182 + i, (i + 8) * 2, 1); }
    }
    function pane(wx) {
      x.fillStyle = '#1a1430'; x.fillRect(wx - 1, 221, 15, 15);
      x.fillStyle = '#ffb05c'; x.fillRect(wx, 222, 13, 13);
      x.fillStyle = '#ffd35c'; x.fillRect(wx + 1, 223, 11, 9);
      x.fillStyle = '#1a1430'; x.fillRect(wx + 6, 222, 1, 13); x.fillRect(wx, 228, 13, 1);
    }
    pane(108); pane(140);
    bg = { sky: sky, land: land };
    stars = []; snow = [];
    for (i = 0; i < 60; i++) stars.push({ x: (i * 71 + 13) % G.W, y: (i * 47 + i * i) % 170, p: i });
    for (i = 0; i < 70; i++) snow.push({ x: (i * 53) % G.W, y: (i * 97) % 300, s: 9 + i % 4 * 5, p: i });
  }

  // Curtains of light: a wavy lower hem with rays fading upward.
  function aurora(ctx, amount) {
    var t = G.time, k = amount === undefined ? 1 : amount;
    [[78, 46, '#46b9be', '#b5db87', 0], [112, 38, '#66578c', '#cf8fa9', 2.4]].forEach(function (a) {
      for (var x = 0; x < G.W; x++) {
        var hem = Math.round(a[0] + Math.sin(x / 23 + t * 0.35 + a[4]) * 14 + Math.sin(x / 9 - t * 0.6) * 4);
        var tall = a[1] * (0.65 + 0.35 * Math.sin(x / 5 + t * 0.9 + a[4] * 3));
        for (var j = 0; j < tall; j++) {
          if (G.bayer(x, hem - j) >= (1 - j / tall) * 0.75 * k) continue;
          ctx.fillStyle = j < 4 ? a[3] : a[2];
          ctx.fillRect(x, hem - j, 1, 1);
        }
      }
    });
  }

  // Redrawn 15 times a second and reused in between: it moves slowly and costs a lot.
  var sheet = null, drawn = -1, strength = -1;
  function cached(ctx, amount) {
    var k = amount === undefined ? 1 : amount, step = Math.floor(G.time * 15);
    if (!sheet) sheet = canvas();
    if (step !== drawn || Math.abs(k - strength) > 0.02) {
      var s = sheet.getContext('2d');
      s.clearRect(0, 0, G.W, G.H); aurora(s, k); drawn = step; strength = k;
    }
    ctx.drawImage(sheet, 0, 0);
  }
  G.aurora = cached;

  function fire(ctx, x, y) {
    var t = G.time, i;
    G.glow(ctx, x, y - 6, 4, 30, '#e89a62', 0.4);
    G.glow(ctx, x, y - 6, 2, 14, '#ffb05c', 0.55);
    ctx.fillStyle = '#1a1430'; ctx.fillRect(x - 10, y - 2, 21, 4);
    ctx.fillStyle = '#8f4f45'; ctx.fillRect(x - 9, y - 1, 19, 2);
    [['#e2704f', 6, 15], ['#ffb05c', 4, 11], ['#ffd35c', 2, 7]].forEach(function (f, n) {
      ctx.fillStyle = f[0];
      for (var dx = -f[1]; dx <= f[1]; dx++) {
        var h = Math.round(f[2] * (1 - Math.abs(dx) / (f[1] + 1)) + Math.sin(t * 11 + dx * 1.7 + n) * 2);
        if (h > 0) ctx.fillRect(x + dx, y - 2 - h, 1, h);
      }
    });
    for (i = 0; i < 5; i++) {                   // sparks
      var age = (t * 0.7 + i / 5) % 1;
      ctx.fillStyle = age < 0.5 ? '#ffd35c' : '#e2704f';
      ctx.fillRect(Math.round(x + Math.sin(age * 9 + i * 2) * 5), Math.round(y - 14 - age * 30), 1, 1);
    }
  }

  // How far each line of the note has faded in, 0 to 1.
  function shown(n) { return Math.max(0, Math.min(1, (age - NOTE - n * EVERY) / FADE)); }

  // Centred, outlined, with a soft shade behind so it reads over the aurora.
  function note(ctx) {
    var y = 62;
    G.NOTE.forEach(function (text, n) {
      var max = G.W - 30, count = G.wrap(text, max).length, a = shown(n);
      while (count > 1 && G.wrap(text, max - 2).length === count) max -= 2;   // even lines
      var rows = G.wrap(text, max);
      rows.forEach(function (row) {
        if (a > 0) {
          var w = G.textWidth(row), x = Math.round((G.W - w) / 2), ly = y + Math.round((1 - a) * 3);
          ctx.fillStyle = '#0f1026';
          for (var by = ly - 2; by < ly + 9; by++) for (var bx = x - 5; bx < x + w + 5; bx++)
            if (G.bayer(bx, by) < a * 0.5) ctx.fillRect(bx, by, 1, 1);
          ctx.globalAlpha = a;
          for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++)
            if (dx || dy) G.drawText(ctx, row, x + dx, ly + dy, '#14142c');
          G.drawText(ctx, row, x, ly, n ? '#fff6d8' : '#ffd35c');
          ctx.globalAlpha = 1;
        }
        y += 11;
      });
      y += 6;
    });
  }

  // A small round arrow, well after the note: the way back to the start.
  function replayIcon(ctx) {
    var ART = ['..###.#', '.#...##', '#...###', '#......', '#.....#', '.#...#.', '..###..'];
    var x = AGAIN.x, y = AGAIN.y;
    G.disc(ctx, x, y, 9, '#4a4a7a'); G.disc(ctx, x, y, 8, '#1b1c3a');
    ctx.fillStyle = '#f3e6b8';
    for (var j = 0; j < 7; j++) for (var i = 0; i < 7; i++)
      if (ART[j][i] === '#') ctx.fillRect(x - 3 + i, y - 3 + j, 1, 1);
  }

  G.scenes.push({
    id: 'finale',
    done: false,
    focus: function () { return hugged && since > 0.6 && !met ? { x: 53, y: 248 } : null; },
    again: function (x, y) { return this.done && Math.abs(x - AGAIN.x) < 14 && Math.abs(y - AGAIN.y) < 14; },
    enter: function () {
      if (!bg) build();
      extra = []; age = 0; hugged = false; since = 0; gap = 0; met = 0;
      pet = G.companion(24, GROUND + 1);
    },
    claims: function (x, y) { return y < 165; },
    update: function (dt, input) {
      var was = age;
      gap += dt; age += dt;
      G.NOTE.forEach(function (line, n) {          // a small bell for each line
        var at = NOTE + n * EVERY;
        if (was < at && age >= at) G.sfx('line');
      });
      if (input.tap && this.claims(input.tap.x, input.tap.y)) {
        extra.push({ x: Math.round(input.tap.x), y: Math.round(input.tap.y), age: 0 });
        if (extra.length > 40) extra.shift();
      }
      extra.forEach(function (s) { s.age += dt; });
      pet.update(dt, 70);
      if (age >= HUG && !hugged) { hugged = true; pet.startle(); G.sfx('chime'); }
      if (hugged) since += dt;
      if (age >= MEET) met += dt;
      // done once the last line is in and has had time to be read
      if (age > NOTE + (G.NOTE.length - 1) * EVERY + FADE + 3) this.done = true;
    },
    air: function () { return { fire: 1, wind: 0.25 }; },
    draw: function (ctx) {
      var t = G.time, i;
      ctx.drawImage(bg.sky, 0, 0);
      cached(ctx);
      for (i = 0; i < stars.length; i++) {
        var s = stars[i];
        ctx.fillStyle = Math.sin(t * 1.6 + s.p * 3) > 0.3 ? '#fff6d8' : '#8d849e';
        ctx.fillRect(s.x, s.y, 1, 1);
      }
      extra.forEach(function (s) {              // stars she taps into the sky
        var big = s.age < 0.6 ? 3 : Math.sin(t * 3 + s.x) > 0.4 ? 2 : 1;
        ctx.fillStyle = '#ffd35c';
        ctx.fillRect(s.x - big, s.y, big * 2 + 1, 1); ctx.fillRect(s.x, s.y - big, 1, big * 2 + 1);
        ctx.fillStyle = '#fff6d8'; ctx.fillRect(s.x, s.y, 1, 1);
      });
      G.snowBack(ctx);
      ctx.drawImage(bg.land, 0, 0);
      for (i = 0; i < 7; i++) {                  // chimney smoke
        var a = (t * 0.22 + i / 7) % 1;
        G.disc(ctx, Math.round(148 + Math.sin(a * 5 + i) * 4 + a * 10), Math.round(168 - a * 46), 1 + Math.round(a * 2), a < 0.5 ? '#8d849e' : '#5b4a6e');
      }
      G.glow(ctx, 114, 229, 8, 17, '#e89a62', 0.3);
      G.glow(ctx, 146, 229, 8, 17, '#e89a62', 0.3);
      pet.draw(ctx);
      var set = G.sprites();
      if (hugged) G.put(ctx, set.hug, 68, GROUND, 1);
      else G.put(ctx, age >= LEAN ? set.lean : set.apart, 68, GROUND + 1 - (Math.sin(t * 2) > 0.6 ? 1 : 0), 1);
      fire(ctx, 112, GROUND + 4);
      G.lamp(ctx, 45, GROUND - 7);              // the same lantern, set down
      G.drawBlobs(ctx, 151, GROUND + 4, met);
      for (i = 0; i < snow.length; i++) {
        var f = snow[i];
        var fx = Math.floor(((f.x + Math.sin(t * 0.8 + f.p) * 8) % G.W + G.W) % G.W);
        var fy = Math.floor((f.y + t * f.s) % 300);
        ctx.fillStyle = i % 3 ? '#d0dee8' : '#fff6d8';
        ctx.fillRect(fx, fy, i % 7 ? 1 : 2, i % 7 ? 1 : 2);
      }
      G.snowFront(ctx);
      // and the frog rolls home to sit by the fire
      if (met > 0) G.drawFrog(ctx, Math.max(146, 210 - met * 30), GROUND + 32, -1);
      note(ctx);
      if (this.done) replayIcon(ctx);
    },
    auto: function () {
      var input = { hold: false, tap: null, swipeUp: false };
      if (age < NOTE && gap > 1.6) { gap = 0; input.tap = { x: 20 + (G.time * 61) % 140, y: 30 + (G.time * 37) % 110 }; }
      return input;
    }
  });
})();
