// s3: days by a lake. Each firefly lit brings more colour and turns the season.
(function () {
  var SHORE = 256, TOP = 214, FULL = 9, GROUND = 262;
  var SEASONS = [
    { leaf: ['#cf8fa9', '#f4c6cd', '#fde5e2'], fall: '#f4c6cd' },     // blossom
    { leaf: ['#2a5150', '#3d7363', '#62a07a'], fall: '#b5db87' },     // summer
    { leaf: ['#8c3f52', '#b97455', '#ffb05c'], fall: '#ffb05c' }      // autumn
  ];
  var lit, flies, rings, radius, together, since, full, gap, pet, his;

  // With every season he has shuffled a little closer.
  function seat() { return 104 - 5 * Math.min(3, Math.floor(lit / 3)); }

  function open() { return lit < FULL; }

  function light(x, y) {
    if (!open()) return;
    lit++;
    flies.push({ x: x, y: y, p: lit * 1.7 });
    rings.push({ x: x, t: 0 });
    pet.startle(); G.sfx('pop');
  }

  function season() { return SEASONS[Math.min(2, Math.floor(lit / 3))]; }

  // The stretch of row y that has its colour back.
  function span(y) {
    var dy = y - 244;
    if (Math.abs(dy) >= radius) return [0, 0];
    var half = Math.sqrt(radius * radius - dy * dy);
    return [Math.max(0, Math.round(77 - half)), Math.min(G.W, Math.round(77 + half))];
  }

  function water(ctx) {
    var t = G.time, y, i;
    for (y = TOP; y < SHORE - 2; y++) {
      var deep = (y - TOP) / (SHORE - TOP), c = span(y);
      ctx.fillStyle = deep < 0.4 ? '#60757c' : '#3b4d58';
      ctx.fillRect(0, y, G.W, 1);
      if (c[1] > c[0]) {
        ctx.fillStyle = deep < 0.15 ? '#84507f' : deep < 0.45 ? '#544079' : deep < 0.75 ? '#343169' : '#222552';
        ctx.fillRect(c[0], y, c[1] - c[0], 1);
      }
      // moon on the water, broken by ripples
      if (y % 3 === 0) {
        var wob = Math.round(Math.sin(t * 1.5 + y) * 3), w = 3 + Math.round((y - TOP) / 6);
        ctx.fillStyle = 40 >= c[0] && 40 < c[1] ? '#f3e6b8' : '#b9c6c4';
        ctx.fillRect(40 - w + wob, y, w * 2, 1);
      }
      if (y % 7 === 2) {
        ctx.fillStyle = '#94a6a8';
        for (i = 0; i < 3; i++) ctx.fillRect(Math.floor((i * 67 + y * 13 + t * 5) % G.W), y, 5, 1);
      }
    }
    // the mountains, upside down and broken by the water
    [[30, 34], [105, 20], [168, 40]].forEach(function (p) {
      for (var j = 2; j < p[1]; j += 3) {
        var half = Math.round((p[1] - j) * 0.7), x = Math.round(p[0] + (G.camera || 0) * 0.9 + Math.sin(t * 1.4 + j) * 2);
        ctx.fillStyle = j > p[1] - 12 ? '#94a6a8' : '#4a4a86';
        ctx.fillRect(x - half, TOP + j, half * 2, 1);
      }
    });
    for (i = 0; i < flies.length; i++) {         // reflections
      var f = flies[i], ry = SHORE - 8 - Math.floor((SHORE - f.y) * 0.12);
      ctx.fillStyle = '#ffd35c';
      ctx.fillRect(Math.round(f.x + Math.sin(t * 3 + f.p) * 2) - 1, Math.max(TOP + 2, ry), 3, 1);
    }
    for (i = 0; i < rings.length; i++) {         // rings on still water
      var r = rings[i], rad = 3 + r.t * 16;
      ctx.fillStyle = r.t < 0.8 ? '#fde5e2' : '#8d849e';
      for (var a = 0; a < 28; a++) {
        var px = Math.round(r.x + Math.cos(a / 28 * Math.PI * 2) * rad);
        var py = Math.round(236 + Math.sin(a / 28 * Math.PI * 2) * rad * 0.3);
        if (py > TOP && py < SHORE - 2) ctx.fillRect(px, py, 1, 1);
      }
    }
    ctx.fillStyle = '#1a1430'; ctx.fillRect(0, SHORE - 2, G.W, 1);
  }

  function tree(ctx) {
    var s = season(), t = G.time, i;
    ctx.fillStyle = '#1a1430'; ctx.fillRect(167, 176, 7, 82); ctx.fillRect(158, 190, 10, 3); ctx.fillRect(150, 185, 9, 3);
    ctx.fillStyle = '#6b4a60'; ctx.fillRect(168, 178, 2, 78);
    var blobs = [[170, 162, 22], [146, 172, 15], [160, 148, 16], [128, 170, 9]];
    for (i = 0; i < blobs.length; i++) G.disc(ctx, blobs[i][0], blobs[i][1], blobs[i][2], s.leaf[0]);
    for (i = 0; i < blobs.length; i++) G.disc(ctx, blobs[i][0] - 3, blobs[i][1] - 4, Math.round(blobs[i][2] * 0.68), s.leaf[1]);
    ctx.fillStyle = s.leaf[2];
    for (i = 0; i < 70; i++) {
      var b = blobs[i % 4], a = i * 2.4, d = b[2] * ((i * 37 % 100) / 100);
      ctx.fillRect(Math.round(b[0] - 3 + Math.cos(a) * d), Math.round(b[1] - 5 + Math.sin(a) * d * 0.8), 2, 1);
    }
    ctx.fillStyle = s.fall;
    for (i = 0; i < 12; i++) {
      var y = Math.floor((i * 41 + t * (10 + i % 4 * 3)) % 110) + 150;
      var x = Math.floor(((i * 29 - t * 6 + Math.sin(t + i) * 8) % G.W + G.W) % G.W);
      ctx.fillRect(x, y, 2, 1); ctx.fillRect(x + (Math.sin(t * 5 + i) > 0 ? 1 : 0), y + 1, 1, 1);
    }
  }

  G.scenes.push({
    id: 's3',
    done: false,
    focus: function () { return together && since > 0.8 ? { x: 58, y: 246 } : null; },
    enter: function () {
      lit = 0; flies = []; rings = []; radius = 80; together = false; since = 0; full = 0; gap = 0; his = 104;
      pet = G.companion(28);
    },
    claims: function (x, y) { return open() && y < 266; },
    update: function (dt, input) {
      gap += dt;
      if (input.tap && this.claims(input.tap.x, input.tap.y)) light(input.tap.x, input.tap.y);
      var want = 80 + 240 * lit / FULL;
      radius += (want - radius) * Math.min(1, dt * 2);
      for (var i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t > 1.4) rings.splice(i, 1); }
      pet.update(dt, 90);
      his += Math.max(-9 * dt, Math.min(0, seat() - his));
      if (lit >= FULL) full += dt;                  // a breath in full colour first
      if (full > 1.5 && !together) { together = true; G.sfx('chime'); }
      if (together) since += dt;
      if (since > 5) this.done = true;
    },
    air: function () { return { water: 0.12 }; },
    draw: function (ctx) {
      var colour = { x: 77, y: 244, r: radius }, t = G.time;
      G.backdrop(ctx, 0, 'mist', colour);
      water(ctx);
      tree(ctx);
      if (lit >= FULL) G.fairyLights(ctx, 176, 9);
      pet.draw(ctx);
      G.lamp(ctx, 126, GROUND - 11);           // carried here from the forest
      if (together) {
        G.put(ctx, G.sprites().hug, 80, GROUND, 1);
      } else {
        G.drawPerson(ctx, 'her', 66, GROUND, 1, 'sit');
        var hop = his - seat() > 0.3 && Math.sin(G.time * 12) > 0 ? 1 : 0;
        G.drawPerson(ctx, 'him', his, GROUND - hop, -1, 'sit');
      }
      for (var i = 0; i < flies.length; i++) {
        var f = flies[i];
        var x = Math.round(f.x + Math.sin(t * 0.9 + f.p) * 7), y = Math.round(f.y + Math.cos(t * 1.3 + f.p) * 5);
        G.glow(ctx, x, y, 1, 6, '#ffd35c', 0.4);
        ctx.fillStyle = '#fff6d8'; ctx.fillRect(x, y, 2, 2);
      }
      G.foreground(ctx, 0, 'mist', colour);
      // one unlit firefly waits to be tapped
      if (open()) {
        var wx = Math.round(90 + Math.sin(lit * 2.3) * 55), wy = Math.round(150 + Math.cos(lit * 1.9) * 40);
        G.cue(ctx, wx, wy, 9);
        ctx.fillStyle = '#fff6d8'; ctx.fillRect(wx - 1, wy - 1, 2, 2);
      }
    },
    auto: function () {
      var input = { hold: false, tap: null, swipeUp: false };
      if (open() && gap > 1.4) {
        gap = 0;
        input.tap = { x: 90 + Math.sin(lit * 2.3) * 55, y: 150 + Math.cos(lit * 1.9) * 40 };
      }
      return input;
    }
  });

  G.deepen(G.scenes[G.scenes.length - 1], function () { return lit >= 3 ? 'night' : 'mist'; },
    function () { return Math.sin(G.time * 0.3) * 7 + lit - 4; }, true);
})();
