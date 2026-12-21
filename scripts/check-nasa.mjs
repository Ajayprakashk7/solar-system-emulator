// Opt-in live integration checks. Pass a running local or public application URL.
// Kept separate from offline CI because NASA may be offline or rate-limited.
import assert from 'node:assert/strict';

const base = new URL(process.argv[2] || 'http://127.0.0.1:3000');
async function get(path, expected = 200) {
  const response = await fetch(new URL('/api/nasa/' + path, base), {
    signal: AbortSignal.timeout(20_000),
  });
  assert.equal(response.status, expected, path);
  const body = await response.text();
  assert.ok(!body.includes('api_key='), 'An upstream credential-bearing link was returned');
  return JSON.parse(body);
}

await get('neo?start_date=2024-02-31', 400);
await get('neo?start_date=2024-02-01&end_date=2024-02-08', 400);
const { startDate, endDate, encounters } = await get('neo?view=encounters');
assert.equal(Date.parse(endDate) - Date.parse(startDate), 6 * 86_400_000);
const raw = await get('neo?start_date=' + startDate + '&end_date=' + endDate);
const approaches = Object.values(raw.near_earth_objects)
  .flat()
  .flatMap((body) =>
    body.close_approach_data
      .filter((event) => event.orbiting_body === 'Earth')
      .map((event) => ({ id: body.id, sizes: body.estimated_diameter?.meters, ...event })),
  );
assert.equal(encounters.length, approaches.length);
for (const [i, item] of encounters.entries()) {
  const event = approaches.find(
    (record) =>
      record.id === item.id && record.epoch_date_close_approach === Date.parse(item.approachTime),
  );
  assert.ok(event, 'Missing original observation for ' + item.name);
  assert.equal(item.distanceKm, Number(event.miss_distance.kilometers));
  assert.equal(item.speedKmS, Number(event.relative_velocity.kilometers_per_second));
  if (event.sizes) {
    assert.deepEqual(item.diameterM, {
      min: event.sizes.estimated_diameter_min,
      max: event.sizes.estimated_diameter_max,
    });
  }
  if (i) assert.ok(encounters[i - 1].approachTime <= item.approachTime);
}
console.log('Verified', encounters.length, 'Earth encounters from', startDate, 'through', endDate);

const daily = await get('apod');
assert.ok(daily.date && daily.title && daily.url);
assert.equal((await get('apod?date=2024-02-29')).date, '2024-02-29');
for (const route of ['planet/Saturn', 'moon/Europa']) {
  const image = await get(route);
  assert.ok(image.gallery.length > 0);
  assert.equal(image.gallery[0].url, image.url);
  assert.ok(image.nasaId);
  assert.equal(new URL(image.url).hostname, 'images-assets.nasa.gov');
}
console.log('Verified current and leap-day APOD records, Saturn and Europa galleries');
