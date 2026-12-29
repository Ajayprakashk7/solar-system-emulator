import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(
  new URL('../components/solar-system/lib/orbitalMechanics.js', import.meta.url),
  'utf8'
);
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const orbital = await import(moduleUrl);

const {
  J2000_JULIAN_DATE,
  dateToJulianDate,
  createVisualOrbitPath,
  getAxialRotationAngle,
  getOrbitalSnapshot,
  setVisualPlanetPosition,
} = orbital;

const almostEqual = (actual, expected, tolerance, message) => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}: expected ${expected} ± ${tolerance}, received ${actual}`
  );
};

// Calendar/epoch regression: Unix epoch is exactly JD 2440587.5.
almostEqual(
  dateToJulianDate(new Date('1970-01-01T00:00:00.000Z')),
  2440587.5,
  1e-9,
  'Unix epoch Julian date'
);
almostEqual(
  dateToJulianDate(new Date('2000-01-01T12:00:00.000Z')),
  J2000_JULIAN_DATE,
  1e-9,
  'J2000 epoch Julian date'
);

// JPL element regression at J2000. These are the source table values used by
// the approximation model and guard against accidental coefficient drift.
const j2000Expectations = {
  Mercury: [0.38709927, 0.20563593, 7.00497902],
  Venus: [0.72333566, 0.00677672, 3.39467605],
  Earth: [1.00000261, 0.01671123, -0.00001531],
  Mars: [1.52371034, 0.09339410, 1.84969142],
  Jupiter: [5.202887, 0.04838624, 1.30439695],
  Saturn: [9.53667594, 0.05386179, 2.48599187],
  Uranus: [19.18916464, 0.04725744, 0.77263783],
  Neptune: [30.06992276, 0.00859048, 1.77004347],
};

for (const [body, [semiMajorAxis, eccentricity, inclination]] of Object.entries(
  j2000Expectations
)) {
  const snapshot = getOrbitalSnapshot(body, J2000_JULIAN_DATE);
  assert.ok(snapshot, `${body} should have a J2000 orbital snapshot`);
  almostEqual(snapshot.semiMajorAxisAu, semiMajorAxis, 1e-8, `${body} semi-major axis`);
  almostEqual(snapshot.eccentricity, eccentricity, 1e-8, `${body} eccentricity`);
  almostEqual(snapshot.inclinationDegrees, inclination, 1e-7, `${body} inclination`);

  // The instantaneous heliocentric distance of an ellipse must remain within
  // perihelion/aphelion bounds a(1-e) ... a(1+e).
  const minimumDistance = semiMajorAxis * (1 - eccentricity) - 1e-8;
  const maximumDistance = semiMajorAxis * (1 + eccentricity) + 1e-8;
  assert.ok(
    snapshot.heliocentricDistanceAu >= minimumDistance &&
      snapshot.heliocentricDistanceAu <= maximumDistance,
    `${body} J2000 distance must stay inside its Keplerian ellipse`
  );

  const position = [0, 0, 0];
  setVisualPlanetPosition(body, J2000_JULIAN_DATE + 365.25, semiMajorAxis, position);
  assert.ok(position.every(Number.isFinite), `${body} position should remain finite`);

  const path = createVisualOrbitPath(body, semiMajorAxis, 96, J2000_JULIAN_DATE);
  assert.equal(path.length, (96 + 1) * 3, `${body} orbit path point count`);
  almostEqual(path[0], path[path.length - 3], 1e-5, `${body} orbit path closes on x`);
  almostEqual(path[1], path[path.length - 2], 1e-5, `${body} orbit path closes on y`);
  almostEqual(path[2], path[path.length - 1], 1e-5, `${body} orbit path closes on z`);
}

// Rotation direction regression. Venus and Uranus are represented with negative
// rotation periods, so they must rotate in the opposite direction to Earth.
const oneHourInDays = 1 / 24;
const earthRotation = getAxialRotationAngle(23.93, J2000_JULIAN_DATE + oneHourInDays);
const venusRotation = getAxialRotationAngle(-5832, J2000_JULIAN_DATE + oneHourInDays);
const uranusRotation = getAxialRotationAngle(-17.24, J2000_JULIAN_DATE + oneHourInDays);
assert.ok(earthRotation > 0, 'Earth rotation should advance prograde');
assert.ok(venusRotation < 0, 'Venus rotation should advance retrograde');
assert.ok(uranusRotation < 0, 'Uranus rotation should advance retrograde');

// Independent JPL Horizons DE441 states. The last two columns are the allowed
// 3-D error in AU at the modern epoch and distance in AU at the second epoch.
// See docs/astronomy.md for frame, units and reproducible query parameters.
const horizons = {
  //          x (AU)       y (AU)       z (AU)    km/s     tolerance  distant r
  Mercury: [-0.19321087, -0.42161024, -0.01673525, 39.13397, 0.00003, 0.46404759],
  Venus: [-0.38023371, 0.60892003, 0.03030768, 35.25415, 0.00008, 0.72010230],
  Earth: [0.03909982, 0.98311311, -0.00006174, 30.26858, 0.00008, 0.98389033],
  Mars: [-0.89457058, 1.37211913, 0.05068900, 22.37179, 0.0002, 1.42648471],
  Jupiter: [-3.92959978, 3.60342767, 0.07295109, 12.74333, 0.01, 5.14160170],
  Saturn: [9.14033522, 2.20178415, -0.40218749, 9.77423, 0.02, 9.28507023],
  Uranus: [8.64733272, 17.39596967, -0.04751419, 6.72796, 0.01, 19.72457706],
  Neptune: [29.82282325, 1.63222724, -0.72087582, 5.46554, 0.006, 30.06291675],
};
for (const [body, [x, y, z, speed, tolerance, distantR]] of Object.entries(horizons)) {
  const jd = 2461394.5;
  const snapshot = getOrbitalSnapshot(body, jd);
  const [sx, sy, sz] = setVisualPlanetPosition(body, jd, snapshot.semiMajorAxisAu, []);
  almostEqual(Math.hypot(sx - x, sy - z, sz + y), 0, tolerance, body + ' J2000 ecliptic frame');
  almostEqual(snapshot.orbitalSpeedKmS, speed, 0.02, body + ' orbital speed');
  almostEqual(snapshot.heliocentricDistanceKm, Math.hypot(x, y, z) * 149597870.7,
    tolerance * 149597870.7, body + ' distance in km');
  almostEqual(getOrbitalSnapshot(body, 2634166.25).heliocentricDistanceAu, distantR,
    0.03, body + ' long-range distance');
  const next = setVisualPlanetPosition(body, jd + 1, snapshot.semiMajorAxisAu, []);
  assert.ok(sz * next[0] - sx * next[2] > 0, body + ' must orbit prograde from ecliptic north');
}
assert.equal(getOrbitalSnapshot('Sun', J2000_JULIAN_DATE), null);

const { default: bodies } = await import('../components/solar-system/lib/planetsData.js');
for (const { name, tilt, displayStats } of bodies) {
  const spin = getAxialRotationAngle(displayStats.rotationPeriod, J2000_JULIAN_DATE + oneHourInDays);
  const retrograde = name === 'Venus' || name === 'Uranus';
  assert.equal(Math.cos(tilt) * spin < 0, retrograde, name + ' spin in the scene');
  const pole = Math.acos(Math.sign(spin) * Math.cos(tilt)) * 180 / Math.PI;
  almostEqual(pole, displayStats.axialTilt, 1e-8, name + ' axial tilt');
}

console.log('Orbital mechanics regression checks passed.');

{
  const point = [];
  const expected = [...setVisualPlanetPosition('Earth', J2000_JULIAN_DATE, 10, point)];
  setVisualPlanetPosition('Jupiter', J2000_JULIAN_DATE - 365250, 9, point);
  setVisualPlanetPosition('unknown', J2000_JULIAN_DATE, 7, point);
  assert.deepEqual(point, [7,0,0]);
  assert.deepEqual(setVisualPlanetPosition('Earth', J2000_JULIAN_DATE, 10, point), expected);
}
