// Start screen: names, the two of them by a lantern, and a tap to begin.
(function () {
  var GROUND = 262, big = null, pet = null, t = 0;

  function words(text, color, shade) {
    var c = document.createElement('canvas');
    c.width = G.textWidth(text) + 2; c.height = 11;
    var x = c.getContext('2d');
    G.drawText(x, text, 1, 2, shade);
    G.drawText(x, text, 0, 1, color);
    return c;
  }
  function centred(ctx, text, y, color) {
    var x = Math.round((G.W - G.textWidth(text)) / 2);
    G.drawText(ctx, text, x + 1, y + 1, '#14142c');
    G.drawText(ctx, text, x, y, color);
  }

  // lit: 0 = only an ember, 1 = burning (the default).
  G.lantern = function (ctx, x, y, lit) {
    if (lit === undefined) lit = 1;
    var flick = Math.sin(G.time * 7) + Math.sin(G.time * 13);
    if (lit > 0) {
      G.glow(ctx, x, y - 26, 5, Math.round(10 + 14 * lit) + (flick > 0.8 ? 1 : 0), '#e89a62', 0.42 * lit);
      G.glow(ctx, x, y - 26, 4, 12, '#ffd35c', 0.5 * lit);
    }
    ctx.fillStyle = '#1a1430'; ctx.fillRect(x - 1, y - 20, 3, 21); ctx.fillRect(x - 5, y - 32, 11, 13);
    ctx.fillStyle = '#5b4a6e'; ctx.fillRect(x, y - 19, 1, 19); ctx.fillRect(x - 4, y - 34, 9, 2); ctx.fillRect(x - 1, y - 36, 3, 2);
    if (lit < 0.5) {
      ctx.fillStyle = '#3b3155'; ctx.fillRect(x - 4, y - 31, 9, 11);
      ctx.fillStyle = flick > 0 ? '#b97455' : '#8f4f45'; ctx.fillRect(x - 1, y - 23, 3, 2);
    } else {
      ctx.fillStyle = '#ffb05c'; ctx.fillRect(x - 4, y - 31, 9, 11);
      ctx.fillStyle = '#ffd35c'; ctx.fillRect(x - 3, y - 29, 7, 8);
      ctx.fillStyle = '#fff6d8'; ctx.fillRect(x - 1, y - 27 + (flick > 0 ? 0 : 1), 3, 4);
    }
    ctx.fillStyle = '#1a1430'; ctx.fillRect(x, y - 31, 1, 2);
  };

  // A sagging string of small warm bulbs.
  G.fairyLights = function (ctx, y, sag) {
    for (var x = 0; x < G.W; x++) {
      var drop = Math.round(Math.sin((x % 60) / 60 * Math.PI) * sag);
      ctx.fillStyle = '#3b3155'; ctx.fillRect(x, y + drop, 1, 1);
      if (x % 12 === 6) {
        var lit = Math.sin(G.time * 2 + x) > -0.6;
        if (lit) G.glow(ctx, x, y + drop + 2, 1, 4, '#e89a62', 0.5);
        ctx.fillStyle = lit ? '#fff6d8' : '#b97455';
        ctx.fillRect(x, y + drop + 1, 1, 2);
        ctx.fillStyle = lit ? '#ffd35c' : '#8f4f45';
        ctx.fillRect(x - 1, y + drop + 2, 3, 1);
      }
    }
  };

  G.title = {
    update: function (dt) { t += dt; },
    draw: function (ctx) {
      if (!big) {
        big = words(G.NAMES.him + ' & ' + G.NAMES.her, '#fff6d8', '#84507f');
        pet = G.follower(64);
        pet.x = 33;
      }
      G.backdrop(ctx, 0);
      G.fairyLights(ctx, 4 + 26, 10);
      ctx.drawImage(big, Math.round(G.W / 2 - big.width), 110, big.width * 2, big.height * 2);
      centred(ctx, 'a new year postcard', 138, '#f4c6cd');
      centred(ctx, G.YEAR, 151, '#ffd35c');
      G.lantern(ctx, 93, GROUND);
      G.drawPerson(ctx, 'her', 66, GROUND, 1, 'stand');
      G.drawPerson(ctx, 'him', 121, GROUND, -1, 'stand');
      pet.draw(ctx, 0, GROUND + 1);
      G.foreground(ctx, 0);
      G.cue(ctx, 90, 294, 10);
    }
  };
})();
