import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  clearSight,
  damp,
  fitPan,
  flightFrame,
  nearSize,
  sampleFlight,
  shortestTurn,
} from '../components/solar-system/lib/flight.mjs';
import { ringRadius } from '../components/solar-system/lib/geometry.mjs';
import {
  encounterDays,
  upcomingEncounters,
  diameterRange,
  shortDistance,
  LUNAR_KM,
} from '../components/solar-system/lib/encounters.mjs';

const near = (actual, expected, tolerance = 1e-8) =>
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' ≠ ' + expected);

// A linear dolly used to leave most of the magnification to the final frames.
for (const [w, h] of [
  [320, 568],
  [390, 844],
  [568, 320],
  [1440, 900],
]) {
  for (const [radius, rings] of [
    [0.22, false],
    [0.78, false],
    [0.55 * ringRadius, true],
  ]) {
    const { overview, distance, minZoom, maxZoom } = flightFrame(w, h, radius, rings);
    assert.ok(minZoom < 1 && maxZoom > 1 && distance / maxZoom > radius);
    const path = (t) => sampleFlight(t, overview, distance, 17.6, false);
    near(path(0).distance, overview);
    near(path(0).aim, 0);
    near(path(1).distance, distance);
    near(path(1).aim, 1);
    assert.ok(distance / path(0.75).distance > 0.65);
    let previous = path(0);
    for (let frame = 1; frame <= 81; frame++) {
      const state = path(frame / 81);
      assert.ok(state.distance <= previous.distance && state.aim >= previous.aim);
      assert.ok(distance / state.distance - distance / previous.distance < 0.04);
      const reverse = sampleFlight(1 - frame / 81, distance, overview, 17.6, false);
      near(reverse.distance, state.distance);
      near(reverse.aim, 1 - state.aim);
      previous = state;
    }
  }
}

for (const hz of [30, 60, 120]) {
  let ease = 0;
  for (let i = 0; i < hz; i++) ease += (1 - ease) * damp(10, 1 / hz);
  near(ease, 1 - Math.exp(-10));
}
near(shortestTurn(8 * Math.PI + 0.04), 0.04);

// A Sun-to-Mercury transfer can put the camera inside the Sun, especially
// during a pinch. Check the near plane and an aligned foreground transit.
for (const extent of [1, ringRadius]) {
  let previous = 0;
  for (let i = 0; i <= 1000; i++) {
    const depth = i / 100;
    const radius = nearSize(0.99, depth, 3.6 * extent);
    assert.ok(radius >= previous && radius <= 0.99);
    if (radius) assert.ok(radius * extent < depth - 0.01);
    previous = radius;
  }
  near(clearSight(0.99, 1, 0, 2, 0.22, extent, 1), 0);
  near(clearSight(0.99, 3, 0, 2, 0.22, extent, 1), 0.99);
  near(
    clearSight(0.99, 1, 0.65, 2, 0.22, extent, 1) * extent,
    0.65 * Math.sqrt(1 - 0.11 ** 2) - 0.11,
  );
}
const transfer = (p) => sampleFlight(p, 4.406, 0.979, 2.642, true);
near(transfer(0).distance, 4.406);
assert.ok(transfer(0.5).distance > 4.406);
near(transfer(1).distance, 0.979);
near(transfer(0).arc, 0);
near(transfer(1).arc, 0);

// Two-finger portrait pan followed by rotation to a short phone display.
const pan = { panX: 100, panY: 287 };
const camera = { ...pan };
fitPan(pan, camera, 390, 844, 0.42);
assert.ok(camera.panY + 844 * 0.42 < 844 - 192);
fitPan(pan, camera, 568, 320, 0.42);
assert.deepEqual(pan, { panX: 0, panY: 0 });
near(camera.panX, 0);
near(camera.panY, 0);
camera.panY = pan.panY = 250;
fitPan(pan, camera, 568, 300, 0.42);
assert.ok(camera.panY + 300 * 0.42 < 300 - 96);
assert.equal(camera.panY, pan.panY);

const stars = await readFile(new URL('../public/sky/stars.bin', import.meta.url));
const named = JSON.parse(
  await readFile(new URL('../public/sky/stars.json', import.meta.url), 'utf8'),
);
assert.equal(stars.length, 1605 * 20);
assert.equal(Object.keys(named).length, 86);
let magnitude = -Infinity;
for (let i = 0; i < stars.length; i += 20) {
  const [x, y, z, mag, bv] = [0, 4, 8, 12, 16].map((j) => stars.readFloatLE(i + j));
  near(Math.hypot(x, y, z), 1, 1e-6);
  assert.ok(Number.isFinite(bv) && mag >= magnitude && mag < 5);
  magnitude = mag;
}
assert.equal(named.Sirius, 0);
near(stars.readFloatLE(12), -1.44, 0.05);
for (const index of Object.values(named)) assert.ok(stars.readFloatLE(index * 20 + 12) < 2.5);

assert.deepEqual(encounterDays('2024-02-28').slice(0, 3), ['2024-02-28', '2024-02-29', '2024-03-01']);
assert.equal(encounterDays('2026-12-30')[6], '2027-01-05');
const events = [1, 2, 3].map((day, i) => ({
  approachTime: '2027-01-0' + day + 'T11:00:00.000Z',
  distanceKm: 3 - i,
}));
const now = Date.parse(events[1].approachTime);
assert.deepEqual(upcomingEncounters(events, now, null, true), [events[2], events[1]]);
assert.deepEqual(upcomingEncounters(events, now, '2027-01-02', false), [events[1]]);
assert.deepEqual(upcomingEncounters(events, now + 1, '2027-01-02', false), []);
assert.equal(shortDistance(LUNAR_KM), '384,400 km');
assert.equal(shortDistance(12345678), '12.35M km');
assert.equal(diameterRange({ min: 25.873, max: 40 }), '25.9–40 m');
console.log(
  'Verified flight framing, smoothness, camera clearance, 1,605 stars and UTC encounter filters',
);
