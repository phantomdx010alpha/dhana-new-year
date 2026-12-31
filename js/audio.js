// Original music and sounds. Setting G.MUSIC_FILE (in story.js) plays that file
// instead of the built-in theme. Only use a file you have the right to publish.
(function () {
  if (!window.addEventListener) return;                 // headless test
  var AC = window.AudioContext || window.webkitAudioContext;
  var ac, out, echo, hiss, air, theme, file, level, useFile = false, step = 0, next = 0;
  var STEP = 60 / 70 / 2;                                // eighth notes at 70 bpm
  // Four bars each: bass root, chord, and an original melody (0 = rest).
  var SPARSE = { bass: [45, 40, 41, 38], chord: [[57, 60, 64], [55, 59, 64], [57, 60, 65], [57, 62, 65]],
    tune: [76,0,0,0,0,72,0,0, 71,0,0,0,0,0,0,0, 72,0,0,0,69,0,0,0, 69,0,0,0,0,0,0,0] };
  var WARM = { bass: [48, 45, 41, 43], chord: [[60, 64, 67], [57, 60, 64], [57, 60, 65], [59, 62, 67]],
    tune: [76,0,79,0,0,76,74,0, 72,0,0,0,76,0,0,0, 77,0,76,0,72,0,69,0, 74,0,0,71,0,0,0,0] };

  // The journey: an original walking theme.
  var ROAD = { bass: [43, 40, 48, 50], chord: [[55, 59, 62], [55, 59, 64], [55, 60, 64], [57, 62, 66]],
    tune: [74,0,71,0,74,0,79,0, 76,0,0,0,71,0,74,0, 72,0,76,0,79,0,76,0, 74,0,0,0,0,0,69,71] };

  // Under the arm: slow, high and close.
  var TENDER = { bass: [48, 45, 41, 43], chord: [[60, 64, 67], [57, 60, 64], [57, 60, 65], [55, 59, 62]],
    tune: [0,0,0,0,76,0,0,0, 72,0,0,0,0,0,0,0, 0,0,0,0,77,0,76,0, 74,0,0,0,0,0,0,0] };

  function tone(midi, at, len, type, vol, wet) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, at + len);
    o.connect(g); g.connect(out); if (wet) g.connect(echo);
    o.start(at); o.stop(at + len + 0.05);
  }
  function mood() {
    var s = G.state(), id = s.mode === 'scene' ? G.scenes[s.index].id : 's1';
    if (id === 's1' || id === 's2') return 'sparse';
    if (id === 'quiet') return 'tender';
    return id === 's4' ? 'road' : id === 'finale' ? 'full' : 'warm';
  }
  function play(at) {
    var i = step % 32, bar = i >> 3, k = i % 8;
    if (!theme || k === 0) theme = mood();               // change only between bars
    var m = theme, p = m === 'tender' ? TENDER : m === 'sparse' ? SPARSE : m === 'road' ? ROAD : WARM;
    // every second time round the tune is sung softly, so the loop tires less
    var again = Math.floor(step / 32) % 2;
    if (p.tune[i]) tone(p.tune[i], at, STEP * 3, again ? 'triangle' : 'square', again ? 0.08 : 0.045, true);
    if (k === 0) tone(p.bass[bar], at, STEP * 7, 'triangle', 0.16);
    if (m === 'sparse') { if (k === 4) tone(p.chord[bar][1], at, STEP * 3, 'triangle', 0.05, true); }
    else if (k % 2 === 0) tone(p.chord[bar][(k / 2) % 3], at, STEP * 2.5, 'triangle', 0.07, true);
    if (m === 'full') {
      if (k % 2) tone(p.chord[bar][k % 3] + 12, at, STEP * 1.5, 'square', 0.018, true);
      if (k === 4) tone(p.bass[bar] + 7, at, STEP * 3, 'triangle', 0.1);
    }
    step++;
  }
  function tick() {
    if (G.muted) out.gain.value = 0;           // the world dips during a transition
    else out.gain.setTargetAtTime(G.state().fading ? 0.5 : 0.8, ac.currentTime, 0.25);
    weather();
    if (file) {                                // the song sinks under the heartbeat
      file.muted = G.muted;
      if (level) level.gain.setTargetAtTime(G.hush ? 0.15 : 0.6, ac.currentTime, 0.6);
      else file.volume = G.hush ? 0.15 : 0.6;
    }
    if (useFile || G.hush || ac.state !== 'running') return;
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.3) { play(next); next += STEP; }
  }

  // One second of soft noise, reused for water, wind, fire and footsteps.
  function noise() {
    var b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0), seed = 5;
    for (var i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; }
    return b;
  }
  function stream(type, freq) {
    var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = hiss; src.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(out); src.start(0, Math.random());
    return g;
  }
  function puff(at, len, type, freq, vol, end) {
    var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = hiss; f.type = type; f.frequency.setValueAtTime(freq, at);
    if (end) f.frequency.exponentialRampToValueAtTime(end, at + len);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + Math.min(0.02, len / 3));
    g.gain.exponentialRampToValueAtTime(0.001, at + len);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(at, Math.random() * 0.4); src.stop(at + len + 0.02);
  }
  // Each scene may say how much water, wind and fire is around: scene.air().
  function weather() {
    var s = G.state(), sc = s.mode === 'scene' ? G.scenes[s.index] : null;
    var now = (sc && sc.air && sc.air()) || {}, t = ac.currentTime;
    var id = sc && sc.id;                                                  // crickets
    if (ac.state === 'running' && (id === 's2' || id === 's3') && Math.random() < 0.06)
      [0, 0.06, 0.12].forEach(function (d) { tone(108, t + d, 0.035, 'sine', 0.012); });
    air.water.gain.setTargetAtTime((now.water || 0) * 0.11, t, 0.4);
    air.wind.gain.setTargetAtTime((now.wind || 0) * (0.09 + 0.05 * Math.sin(t * 0.7)), t, 0.6);
    if (ac.state === 'running' && Math.random() < (now.fire || 0) * 0.5)   // crackle
      puff(t + Math.random() * 0.08, 0.02 + Math.random() * 0.03, 'highpass', 1800, 0.02 + Math.random() * 0.06);
  }

  // Phones only allow sound after a touch.
  function start() {
    if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume(); return; }
    if (!AC) return;
    ac = new AC(); ac.resume();
    out = ac.createGain(); out.connect(ac.destination);
    echo = ac.createDelay(1); echo.delayTime.value = STEP * 1.5;
    var soft = ac.createBiquadFilter(), back = ac.createGain();
    soft.type = 'lowpass'; soft.frequency.value = 1800; back.gain.value = 0.38;
    echo.connect(soft); soft.connect(back); back.connect(echo); soft.connect(out);
    hiss = noise();
    air = { water: stream('lowpass', 1400), wind: stream('bandpass', 420) };
    if (G.MUSIC_FILE) {                                  // optional licensed track
      useFile = true;
      file = new Audio(G.MUSIC_FILE); file.loop = true; file.volume = 0.6; file.muted = G.muted;
      if (location.protocol.indexOf('http') === 0) {     // iPhones ignore file.volume
        level = ac.createGain(); level.gain.value = 0.6; file.volume = 1;
        ac.createMediaElementSource(file).connect(level); level.connect(ac.destination);
      }
      var p = file.play();
      if (p) p.catch(function () { useFile = false; file = null; });
    }
    window.setInterval(tick, 80);
  }
  window.addEventListener('pointerup', start);
  window.addEventListener('touchend', start);
  document.addEventListener('visibilitychange', function () {
    if (!ac) return;
    if (document.hidden) { ac.suspend(); if (file) file.pause(); }
    else { ac.resume(); if (file) file.play().catch(function () {}); }
  });

  G.sfx = function (name) {
    if (!ac || G.muted || ac.state !== 'running') return;
    var t = ac.currentTime;
    if (name === 'tap') { tone(84, t, 0.12, 'square', 0.04); tone(91, t + 0.05, 0.15, 'square', 0.03, true); }
    if (name === 'chime') [72, 76, 79].forEach(function (n, i) { tone(n, t + i * 0.09, 0.5, 'triangle', 0.08, true); });
    if (name === 'beat') { tone(36, t, 0.16, 'sine', 0.5); tone(33, t + 0.2, 0.2, 'sine', 0.35); }
    if (name === 'step') puff(t, 0.07, 'lowpass', 700, 0.09);          // soft earth
    if (name === 'plank') { puff(t, 0.05, 'lowpass', 500, 0.08); tone(43, t, 0.09, 'triangle', 0.09); }
    if (name === 'crunch') puff(t, 0.11, 'bandpass', 2600, 0.07, 1200);  // snow
    if (name === 'roll') {                                               // the skateboard
      puff(t, 1.3, 'bandpass', 300, 0.1, 900);
      puff(t + 0.72, 0.06, 'highpass', 1500, 0.12);
    }
    if (name === 'line') { tone(79, t, 1.4, 'sine', 0.07, true); tone(84, t + 0.12, 1.6, 'sine', 0.05, true); }
    if (name === 'pop') { tone(60, t, 0.25, 'triangle', 0.07); tone(96, t + 0.04, 0.3, 'square', 0.015, true); }
  };
})();
