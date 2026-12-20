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
  await expect(button('System')).toHaveAttribute('aria-pressed', 'true');
});
