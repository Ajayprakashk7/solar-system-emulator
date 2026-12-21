import { expect, test } from '@playwright/test';

test.use({ launchOptions: { args: ['--disable-webgl'] } });
test('when WebGL is disabled, recovery actions replace the loader and all planet controls', async ({ page }) => {
  await page.goto('/');
  const reload = page.getByRole('button', { name: 'Reload scene' });
  await expect(reload).toBeVisible();
  await expect(page.getByText('Preparing the orbital scene')).toHaveCount(0);
  await expect(page.locator('.explorer')).toHaveCount(0);
  const check = page.getByRole('link', { name: 'Check WebGL 2' });
  await expect(check).toHaveAttribute('href', 'https://get.webgl.org/webgl2/');
  await reload.click({ trial: true });
  await page.setViewportSize({ width: 568, height: 320 });
  await check.click({ trial: true });
});
