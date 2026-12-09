import { test, expect } from '@playwright/test';

test.describe('Nexora AI E2E Flow', () => {
  test('landing page loads and Super Admin can login to Executive Overview', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Nexora AI')).toBeVisible();
    await page.getByRole('link', { name: /Login/i }).click();

    await expect(page).toHaveURL(/\/login/);
    await page.getByRole('button', { name: 'Super Admin' }).click();
    await page.getByRole('button', { name: /Sign In/i }).click();

    await expect(page).toHaveURL(/\/app\/overview/);
    await expect(page.getByText('Workforce & Utilization')).toBeVisible();
  });
});
