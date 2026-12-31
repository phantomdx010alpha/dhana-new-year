// The story scenes, in play order.
(function () {
  var HER_X = 62, HER_Y = 261, HIM_Y = 273, LAMP_X = 126, LAMP_Y = 263, PET_X = 30;

  function none() { return { hold: false, tap: null, swipeUp: false }; }

  // The creature sits by her: it turns to watch him and hops when startled.
  function companion(at, ground) {
    var home = at === undefined ? PET_X : at, floor = ground || HER_Y - 1;
    var pet = G.follower(home);
    pet.x = home;
    var hopping = 0;
    return {
      startle: function () { hopping = Math.PI * 2; },
      update: function (dt, watch) {
        pet.face = watch < home ? -1 : 1;
        hopping = Math.max(0, hopping - dt * 11);
        pet.hop = hopping;
      },
      draw: function (ctx) { pet.draw(ctx, 0, floor); }
    };
  }

  function nearLamp(x, y) { return Math.abs(x - LAMP_X) < 20 && y > LAMP_Y - 56 && y < LAMP_Y + 10; }

  // A footfall each time the walk cycle plants a foot.
  G.footfall = function (before, after, kind) {
    if (Math.floor(before / 12) !== Math.floor(after / 12)) G.sfx(kind || 'step');
  };

  G.companion = companion;

  // ---- s1: she sits in the mist; he hurries past ----
  (function () {
    var SPEED = 34, GONE = 196;
    var him, lit, walking, pet, passed, after, wish;

    // A small light leaves her, follows him a way, then comes back.
    function light() {
      var k = Math.sin(Math.min(1, wish / 5) * Math.PI);
      return { x: HER_X + 12 + 88 * k, y: 232 - 14 * k };
    }

    G.scenes.push({
      id: 's1',
      done: false,
      enter: function () {
        him = -14; lit = 0; walking = false; passed = false; after = 0; wish = 0;
        pet = companion();
      },
      claims: function (x, y) { return lit === 0 && nearLamp(x, y); },
      update: function (dt, input) {
        if (input.tap && this.claims(input.tap.x, input.tap.y)) { lit = 0.01; G.sfx('pop'); }
        if (lit > 0) lit = Math.min(1, lit + dt * 2.5);
        walking = input.hold && him < GONE;
        if (walking) { G.footfall(him, Math.min(GONE, him + SPEED * dt)); him = Math.min(GONE, him + SPEED * dt); }
        if (!passed && him > PET_X + 8) { passed = true; pet.startle(); }
        pet.update(dt, him);
        if (him > HER_X + 20) wish += dt;
        if (him >= GONE && lit >= 1) after += dt;      // she is left by the lantern
        if (after > 4) this.done = true;
      },
      draw: function (ctx) {
        G.backdrop(ctx, 0, 'mist');
        G.lantern(ctx, LAMP_X, LAMP_Y, lit);
        pet.draw(ctx);
        G.puddle(ctx, LAMP_X, LAMP_Y + 3, lit);
        // she turns to watch him come, and pass
        G.drawPerson(ctx, 'her', HER_X, HER_Y, him > 6 && him < HER_X ? -1 : 1, 'sit');
        if (wish > 0) { var w = light(); G.wisp(ctx, w.x, w.y); }
        if (him < GONE - 40) G.trail(ctx, Math.max(8, him + 16), GONE - 14, function () { return HIM_Y - 1; });
        if (him < GONE) G.drawPerson(ctx, 'him', him, HIM_Y, 1, walking ? 'walk' : 'stand', him);
        G.foreground(ctx, 0, 'mist');
        G.rain(ctx, after > 1 ? Math.max(0.35, 1 - (after - 1) / 4) : 1);
        if (lit === 0) G.cue(ctx, LAMP_X, LAMP_Y - 26, 11);
      },
      air: function () { return { water: 0.07 }; },
      auto: function () {
        var input = none();
        input.hold = him < GONE;
        if (lit === 0 && him > 70) input.tap = { x: LAMP_X, y: LAMP_Y - 26 };
        return input;
      }
    });
    G.deepen(G.scenes[G.scenes.length - 1], function () { return 'mist'; },
      function () { return (Math.min(160, him) - 70) * 0.16; });
  })();

  // ---- s2: later, the same place; he comes back and sits ----
  (function () {
    var SPEED = 22, SEAT = 88, REACH = 80, BLOOM_TIME = 4;
    var him, walking, seated, since, pet, waited, glide;
    var PAUSE = 124, WAIT = 1.6;   // this time he stops at the lantern

    function bloom() {
      if (!seated) return null;
      var k = Math.min(1, since / BLOOM_TIME);
      return { x: (HER_X + SEAT) / 2, y: 244, r: REACH * k * (2 - k) };
    }

    G.scenes.push({
      id: 's2',
      done: false,
      focus: function () { return seated && since > 1.2 ? { x: 56, y: 246 } : null; },
      enter: function () {
        him = 196; walking = false; seated = false; since = 0; waited = 0; glide = { x: HER_X + 12, y: 232 };
        pet = companion();
      },
      update: function (dt, input) {
        var stopped = him <= PAUSE && waited < WAIT;
        if (stopped) waited += dt;
        walking = !seated && !stopped && input.hold;
        // her light goes out to meet him, then rises between them
        var to = seated ? { x: (HER_X + SEAT) / 2, y: 222 } : waited > 0 ? { x: him - 12, y: 230 } : { x: HER_X + 12, y: 232 };
        glide.x += (to.x - glide.x) * Math.min(1, dt * 1.8);
        glide.y += (to.y - glide.y) * Math.min(1, dt * 1.8);
        if (walking) { G.footfall(him, Math.max(SEAT, him - SPEED * dt)); him = Math.max(SEAT, him - SPEED * dt); }
        if (!seated && him <= SEAT) {
          seated = true; walking = false; pet.startle(); G.sfx('chime');
        }
        if (seated) since += dt;
        pet.update(dt, him);
        if (seated && since > BLOOM_TIME + 3) this.done = true;
      },
      draw: function (ctx) {
        var colour = bloom();
        G.backdrop(ctx, 0, 'mist', colour);
        G.lantern(ctx, LAMP_X, LAMP_Y, 1);
        G.puddle(ctx, LAMP_X, LAMP_Y + 3, 1);
        if (waited > 0 && waited < WAIT) G.glow(ctx, LAMP_X, LAMP_Y - 26, 8, 34, '#ffd35c', 0.3 * Math.sin(waited / WAIT * Math.PI));
        pet.draw(ctx);
        G.drawPerson(ctx, 'her', HER_X, HER_Y, 1, 'sit');
        if (!seated) G.trail(ctx, Math.min(him - 16, 170), SEAT, function (x) { return Math.min(HIM_Y, HER_Y + Math.round((x - SEAT) / 2)) - 1; });
        if (seated) G.drawPerson(ctx, 'him', SEAT, HER_Y, -1, 'sit');
        else G.drawPerson(ctx, 'him', him, Math.min(HIM_Y, HER_Y + Math.round((him - SEAT) / 2)), -1, walking ? 'walk' : 'stand', 196 - him);
        G.foreground(ctx, 0, 'mist', colour);
        G.wisp(ctx, glide.x, glide.y);
        G.rain(ctx, seated ? 0 : Math.max(0, 0.45 - (196 - him) / 160));   // it stops as he arrives
      },
      auto: function () {
        var input = none();
        input.hold = !seated;
        return input;
      }
    });
    G.deepen(G.scenes[G.scenes.length - 1], function () { return seated ? 'night' : 'mist'; },
      function () { return (Math.min(160, him) - 90) * 0.16; });
  })();
})();
