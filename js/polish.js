// Added on top of the finished scenes: overhanging branches so the sky is not
// empty, and a slow push in to 2x for the moments that matter.
(function () {
  var off = null, shot = null, last = 0;

  // A thick pine bough: a tapering branch with dense hanging needle clumps.
  function bough(ctx, x0, y0, dir, len, seed) {
    var t = G.time, i, j;
    function at(i) { return y0 + Math.round(i * i / (len * 5) + Math.sin(t * 0.8 + seed) * i / len * 2); }
    for (var layer = 0; layer < 2; layer++) {
      for (i = layer * 3; i < len; i += 5) {
        var x = x0 + dir * i, y = at(i) - layer * 2;
        var tall = Math.round((16 - layer * 4) * (1 - i / len * 0.6)) + (i * 7 + seed) % 4;
        for (j = 0; j < tall; j++) {
          var w = Math.round((tall - j) * 0.45);
          ctx.fillStyle = layer ? (j < 3 ? '#3d7363' : '#2a5150') : '#141a2e';
          ctx.fillRect(x - w + dir * Math.floor(j / 3), y - 2 + j, w * 2 + 1, 1);
        }
      }
    }
    for (i = 0; i < len; i++) {
      ctx.fillStyle = '#1a1430';
      ctx.fillRect(x0 + dir * i, at(i) - 2, 1, Math.max(1, Math.round(5 * (1 - i / len))));
    }
  }

  function lamp(ctx, x, y, length, seed, lit) {
    var sway = Math.round(Math.sin(G.time * 1.2 + seed) * 2);
    for (var j = 0; j < length; j++) {
      ctx.fillStyle = '#141a2e';
      ctx.fillRect(x + Math.round(sway * j / length), y + j, 1, 1);
    }
    var lx = x + sway, ly = y + length;
    G.glow(ctx, lx, ly + 3, 2, lit ? 13 : 8, '#ffb05c', lit ? 0.5 : 0.22);
    ctx.fillStyle = '#141a2e'; ctx.fillRect(lx - 2, ly, 5, 6);
    ctx.fillStyle = lit ? '#ffd35c' : '#b97455'; ctx.fillRect(lx - 1, ly + 1, 3, 4);
  }

  function canopy(ctx, lit) {
    lamp(ctx, 70, 14, 34, 1, lit); lamp(ctx, 140, 34, 40, 3, lit);
    bough(ctx, 0, 6, 1, 100, 1); bough(ctx, 0, 40, 1, 40, 4);
    bough(ctx, 180, 30, -1, 68, 2);
    for (var i = 0; i < 9; i++) {
      var y = Math.floor((i * 37 + G.time * (9 + i % 3 * 4)) % 200) + 20;
      var x = Math.floor(((i * 53 + Math.sin(G.time + i) * 10) % 180 + 180) % 180);
      ctx.fillStyle = lit ? '#b97455' : '#4b6670';
      ctx.fillRect(x, y, 2, 1); ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }

  var push = 0, aim = null;
  // Where a point of the current scene really is on screen, close-up included.
  G.onScreen = function (x, y) {
    if (!aim || push <= 0) return { x: x, y: y };
    var k = 1 + push, px = (x - aim.x * push) * k, py = (y - aim.y * push) * k;
    if (px < 0 || px > G.W || py < 0 || py > G.H) return { x: 90, y: 200 };
    return { x: px, y: py };
  };

  G.scenes.forEach(function (scene) {
    var forest = scene.id === 's1' || scene.id === 's2' || scene.id === 's3';
    var draw = scene.draw;
    scene.draw = function (ctx) {
      var f = scene.focus ? scene.focus() : null;
      var dt = Math.min(0.1, Math.max(0, G.time - last)); last = G.time;
      if (shot !== scene) { shot = scene; push = 0; aim = null; }
      if (f) aim = { x: Math.max(0, Math.min(G.W / 2, f.x - G.W / 4)), y: Math.max(0, Math.min(G.H / 2, f.y - 100)) };
      push = Math.max(0, Math.min(1, push + (f ? dt : -dt) / 1.4));
      var lit = scene.id === 's3' || (scene.id === 's2' && !!f);
      var e = push * push * (3 - 2 * push);
      if (!e) {
        draw.call(scene, ctx);
        if (forest) canopy(ctx, lit);
        return;
      }
      if (!off) { off = document.createElement('canvas'); off.width = G.W; off.height = G.H; }
      var o = off.getContext('2d');
      draw.call(scene, o);
      if (forest) canopy(o, lit);
      var w = Math.round(G.W / (1 + e)), h = Math.round(G.H / (1 + e));
      ctx.drawImage(off, Math.round(aim.x * e), Math.round(aim.y * e), w, h, 0, 0, G.W, G.H);
    };
  });
})();
