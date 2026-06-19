import { test, expect } from '@playwright/test';

test('basic login page load', async ({ page }) => {
  await page.goto('/');
  // Verify that the login page elements render successfully
  await expect(page.locator('text=Secure Authentication Required')).toBeVisible();
  await expect(page.locator('text=TALE')).toBeVisible();
});
