import { expect, test } from '@playwright/test';
import { execSync } from 'node:child_process';
import { readState } from './shared-state';
import { invalidateToken } from './helpers';

/**
 * Spec 05 — Forgot password / OTP reset flow.
 *
 * Full chain exercised:
 *   POST /api/v1/user/share-otp     — request OTP
 *   SELECT ... FROM otp_details     — grab the OTP that would have been emailed
 *   POST /api/v1/user/verify-otp    — verify
 *   POST /api/v1/user/set-new-password — change password
 *   POST /api/v1/user/login         — log in with the new password (proves it stuck)
 *
 * Uses the e2e citizen from spec 00. Changes their password, then changes it back so
 * downstream specs (and future runs) still work.
 */

const PSQL = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
const DB = 'postgresql://postgres:bhavesh%4027@localhost:5432/govt_grievance_system';
const NEW_PASSWORD = 'Rotated@E2E999!';

function sql(query: string): string {
  return execSync(`"${PSQL}" "${DB}" -t -c "${query.replace(/\n/g, ' ')}"`, {
    shell: 'cmd.exe',
    encoding: 'utf-8',
  }).trim();
}

test.describe.serial('05 — Forgot password + OTP reset', () => {
  test('end-to-end OTP reset flow', async () => {
    const s = readState();
    const email = s.citizen?.email;
    const originalPassword = s.citizen?.password;
    test.skip(!email || !originalPassword, 'spec 00 must populate citizen');

    // 1. Request an OTP
    const shareResp = await fetch('http://localhost:8080/api/v1/user/share-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    expect(shareResp.status, 'share-otp should 200').toBeLessThan(400);

    // 2. Grab the OTP that was persisted (since we don't have an email inbox to read).
    const otpStr = sql(
      `SELECT otp FROM otp_details WHERE user_id = (SELECT id FROM users WHERE email = '${email}') ORDER BY otp_expiration_time DESC LIMIT 1;`,
    );
    const otp = Number(otpStr);
    expect(otp, 'OTP must be a 6-digit number').toBeGreaterThan(99_999);

    // 3. Verify the OTP
    const verifyResp = await fetch('http://localhost:8080/api/v1/user/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp }),
    });
    expect(verifyResp.status, 'verify-otp should 200').toBeLessThan(400);

    // 4. Set a new password
    const resetResp = await fetch('http://localhost:8080/api/v1/user/set-new-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, newPassword: NEW_PASSWORD }),
    });
    expect(resetResp.status, 'set-new-password should 200').toBeLessThan(400);

    // 5. Confirm login works with the NEW password
    const newLogin = await fetch('http://localhost:8080/api/v1/user/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: NEW_PASSWORD }),
    });
    expect(newLogin.status, 'login with new password should 200').toBeLessThan(400);

    // 6. Confirm OLD password now fails
    const oldLogin = await fetch('http://localhost:8080/api/v1/user/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: originalPassword }),
    });
    expect(oldLogin.status, 'login with old password should be 401').toBe(401);

    // 7. Restore the original password so subsequent runs still work (if the suite is re-run
    //    without a clean DB) and future specs/users don't drift.
    const restoreResp = await fetch('http://localhost:8080/api/v1/user/set-new-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, newPassword: originalPassword }),
    });
    expect(restoreResp.status, 'restore password should 200').toBeLessThan(400);
    invalidateToken(email!);
  });

  test('UI flow: request OTP on /verify-otp page', async ({ page }) => {
    const s = readState();
    const email = s.citizen?.email;
    test.skip(!email, 'spec 00 must populate citizen');

    await page.goto('/verify-otp');
    await page.locator('input[type="email"]').fill(email!);
    await page.getByRole('button', { name: /send otp|request otp|send|continue/i }).first().click();
    // The UI should transition from the "request" to the "verify" stage.
    // The OTP input is a multi-cell <OtpInput> component (no single input[name=otp]),
    // so we assert the "6-digit code" label is visible instead.
    await expect(page.getByText(/6-digit code|verify code/i).first()).toBeVisible({
      timeout: 10_000,
    });
    await page.screenshot({ path: 'test-results/05-otp-request-stage.png', fullPage: true });
  });
});
