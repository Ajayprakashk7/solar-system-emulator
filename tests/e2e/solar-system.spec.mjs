import { expect, test } from '@playwright/test';

const mockNasaRoutes = async (page) => {
  await page.route('**/api/nasa/**', async (route) => {
    const url = new URL(route.request().url());

    if (url.pathname.includes('/educational/')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ funFacts: [], missions: [] }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: 'null',
    });
  });
};

test.beforeEach(async ({ page }) => {
  await mockNasaRoutes(page);
});

test('boots the WebGL scene without uncaught page errors', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');

  await expect(page.locator('canvas')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('button', { name: /Explore Earth/i })).toBeAttached();

  const viewportFits = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1
  );
  expect(viewportFits).toBe(true);
  expect(pageErrors).toEqual([]);
});

test('deep-link selection reaches Earth detail view and returns to overview', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/?body=Earth');

  const detail = page.getByRole('complementary', { name: 'Earth details' });
  await expect(detail).toBeVisible({ timeout: 25_000 });
  await expect(detail.getByRole('heading', { name: 'Earth', exact: true })).toBeVisible();

  const viewportFits = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1
  );
  expect(viewportFits).toBe(true);

  await page.getByRole('button', { name: /Close Earth and return to the Solar System overview/i }).click();
  await expect(detail).toBeHidden({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: /Explore Earth/i })).toBeVisible({ timeout: 15_000 });

  expect(pageErrors).toEqual([]);
});

test('switches between the Saturn portrait, scaled system and planet details', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/');
  const button = name => page.getByRole('button', { name, exact: true });
  await expect(page.getByRole('heading', { name: 'Saturn' })).toBeVisible();
  await button('System').click();
  await expect(button('System')).toHaveAttribute('aria-pressed', 'true');
  await button('View settings').click();
  await page.getByLabel('Names in System').uncheck();
  await expect(page.locator('.marker')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await button('Explore Mars').click();
  await expect(page.getByRole('heading', { name: 'Mars' })).toBeVisible();
  await expect(page).toHaveURL(/body=Mars/);
  await button('Explore Mars').click();
  await expect(page.getByRole('complementary', { name: 'Mars details' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button('System')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('UTC date, day stepping and speed survive navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const button = name => page.getByRole('button', { name, exact: true });
  await button('Pause simulation').click();
  await button('Set simulation date').click();
  await page.locator('input[type=date]').fill('2024-02-28');
  await button('Go to date').click();
  await button('Forward one day').click();
  await expect(button('Set simulation date')).toContainText('Feb 29, 2024');
  await page.keyboard.press('3');
  await expect(page.getByRole('heading', { name: 'Earth' })).toBeVisible();
  await expect(button('Play simulation')).toBeVisible();
  await button('Back one day').click();
  await expect(button('Set simulation date')).toContainText('Feb 28, 2024');
  await button('Simulation speed').click();
  await button('7 d/s').click();
  await expect(button('Simulation speed')).toHaveText('7 d/s');
  await button('Pause simulation').click();
  await button('Play simulation').click();
  await expect(button('Simulation speed')).toHaveText('7 d/s');
});
