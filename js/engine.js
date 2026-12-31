// Loop, scenes, fades, autoplay, the two icons, touch cues and tap sparkles.
(function () {
  var W = 180, H = 320, STEP = 1 / 60, IDLE = 3, FADE = 0.55;
  G.W = W; G.H = H;
  G.scenes = [];          // order of registration is play order
  G.title = null;         // the start screen (not a scene: it always waits for a tap)
  G.autoplay = true;
  G.muted = false;
  G.time = 0;

  var mode = 'title';     // 'title' | 'scene'
  var index = 0, idle = 0, fade = null, sparks = [], driving = false;
  var LEAD = 0.5;         // the frog rolls in this long before the screen covers

  G.sfx = function () {};     // replaced by audio.js

  function empty() { return { hold: false, tap: null, swipeUp: false }; }

  // Icon hit boxes are bigger than the art so thumbs can find them.
  var ICONS = { auto: { x: 128, y: 2, w: 24, h: 24 }, mute: { x: 154, y: 2, w: 24, h: 24 } };
  G.hitIcon = function (x, y) {
    for (var k in ICONS) {
      var r = ICONS[k];
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return k;
    }
    return null;
  };
  G.pressIcon = function (k) {
    if (k === 'auto') { G.autoplay = !G.autoplay; idle = 0; }
    if (k === 'mute') G.muted = !G.muted;
  };

  function enter(i) {
    // From the start screen (or a replay) the film plays at once, with no wait.
    if (mode === 'title' || i === 0) idle = IDLE;
    G.hush = false; mode = 'scene'; index = i; sparks = [];
    var s = G.scenes[i];
    s.done = false;
    G.sfx('chime');
    s.enter();
  }
  function fadeTo(i) { from = null; fade = { t: -LEAD, to: i, switched: false }; G.sfx('roll'); }

  function burst(x, y) {
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      sparks.push({ x: x, y: y, vx: Math.cos(a) * 34, vy: Math.sin(a) * 34 - 8, t: 0 });
    }
    G.sfx('tap');
  }

  G.step = function (input, dt) {
    G.time += dt;
    for (var i = sparks.length - 1; i >= 0; i--) {
      var p = sparks[i];
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt;
      if (p.t > 0.45) sparks.splice(i, 1);
    }

    if (fade) {
      fade.t += dt;
      if (!fade.switched && fade.t >= FADE) { from = light(); fade.switched = true; enter(fade.to); }
      if (fade.t >= FADE * 2) fade = null;
    }

    if (input.tap) burst(input.tap.x, input.tap.y);

    if (mode === 'title') {
      G.title.update(dt);
      if (input.tap && !fade) fadeTo(0);
      return;
    }

    var scene = G.scenes[index];
    var touched = input.hold || input.tap || input.swipeUp || input.touched;
    idle = touched ? 0 : idle + dt;
    driving = G.autoplay && idle >= IDLE && !scene.done;

    if (fade) { scene.update(dt, empty()); return; }

    if (scene.done) {
      if (index < G.scenes.length - 1) { fadeTo(index + 1); scene.update(dt, empty()); return; }
      // The end stays alive. Only the replay icon starts over.
      if (input.tap && scene.again && scene.again(input.tap.x, input.tap.y)) fadeTo(0);
      scene.update(dt, input);
      return;
    }
    scene.update(dt, driving ? scene.auto(dt) : input);
  };

  // A soft breathing light with a ring spreading from it: "touch here".
  G.cue = function (ctx, x, y, r, color) {
    var a = (G.time % 1.8) / 1.8, breathe = 0.5 + 0.5 * Math.sin(G.time * Math.PI * 2 / 1.8);
    G.glow(ctx, x, y, 2, Math.round(r + breathe * 3), color || '#ffd35c', 0.28 + 0.22 * breathe);
    ctx.fillStyle = a < 0.45 ? '#fff6d8' : '#ffd35c';
    var d = 3 + a * (r + 5), n = Math.round(d * 5);
    for (var i = 0; i < n; i++) {
      if (a > 0.6 && i % 2) continue;             // the ring thins as it fades
      if (a > 0.82 && i % 4) continue;
      var t = i / n * Math.PI * 2;
      ctx.fillRect(Math.round(x + Math.cos(t) * d), Math.round(y + Math.sin(t) * d), 1, 1);
    }
  };

  // Glowing footprints showing the way, lighting up one after another from
  // `from` towards `to`. height(x) gives the ground under each print.
  G.trail = function (ctx, from, to, height) {
    return;                                     // footprints turned off
    var dir = to > from ? 1 : -1, gap = 15, n = Math.floor(Math.abs(to - from) / gap);
    for (var i = 0; i < n; i++) {
      var x = Math.round(from + dir * i * gap), y = Math.round(height(x)) + (i % 2 ? 4 : 0);
      var lit = ((G.time * 4 - i) % 6 + 6) % 6 < 2;
      if (lit) G.glow(ctx, x, y + 1, 2, 7, '#ffd35c', 0.4);
      ctx.fillStyle = lit ? '#fff6d8' : '#d5b274';
      for (var j = 0; j < SOLE.length; j++)       // heel, arch, then the toes
        for (var k = 0; k < SOLE[j].length; k++)
          if (SOLE[j][k] === '#') ctx.fillRect(x + dir * (k - 4), y + j, 1, 1);
    }
  };
  var SOLE = ['.##.####.', '###.#####', '.##.####.'];

  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  G.bayer = function (x, y) { return BAYER[(y & 3) * 4 + (x & 3)] / 16; };

  // Transitions close down onto the lantern and open again from the next one,
  // so its light carries across the cut.
  var LIGHTS = { title: [93, 236], s1: [126, 237], s2: [126, 237], s3: [126, 257], s4: [128, 256], quiet: [158, 289], finale: [45, 263] };
  var from = null;
  function light() {
    var p = LIGHTS[mode === 'title' ? 'title' : G.scenes[index].id] || [90, 200];
    return mode !== 'title' && G.onScreen ? G.onScreen(p[0], p[1]) : { x: p[0], y: p[1] };
  }
  function iris(ctx, t) {
    var amount = t < FADE ? t / FADE : 2 - t / FADE, c = light();
    var k = Math.min(1, amount / 0.88), r = 370 * (1 - k) * (1 - k * 0.5);
    if (from && amount > 0.88) {                  // the light glides to its new place
      var g = Math.max(0, Math.min(1, (t / FADE - 0.88) / 0.24));
      c = { x: from.x + (c.x - from.x) * g, y: from.y + (c.y - from.y) * g };
    }
    var cx = Math.round(c.x), cy = Math.round(c.y);
    ctx.fillStyle = '#0f1026';
    for (var y = 0; y < H; y++) {
      var d = r * r - (y - cy) * (y - cy), half = d > 0 ? Math.round(Math.sqrt(d)) : 0;
      if (!half) { ctx.fillRect(0, y, W, 1); continue; }
      var a = Math.max(0, cx - half), b = Math.min(W, cx + half);
      if (a > 0) ctx.fillRect(0, y, a, 1);
      if (b < W) ctx.fillRect(b, y, W - b, 1);
      for (var i = 0; i < 6; i++) {                // soft dithered rim
        if (G.bayer(a + i, y) > i / 6) ctx.fillRect(a + i, y, 1, 1);
        if (G.bayer(b - 1 - i, y) > i / 6) ctx.fillRect(b - 1 - i, y, 1, 1);
      }
    }
    if (amount > 0.7) {
      G.glow(ctx, cx, cy, 1, 9, '#ffb05c', 0.6);
      ctx.fillStyle = '#fff6d8'; ctx.fillRect(cx - 1, cy - 1, 3, 3);
    }
  }

  var ART = {
    play: ['#......', '###....', '#####..', '#######', '#####..', '###....', '#......'],
    speaker: ['...#...', '..##...', '####...', '####...', '####...', '..##...', '...#...'],
    waves: ['#..', '.#.', '#.#', '#.#', '#.#', '.#.', '#..'],
    cross: ['...', '#.#', '.#.', '#.#', '...', '...', '...']
  };
  function blit(ctx, rows, x, y, color) {
    ctx.fillStyle = color;
    for (var j = 0; j < rows.length; j++)
      for (var i = 0; i < rows[j].length; i++)
        if (rows[j][i] === '#') ctx.fillRect(x + i, y + j, 1, 1);
  }
  function chip(ctx, r, lit) {
    var x = r.x + 3, y = r.y + 4;
    ctx.fillStyle = lit ? '#f3e6b8' : '#4a4a7a';
    ctx.fillRect(x + 1, y, 16, 17); ctx.fillRect(x, y + 1, 18, 15);
    ctx.fillStyle = '#1b1c3a';
    ctx.fillRect(x + 1, y + 1, 16, 15);
  }
  function drawIcons(ctx) {
    var a = ICONS.auto, m = ICONS.mute;
    chip(ctx, a, driving && mode === 'scene' && (G.time % 1.2) < 0.8);
    blit(ctx, ART.play, a.x + 9, a.y + 9, G.autoplay ? '#f3e6b8' : '#5c5c8a');
    if (!G.autoplay) { ctx.fillStyle = '#e85a4f'; for (var i = 0; i < 10; i++) ctx.fillRect(a.x + 7 + i, a.y + 17 - i, 1, 1); }
    chip(ctx, m, false);
    blit(ctx, ART.speaker, m.x + 6, m.y + 9, G.muted ? '#5c5c8a' : '#f3e6b8');
    blit(ctx, G.muted ? ART.cross : ART.waves, m.x + 14, m.y + 9, G.muted ? '#e85a4f' : '#f3e6b8');
  }

  G.render = function (ctx) {
    if (mode === 'title') G.title.draw(ctx);
    else G.scenes[index].draw(ctx);
    for (var i = 0; i < sparks.length; i++) {
      var p = sparks[i], x = Math.round(p.x), y = Math.round(p.y);
      ctx.fillStyle = p.t < 0.2 ? '#fff6d8' : '#f7a8b8';
      ctx.fillRect(x, y, 1, 1);
      if (p.t < 0.2) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
    }
    if (fade) {
      if (fade.t > 0) iris(ctx, fade.t);
      var roll = (fade.t + LEAD) / (LEAD + FADE * 2);
      var fx = -24 + roll * (W + 48), ollie = Math.max(0, 1 - Math.pow((roll - 0.62) / 0.14, 2)) * 16;
      for (var d = 0; d < 14; d++) {              // sparkle trail
        var age = (d + (G.time * 14) % 1) / 14;
        ctx.fillStyle = d % 3 ? '#f4c6cd' : '#ffd35c';
        if (d % 2 || age < 0.5) ctx.fillRect(Math.round(fx - 20 - d * 5), Math.round(272 + Math.sin(d * 2.4 + G.time * 6) * (2 + d * 0.6)), age < 0.4 ? 2 : 1, 1);
      }
      G.drawFrog(ctx, fx, Math.round(271 - ollie), 1);
    }
    drawIcons(ctx);
  };

  // Read-only view for tools/check.mjs.
  G.state = function () { return { mode: mode, index: index, driving: driving, fading: !!fade, idle: idle }; };
  G.jump = function (i) { fade = null; enter(i); };

  // Whole device pixels when that costs little size, so art pixels stay even.
  function fit(canvas) {
    var box = canvas.parentNode, dpr = window.devicePixelRatio || 1;
    var best = Math.min(box.clientWidth / W, box.clientHeight / H);
    var whole = Math.floor(best * dpr) / dpr;
    var scale = whole >= best * 0.92 ? whole : best;
    canvas.style.width = (W * scale) + 'px';
    canvas.style.height = (H * scale) + 'px';
  }

  G.boot = function () {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    function resize() { fit(canvas); }
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
    resize();
    G.input.attach(canvas);

    // Dev only: ?scene=walk jumps straight to a scene.
    var want = /[?&]scene=([\w-]+)/.exec(window.location.search);
    if (want) for (var i = 0; i < G.scenes.length; i++) if (G.scenes[i].id === want[1]) enter(i);

    var last = null, acc = 0;
    function frame(now) {
      if (last !== null) acc += Math.min((now - last) / 1000, 0.25);
      last = now;
      while (acc >= STEP) { G.step(G.input.read(), STEP); acc -= STEP; }
      G.render(ctx);
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  };
})();