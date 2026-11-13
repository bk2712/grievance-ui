import { expect, test } from '@playwright/test';
import { timestamp } from './helpers';

/**
 * Spec 06 — Form validation errors on the Register page.
 *
 * Verifies the client-side (zod + react-hook-form) rejects bad input BEFORE
 * hitting the backend. This matters because without client-side guards users
 * get server-side 400s with less helpful messages.
 */
test.describe.serial('06 — Form validation', () => {
  test('rejects an invalid email', async ({ page }) => {
    await page.goto('/register');
    await page.locator('input[name="firstname"]').fill('V');
    await page.locator('input[name="lastname"]').fill('X');
    await page.locator('input[type="email"]').fill('not-an-email');
    const pw = page.locator('input[type="password"]');
    await pw.nth(0).fill('Valid@Pass123!');
    await pw.nth(1).fill('Valid@Pass123!');
    await page.getByRole('button', { name: /register|sign ?up|create/i }).click();
    // Should surface an email-format error and not navigate away.
    await expect(page.getByText(/invalid email|valid email|email address/i).first()).toBeVisible({
      timeout: 5000,
    });
    await expect(page).toHaveURL(/\/register/);
    await page.screenshot({ path: 'test-results/06-invalid-email.png', fullPage: true });
  });

  test('rejects mismatched passwords', async ({ page }) => {
    await page.goto('/register');
    await page.locator('input[name="firstname"]').fill('V');
    await page.locator('input[name="lastname"]').fill('X');
    await page.locator('input[type="email"]').fill(`ok-${timestamp()}@yopmail.com`);
    const pw = page.locator('input[type="password"]');
    await pw.nth(0).fill('Valid@Pass123!');
    await pw.nth(1).fill('Different@Pass456!');
    await page.getByRole('button', { name: /register|sign ?up|create/i }).click();
    await expect(page.getByText(/match|do not match|same/i).first()).toBeVisible({
      timeout: 5000,
    });
    await expect(page).toHaveURL(/\/register/);
    await page.screenshot({ path: 'test-results/06-mismatched-passwords.png', fullPage: true });
  });

  test('rejects a weak password (missing complexity)', async ({ page }) => {
    await page.goto('/register');
    await page.locator('input[name="firstname"]').fill('V');
    await page.locator('input[name="lastname"]').fill('X');
    await page.locator('input[type="email"]').fill(`weak-${timestamp()}@yopmail.com`);
    const pw = page.locator('input[type="password"]');
    await pw.nth(0).fill('short');     // too short + no uppercase/digit/special
    await pw.nth(1).fill('short');
    await page.getByRole('button', { name: /register|sign ?up|create/i }).click();
    // Some validation message about password strength / length should appear.
    await expect(
      page.getByText(/password|at least|minimum|strong|8|complex/i).first(),
    ).toBeVisible({ timeout: 5000 });
    await expect(page).toHaveURL(/\/register/);
    await page.screenshot({ path: 'test-results/06-weak-password.png', fullPage: true });
  });

  test('login with wrong credentials shows an error', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[type="email"]').fill('admin@grievance.local');
    await page.locator('input[type="password"]').fill('WRONG-password');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/invalid|incorrect|wrong/i).first()).toBeVisible({
      timeout: 8000,
    });
    await expect(page).toHaveURL(/\/login/);
    await page.screenshot({ path: 'test-results/06-login-wrong-password.png', fullPage: true });
  });
});
