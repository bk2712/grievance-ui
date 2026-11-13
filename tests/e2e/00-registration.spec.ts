import { expect, test } from '@playwright/test';
import { execSync } from 'node:child_process';
import { login, timestamp } from './helpers';
import { flush, state } from './shared-state';

/**
 * Spec 00 — Registration + email verification.
 *
 * Verification flow: we DON'T click an email link (no inbox). Instead we
 * mark the user enabled via Postgres directly — simulating what the real
 * email-click would have done server-side.
 */
test.describe.serial('00 — Registration + verification', () => {
  const ts = timestamp();
  const email = `e2e-${ts}@yopmail.com`;
  const password = 'Test@E2e123!';
  const firstname = 'E2E';
  const lastname = 'Citizen';

  test('registers a new citizen', async ({ page }) => {
    await page.goto('/register');
    await page.locator('input[name="firstname"]').fill(firstname);
    await page.locator('input[name="lastname"]').fill(lastname);
    await page.locator('input[type="email"]').fill(email);

    // Password + confirm — both type=password
    const pw = page.locator('input[type="password"]');
    await pw.nth(0).fill(password);
    await pw.nth(1).fill(password);

    // Phone is optional but a valid pattern smooths the validator
    const phone = page.locator('input[name="phone"]');
    if (await phone.count()) await phone.fill('+91 9876543210');
    const city = page.locator('input[name="city"]');
    if (await city.count()) await city.fill('Pune');
    const stateInput = page.locator('input[name="state"]');
    if (await stateInput.count()) await stateInput.fill('MH');

    await page.screenshot({ path: `test-results/00-register-before-submit.png`, fullPage: true });
    await page.getByRole('button', { name: /register|sign ?up|create account/i }).click();

    // Save state eagerly + persist to disk so downstream spec files can read it.
    state.citizen = { email, password, firstname, lastname };
    flush();

    // Backend returns 200 — the UI shows a success Card (title + toast both match the regex);
    // use .first() to appease strict mode.
    await expect(
      page.getByText(/registration successful|check your email|verify/i).first(),
    ).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: `test-results/00-register-success.png`, fullPage: true });
  });

  test('enables the user via SQL (simulates email verification)', async () => {
    // WHY: real verification requires reading the Gmail inbox. We flip is_enabled
    // directly, which produces the same end state the email-click would.
    const sql = `UPDATE users SET is_enabled = TRUE WHERE email = '${email}';`;
    const PSQL = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
    execSync(
      `"${PSQL}" "postgresql://postgres:bhavesh%4027@localhost:5432/govt_grievance_system" -c "${sql}"`,
      { stdio: 'inherit', shell: 'cmd.exe' },
    );
  });

  test('logs in with the newly-verified account via the UI form', async ({ page }) => {
    // WHY: this test specifically covers the UI login path (click, submit, redirect).
    // All later specs use the API-login helper for speed + rate-limit safety.
    await page.goto('/login');
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/citizen\/dashboard/, { timeout: 15_000 });
    await page.screenshot({ path: `test-results/00-first-login.png`, fullPage: true });
  });
});
