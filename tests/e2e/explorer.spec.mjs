import { expect, test } from '@playwright/test';
import { framePlanet, ringRadius } from '../../components/solar-system/lib/geometry.mjs';

test('mobile framing reserves space for Saturn’s full ring span and the ice giants', () => {
  for (const [w, h] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [768, 1024],
    [844, 390],
    [1024, 768],
  ]) {
    const portrait = h >= w;
    const { size, center } = framePlanet(w, h, portrait, false, true);
    const saturn = framePlanet(w, h, portrait, true, true);
    const x = w * (portrait ? 0.5 : 0.69);
    const extent = Math.max(size, saturn.size * ringRadius) / 2;
    expect(x - extent).toBeGreaterThan(0);
    expect(x + extent).toBeLessThan(w);
    if (portrait) {
      expect(center - size / 2).toBeGreaterThanOrEqual(63.99);
      expect(center + size / 2).toBeLessThan(h * 0.42);
    }
  }
});

test('System labels open outer planets without shifting the viewport', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const button = (name) => page.getByRole('button', { name, exact: true });
  const press = (name) => (isMobile ? button(name).tap() : button(name).click());
  // IntersectionObserver rounds the area of subpixel transforms. Check all four edges directly.
  async function fullyVisible(locator) {
    await expect(locator).toBeVisible();
    await expect
      .poll(() =>
        locator.evaluate((el) => {
          const { left, top, right, bottom } = el.getBoundingClientRect();
          return Math.min(left, top, window.innerWidth - right, window.innerHeight - bottom);
        }),
      )
      .toBeGreaterThanOrEqual(0);
  }
  await press('Pause simulation');
  await press('Set simulation date');
  await page.locator('input[type=date]').fill('2026-12-20');
  await press('Go to date');
  for (const name of ['Saturn', 'Uranus', 'Neptune']) {
    await press('System');
    await fullyVisible(button(name));
    await press(name);
    await fullyVisible(page.getByRole('heading', { name, exact: true }));
    await fullyVisible(button('Solar System overview'));
    await fullyVisible(button('Explore ' + name));
    await fullyVisible(button('Selected ' + name));
    expect(await page.locator('.explorer').evaluate((el) => el.scrollLeft)).toBe(0);
  }
  await page.setViewportSize({ width: 568, height: 320 });
  await press('System');
  await expect(page.locator('.marker:visible')).toHaveCount(9);
  await press('Top view');
  await expect(page.locator('.marker:visible')).toHaveCount(9);
});

test('camera presets move the map and reset cancels auto orbit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Pause simulation').click();
  await button('System').click();
  const earth = button('Earth');
  await expect(earth).toBeVisible();
  const start = await earth.boundingBox();
  await button('Inner planets').click();
  await expect.poll(async () => await earth.boundingBox()).not.toEqual(start);
  await button('Top view').click();
  await expect(button('Saturn')).toBeVisible();
  await button('Auto orbit').click();
  await expect(button('Auto orbit')).toHaveAttribute('aria-pressed', 'true');
  const before = await button('Saturn').boundingBox();
  await expect.poll(async () => await button('Saturn').boundingBox()).not.toEqual(before);
  await button('Reset camera').click();
  await expect(button('Auto orbit')).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => await earth.boundingBox()).toEqual(start);
});

test('audio is opt-in, follows navigation and stops when muted', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const button = (name) => page.getByRole('button', { name, exact: true });
  const sound = button('Space audio');
  const audio = page.locator('audio');
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  expect(await audio.getAttribute('src')).toBeNull();
  await button('System').click();
  await sound.click();
  const playing = async (name) => {
    await expect(audio).toHaveAttribute('src', '/audio/' + name + '.mp3');
    await expect.poll(() => audio.evaluate((a) => !a.paused && a.currentTime > 0)).toBe(true);
  };
  await playing('system');
  for (const name of [
    'Sun',
    'Mercury',
    'Venus',
    'Earth',
    'Mars',
    'Jupiter',
    'Saturn',
    'Uranus',
    'Neptune',
  ]) {
    await button('Explore ' + name).click();
    await playing(name.toLowerCase());
  }
  await page.keyboard.press('3');
  await page.keyboard.press('1');
  await page.keyboard.press('4');
  await playing('mars');
  await sound.click();
  await button('System').click();
  await expect.poll(() => audio.evaluate((a) => a.paused)).toBe(true);
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
});

test('immersive flight follows the selected body, runs a tour and returns to System', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Pause simulation').click();
  await button('System').click();
  await button('Immersive').click();
  await expect(button('Neptune')).toBeVisible();
  await button('Earth').click();
  const deck = page.getByRole('region', { name: 'Immersive navigation' });
  await expect(deck.getByRole('heading')).toHaveText('Earth');
  await expect(deck).toContainText(/0\.\d+ AU from Sun|1\.\d+ AU from Sun/);
  await expect(deck).toContainText('km/s');
  await button('Hide controls').click();
  await expect(deck).toBeHidden();
  await button('Show controls').click();
  await button('Next world').click();
  await expect(deck.getByRole('heading')).toHaveText('Mars');
  await button('Take tour').click();
  await expect(deck.getByRole('heading')).toHaveText('Sun');
  await button('Stop tour').click();
  await button('Flight overview').click();
  await expect(button('Earth')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button('Immersive')).toBeVisible();
  await expect(button('Play simulation')).toBeVisible();
  await button('View settings').click();
  await page.getByLabel('Light from the Sun').check();
  await page.keyboard.press('Escape');
  await expect(page.locator('canvas')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Earth flybys explains a feed outage and keeps navigation usable', async ({ page }) => {
  await page.route('**/api/nasa/neo?view=encounters', (route) => route.abort());
  await page.goto('/');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('System').click();
  await button('Earth flybys').click();
  const panel = page.getByRole('dialog', { name: 'Earth flybys' });
  await expect(panel).toContainText('feed is unavailable');
  await expect(button('Try again')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(button('Earth flybys')).toBeFocused();
  await expect(button('System')).toHaveAttribute('aria-pressed', 'true');
});

test('planets are pickable while the high-resolution images are still loading', async ({
  page,
  isMobile,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Hold the real network requests until after picking the Sun on the canvas.
  // Tapping a text label would also work when the 3D objects are missing.
  const { promise, resolve } = Promise.withResolvers();
  const pending = [];
  await page.route('**/images/bodies/*.webp', async (route) => {
    pending.push(new URL(route.request().url()).pathname);
    await promise;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const button = (name) => page.getByRole('button', { name, exact: true });
    await button('Pause simulation').click();
    await button('System').click();
    await expect(button('Earth')).toBeVisible();
    await button('Immersive').click();
    await expect(button('Sun')).toBeVisible();
    await button('View settings').click();
    await page.getByLabel('World names').uncheck();
    await page.keyboard.press('Escape');
    const canvas = page.locator('canvas');
    const position = { x: 195, y: Math.round(844 * 0.42) };
    if (isMobile) await canvas.tap({ position });
    else await canvas.click({ position });
    await expect(page.locator('.telemetry h1')).toHaveText('Sun');
    await expect.poll(() => pending).toContain('/images/bodies/sun_2k.webp');
    await button('Exit immersive').click();
    await button('View settings').click();
    await page.getByLabel('Names in System').check();
    await page.keyboard.press('Escape');
    await expect(button('Earth')).toBeVisible();
    expect(new Set(pending).size).toBe(pending.length);
    const unrelated = pending.filter((url) => !/\/(sun|saturn|saturn_ring_line)_2k\.webp$/.test(url));
    expect(unrelated).toEqual([]);
  } finally {
    resolve();
  }
  await expect(page.getByRole('button', { name: 'Immersive' })).toBeVisible();
});

test('immersive controls allow direct flights, star names and manual tour takeover', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const button = (name) => page.getByRole('button', { name, exact: true });
  const heading = page.locator('.telemetry h1');
  await page.goto('/');
  await button('Pause simulation').click();
  await button('System').click();
  await button('Immersive').click();
  await expect(button('Earth')).toBeVisible();
  await button('View settings').click();
  await page.getByLabel('Bright star names').check();
  await page.keyboard.press('Escape');
  await expect(page.locator('.star-names')).toContainText(/\w/);

  // Drag right from a planet label without accidentally opening that planet.
  const marker = await button('Earth').boundingBox();
  const x = marker.x + marker.width / 2;
  const y = marker.y + marker.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 70, y + 44, { steps: 6 });
  await page.mouse.up();
  await expect(heading).toHaveText('Solar System');
  await button('Choose destination').click();
  const picker = page.getByRole('dialog', { name: 'Fly to' });
  await expect(picker).toBeVisible();
  await page.keyboard.press('3');
  await expect(heading).toHaveText('Solar System');
  await picker.getByRole('button', { name: 'Saturn', exact: true }).click();
  await expect(picker).toBeHidden();
  await expect(heading).toHaveText('Saturn');
  await button('Auto orbit').click();
  await expect(button('Auto orbit')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('d');
  await expect(button('Auto orbit')).toHaveAttribute('aria-pressed', 'false');
  await button('Take tour').click();
  await expect(heading).toHaveText('Sun');
  const { width, height } = page.viewportSize();
  await page.mouse.move(width * 0.35, height * 0.4);
  await page.mouse.down();
  await page.mouse.move(width * 0.55, height * 0.5, { steps: 6 });
  await page.mouse.up();
  await expect(button('Take tour')).toHaveAttribute('aria-pressed', 'false');
  await expect(heading).toHaveText('Sun');
  await button('Next world').click();
  await expect(heading).toHaveText('Mercury');
  await page.keyboard.press('6');
  await page.keyboard.press('8');
  await expect(heading).toHaveText('Neptune');
  await button('Flight overview').click();
  await expect(button('Earth')).toBeVisible();
  await expect(button('Play simulation')).toBeVisible();
  expect(errors).toEqual([]);
});

test('flybys filter UTC dates, sort distances and expand without moving the sheet', async ({
  page,
}) => {
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.now() + i * 86400000).toISOString().slice(0, 10),
  );
  const event = (id, day, distanceKm) => ({
    id,
    name: '(2026 AB' + id + ')',
    approachTime: days[day] + 'T20:15:00.000Z',
    distanceKm,
    speedKmS: 7.25,
    diameterM: { min: 12, max: 27 },
    url: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=' + id,
  });
  // Exercise exact ordering and empty days independently of the live network.
  // scripts/check-nasa.mjs verifies the same fields against the real NASA feed.
  await page.route('**/api/nasa/neo?view=encounters', (route) =>
    route.fulfill({
      json: {
        startDate: days[0],
        endDate: days[6],
        encounters: [event('1', 1, 12500000), event('2', 2, 768800)],
      },
    }),
  );
  await page.goto('/');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('System').click();
  await button('Earth flybys').click();
  const dialog = page.getByRole('dialog', { name: 'Earth flybys' });
  const rows = dialog.locator('li');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('2026 AB1');
  await button('Nearest').click();
  await expect(rows.first()).toContainText('2026 AB2');
  await rows.first().locator('summary').click();
  await expect(rows.first()).toContainText('768,800 km');
  await expect(rows.first()).toContainText('7.25 km/s');
  await expect(rows.first()).toContainText('12–27 m');
  await expect(rows.first()).toContainText('2 times the average distance');
  await expect(rows.first().getByRole('link')).toHaveAttribute('href', /sstr=2$/);
  const dates = dialog.getByRole('group', { name: 'Filter by UTC date' }).getByRole('button');
  await expect(dates).toHaveCount(8);
  await dates.nth(2).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('2026 AB1');
  await dates.last().click();
  await expect(dialog).toContainText('No upcoming flybys');
  await button('See all dates').click();
  await expect(rows).toHaveCount(2);
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(button('Close Earth flybys')).toBeInViewport();
    await expect(button('All dates')).toBeInViewport();
    await expect(dialog.getByRole('link', { name: 'NASA / JPL' })).toBeInViewport();
    await expect.poll(() => dialog.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(button('Earth flybys')).toBeFocused();
  await expect(button('System')).toHaveAttribute('aria-pressed', 'true');
});
