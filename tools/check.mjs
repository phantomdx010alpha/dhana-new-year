// Headless test: node tools/check.mjs
// Loads the scripts listed in index.html with a stubbed canvas and plays them.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
const DT = 1 / 60;
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) failures++; };

function load(search = '') {
  const ctx2d = { fillStyle: '', globalAlpha: 1, fillRect() {}, clearRect() {}, drawImage() {} };
  const sandbox = {
    Math,
    document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) },
  };
  sandbox.window = sandbox;
  sandbox.location = { search };
  vm.createContext(sandbox);
  for (const src of scripts) vm.runInContext(readFileSync(new URL(src, root), 'utf8'), sandbox, { filename: src });
  return { G: sandbox.G, ctx: ctx2d };
}
const none = () => ({ hold: false, tap: null, swipeUp: false });
function run(G, ctx, seconds, input = none, until = () => false) {
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    G.step(input(i), DT);
    if (i % 6 === 0) G.render(ctx);
    if (until()) return (i + 1) * DT;
  }
  return null;
}

for (const src of scripts) execFileSync(process.execPath, ['--check', fileURLToPath(new URL(src, root))]);
ok(true, `node --check passes on ${scripts.length} scripts`);

{ // start screen waits for a tap
  const { G, ctx } = load();
  run(G, ctx, 10);
  ok(G.state().mode === 'title', 'start screen waits for a tap');
  G.step({ hold: false, tap: { x: 90, y: 200 }, swipeUp: false }, DT);
  run(G, ctx, 2);
  ok(G.state().mode === 'scene' && G.state().index === 0, 'a tap starts the first scene');
}

const count = load().G.scenes.length;
for (let n = 0; n < count; n++) {
  const { G, ctx } = load();
  G.jump(n);
  const scene = G.scenes[n];
  const secs = run(G, ctx, 90, none, () => scene.done);
  ok(secs !== null, `scene "${scene.id}" finishes on autoplay (${secs ? secs.toFixed(1) + ' s' : 'not within 90 s'})`);
}

{ // one tap, then it plays by itself to the end card
  const { G, ctx } = load();
  const last = G.scenes.length - 1;
  G.step({ hold: false, tap: { x: 90, y: 200 }, swipeUp: false }, DT);
  run(G, ctx, 2);
  ok(G.state().driving, 'it plays by itself straight from the first tap');
  const secs = run(G, ctx, 400, none, () => G.state().index === last && G.scenes[last].done);
  ok(secs !== null, `one tap plays the whole film (${secs ? secs.toFixed(0) + ' s' : 'no'})`);
  const press = (x, y) => { G.step({ hold: false, tap: { x, y }, swipeUp: false }, DT); run(G, ctx, 2); };
  press(90, 120);
  ok(G.state().index === last, 'tapping the sky at the end does not restart');
  press(90, 303);
  ok(G.state().index === 0 && G.state().driving, 'the replay icon starts over, playing');
}

{ // the only words: the closing note
  const { G } = load();
  const missing = G.missingGlyphs(G.NOTE.join(' '));
  ok(!missing.length, missing.length ? `the note has characters that will not show: ${missing.join(' ')}` : 'every character in the closing note can be drawn');
  for (const line of G.NOTE)
    ok(G.wrap(line, G.W - 30).every(l => G.textWidth(l) <= G.W - 30), `fits the screen: "${line}"`);
}

{ // autoplay rules
  const { G, ctx } = load();
  G.jump(0);
  G.step({ hold: true, tap: null, swipeUp: false }, DT);
  run(G, ctx, 2.9);
  ok(!G.state().driving, 'after a touch, autoplay waits 3 s');
  run(G, ctx, 0.3);
  ok(G.state().driving, 'autoplay takes over after 3 s');
  G.step({ hold: true, tap: null, swipeUp: false }, DT);
  ok(!G.state().driving, 'a touch gives control back');
  G.pressIcon('auto');
  run(G, ctx, 30);
  ok(!G.state().driving && !G.scenes[0].done, 'auto icon off: nothing moves by itself');
  // With autoplay off the player needs hold, plus taps for the lantern and fireflies.
  const player = i => i % 60 === 59
    ? { hold: false, tap: { x: 126, y: 237 }, swipeUp: false }
    : { hold: true, tap: null, swipeUp: false };
  for (let n = 0; n < G.scenes.length; n++) {
    G.jump(n);
    const secs = run(G, ctx, 200, player, () => G.scenes[n].done);
    ok(secs !== null, `scene "${G.scenes[n].id}" can be finished by hand`);
  }
}

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
