import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const T = require('../lib.js');
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);

test('the tape text takes commas, spaces and the Arabic comma', () => {
  assert.deepEqual(T.parseTape('12, 16,20 , 24'), [12, 16, 20, 24]);
  assert.deepEqual(T.parseTape('12، 16، 20، 24'), [12, 16, 20, 24]);
});

test('the timer interval is one over the frequency', () => {
  near(T.fromTape('12,16,20,24', 50).interval, 0.02);
  near(T.fromTape('12,16,20,24', 25).interval, 0.04);
});

test('each dot gets the average velocity of its two neighbours', () => {
  const r = T.fromTape('12,16,20,24', 50);
  near(r.velocities[0], 0.7);
  near(r.velocities[1], 0.9);
  near(r.velocities[2], 1.1);
  assert.equal(r.velocities.length, 3);
});

test('the acceleration comes out at ten metres per second squared', () => {
  const r = T.fromTape('12,16,20,24', 50);
  near(r.acceleration, 10);
  near(r.accelerations[0], 10);
  near(r.accelerations[1], 10);
});

test('equal steps mean constant acceleration', () => {
  const r = T.fromTape('12,16,20,24', 50);
  assert.deepEqual(r.steps, [4, 4, 4]);
  near(r.stepSpread, 0);
  assert.equal(r.constant, true);
  near(r.expectedStep, 4);
});

test('an uneven tape is flagged as not constant', () => {
  const r = T.fromTape('12,16,20,40', 50);
  assert.equal(r.constant, false);
  assert.ok(r.stepSpread > 0);
});

test('a slower timer halves the velocities and quarters the acceleration', () => {
  const a = T.fromTape('12,16,20,24', 50);
  const b = T.fromTape('12,16,20,24', 25);
  near(b.interval, 2 * a.interval);
  near(b.velocities[0], a.velocities[0] / 2);
  // the velocity halves and the interval doubles, so a = dv / T falls to a quarter
  near(b.acceleration, a.acceleration / 4);
});

test('free fall from a height gives the time and the landing speed', () => {
  const r = T.freeFall({ h: 1.25 });
  near(r.g, 10);
  near(r.time, 0.5);
  near(r.velocity, 5);
  near(r.timeCheck, r.time);
});

test('a measured time gives back the acceleration', () => {
  const r = T.freeFall({ h: 1.25, t: 0.5 });
  near(r.gFromTime, 10);
  near(r.velocityFromTime, 5);
});

test('a longer measured time means a smaller measured g', () => {
  const r = T.freeFall({ h: 1.25, t: 0.6 });
  assert.ok(r.gFromTime < 10);
  near(r.gFromTime, 2 * 1.25 / 0.36);
});

test('a different g changes the time', () => {
  const r = T.freeFall({ h: 1.25, g: 9.8 });
  near(r.time, Math.sqrt(2.5 / 9.8));
  near(r.velocity, Math.sqrt(2 * 9.8 * 1.25));
});

test('the refusals carry their Arabic messages', () => {
  assert.throws(() => T.parseTape('12,16'), /ثلاث مسافات على الأقل/);
  assert.throws(() => T.parseTape('12,x,20'), /قيمة غير صالحة في المسافات/);
  assert.throws(() => T.parseTape('12,0,20'), /كل مسافة لازم تكون أكبر من صفر/);
  assert.throws(() => T.parseTape(12), /اكتب المسافات كنص/);
  assert.throws(() => T.fromTape([12, 16]), /ثلاث مسافات على الأقل/);
  assert.throws(() => T.fromTape('12,16,20', 0), /تردد المؤقت لازم يكون أكبر من صفر/);
  assert.throws(() => T.fromTape('12,16,20', 'x'), /قيمة غير صالحة/);
  assert.throws(() => T.freeFall({}), /ادخل الارتفاع أو الزمن/);
  assert.throws(() => T.freeFall({ t: 0.5 }), /لازم ندخل الارتفاع والزمن/);
  assert.throws(() => T.freeFall({ h: 0 }), /الارتفاع لازم يكون أكبر من صفر/);
  assert.throws(() => T.freeFall({ h: 1, g: 0 }), /عجلة الجذب لازم تكون أكبر من صفر/);
  assert.throws(() => T.freeFall({ h: 1, t: 0 }), /الزمن لازم يكون أكبر من صفر/);
});

test('the library loads in a bare context with no module', () => {
  const src = readFileSync(new URL('../lib.js', import.meta.url), 'utf8');
  const sandbox = { self: {} };
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  assert.equal(typeof sandbox.Ticker.fromTape, 'function');
  near(sandbox.Ticker.fromTape('12,16,20,24', 50).acceleration, 10);
});

test('no id appears twice on the page', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const seen = new Set();
  for (const id of ids) {
    assert.ok(!seen.has(id), `duplicate id ${id}`);
    seen.add(id);
  }
});

test('the page loads the same library and does not do the arithmetic itself', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /<script src="lib\.js\?v=\d+[a-z]?"><\/script>/);
  assert.match(page, /Ticker\.fromTape/);
  assert.match(page, /Ticker\.freeFall/);
  const inline = page.split('<script>')[1] || '';
  assert.doesNotMatch(inline, /Math\.sqrt/);
  assert.doesNotMatch(inline, /split\(/);
});
