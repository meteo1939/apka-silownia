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

  test('diet rings, water and barcode entry render', async ({ page }) => {
    await page.goto('/calories');
    await expect(page.locator('.nutrition-overview')).toBeVisible();
    await expect(page.locator('.nutrition-calorie-ring')).toBeVisible();
    await expect(page.locator('.macro-ring-item')).toHaveCount(3);
    await expect(page.locator('.water-card')).toBeVisible();
    await page.getByRole('button', { name: /Skanuj kod|Scan barcode/i }).click();
    await expect(page.locator('.barcode-head')).toBeVisible();
  });

  test('real leaderboard and guild card render', async ({ page }) => {
    await page.goto('/leaderboard');
    await expect(page.locator('.social-row')).not.toHaveCount(0);
    await expect(page.locator('.seg-btn').filter({ hasText: /Arena/i })).toBeVisible();

    await page.goto('/');
    await expect(page.locator('.today-overview')).toBeVisible();
    await expect(page.locator('.guild-card')).toBeVisible();
  });

  test('arena lobby, tabs and scouting render', async ({ page }) => {
    await page.goto('/arena');
    await expect(page.locator('.arena-title')).toBeVisible();
    await expect(page.locator('.arena-tab')).toHaveCount(4);
    await expect(page.locator('.arena-targets')).toBeVisible();
    await expect(page.locator('.arena-opponent')).toHaveCount(6);
    await expect(page.locator('.arena-quest')).toHaveCount(4);
  });

  test('arena has no horizontal overflow on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/arena');
    await expect(page.locator('.arena-title')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
