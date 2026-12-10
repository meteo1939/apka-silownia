import { expect, test } from '@playwright/test';

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe('authenticated flows', () => {
  test.skip(!email || !password, 'Set E2E_EMAIL and E2E_PASSWORD to run authenticated tests.');

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('fitquest_cookie_consent_v1', JSON.stringify({
        version: '1.0',
        value: 'all',
        acceptedAt: new Date().toISOString(),
      }));
    });
    await page.goto('/login');
    await page.locator('input[type="email"]').fill(email!);
    await page.locator('input[type="password"]').first().fill(password!);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
  });

  test('dashboard and weekly workout plan render', async ({ page }) => {
    await expect(page.locator('.hero-name')).toBeVisible();
    await page.goto('/workout');
    await expect(page.locator('.week-plan')).toBeVisible();
    await expect(page.locator('.week-plan-day')).toHaveCount(7);
    await expect(page.locator('.plan-card')).toBeVisible();
  });

  test('diet week and duel card render', async ({ page }) => {
    await page.goto('/calories');
    await expect(page.locator('.diet-week')).toBeVisible();
    await expect(page.locator('.diet-week-tab')).toHaveCount(7);
    await expect(page.locator('.diet-card')).toBeVisible();

    await page.goto('/');
    await expect(page.locator('.challenge-card')).toBeVisible();
  });
});
