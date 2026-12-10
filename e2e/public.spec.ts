import { expect, test } from '@playwright/test';

const consent = {
  version: '1.0',
  value: 'all',
  acceptedAt: new Date().toISOString(),
};

const acceptCookies = async (page: import('@playwright/test').Page) => {
  await page.addInitScript(value => {
    localStorage.setItem('fitquest_cookie_consent_v1', JSON.stringify(value));
  }, consent);
};

test('cookie banner can be dismissed and stays dismissed', async ({ page }) => {
  await page.goto('/cookies');
  await page.evaluate(() => localStorage.removeItem('fitquest_cookie_consent_v1'));
  await page.reload();

  const banner = page.locator('.cookie-banner');
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: /Tylko niezbędne|Essential only/ }).click();
  await expect(banner).toHaveCount(0);

  await page.reload();
  await expect(page.locator('.cookie-banner')).toHaveCount(0);
});

test('legal pages are public and readable', async ({ page }) => {
  await acceptCookies(page);
  for (const [path, title] of [
    ['/privacy', /Polityka prywatności|Privacy policy/],
    ['/cookies', /Polityka cookies|Cookie policy/],
    ['/terms', /Regulamin|Terms/],
  ] as const) {
    await page.goto(path);
    await expect(page.locator('.legal-title')).toHaveText(title);
    await expect(page.locator('.legal-links a')).toHaveCount(3);
  }
});

test('login form validates a password reset without an email', async ({ page }) => {
  await acceptCookies(page);
  await page.goto('/login');
  await page.getByRole('button', { name: /Nie pamiętasz hasła|Forgot your password/i }).click();
  await expect(page.getByRole('alert')).toContainText(/adres e-mail|email address/i);
});

test('mobile legal page has no horizontal overflow', async ({ page }) => {
  await acceptCookies(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/cookies');
  await expect(page.locator('.legal-title')).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
