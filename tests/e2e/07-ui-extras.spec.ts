import { expect, test } from '@playwright/test';
import { execSync } from 'node:child_process';
import { login } from './helpers';
import { readState } from './shared-state';

/**
 * Spec 07 — UI edge cases:
 *   - Logout button in the topbar dropdown clears the session
 *   - File attachment URL is visible on the citizen grievance detail page
 *   - Officer can post an INTERNAL remark that citizens never see
 */

const PSQL = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
const DB = 'postgresql://postgres:bhavesh%4027@localhost:5432/govt_grievance_system';

test.describe.serial('07 — UI extras (logout, attachments, internal remarks)', () => {
  test('topbar logout returns to the login page and clears localStorage', async ({ page }) => {
    // WHY: do a real UI login here (not the API-cached helper) so no addInitScript is attached
    // to this page — otherwise localStorage would be re-injected on every subsequent navigation
    // and the logout assertion would always fail.
    // Admin lives on the staff portal (5174). Login + logout happen there.
    await page.goto('http://localhost:5174/login');
    await page.locator('input[type="email"]').fill('admin@grievance.local');
    await page.locator('input[type="password"]').fill('Admin@12345');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/5174\/admin\/dashboard/, { timeout: 15_000 });

    // Open the account menu (trigger is the Button holding the user avatar + firstname).
    await page.getByRole('button').filter({ hasText: /System|Account|SA/i }).first().click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();

    // Logout clears localStorage and the useAuth hook flips to unauthenticated — the next
    // protected-route visit redirects to /login (still on 5174 since we logged out there).
    await expect(page).toHaveURL(/5174\/login|5174\/?$/, { timeout: 10_000 });
    const token = await page.evaluate(() => localStorage.getItem('ggs.token'));
    expect(token, 'token should be cleared after logout').toBeNull();
    await page.screenshot({ path: 'test-results/07-after-logout.png', fullPage: true });
  });

  test('grievance detail page shows the attachment URL', async ({ page }) => {
    const s = readState();
    if (!s.citizen || !s.grievanceId) {
      test.skip(true, 'needs state from specs 00+01');
      return;
    }
    const c = s.citizen;
    const id = s.grievanceId;
    // Confirm an attachment row exists in the DB (set by spec 01's multipart upload).
    const row = execSync(
      `"${PSQL}" "${DB}" -t -c "SELECT file_url FROM documents WHERE user_application_id = '${id}' LIMIT 1;"`,
      { shell: 'cmd.exe', encoding: 'utf-8' },
    ).trim();
    expect(row, 'attachment should be persisted').toBeTruthy();

    // The e2e citizen was promoted to OFFICER in spec 02, so view on the officer detail page.
    await login(page, c.email, c.password);
    await page.goto(`http://localhost:5174/officer/grievances/${id}`);
    await expect(page.getByText('E2E test grievance')).toBeVisible({ timeout: 10_000 });

    // Attachment filename from spec 01's upload. Backend now returns attachments[] in GrievanceResponse,
    // so the UI renders a Cloudinary link.
    await expect(page.getByText('Attachments').first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('sample.png').first()).toBeVisible();
    const link = page.getByRole('link', { name: /sample\.png/i }).first();
    const href = await link.getAttribute('href');
    expect(href, 'attachment link should point at Cloudinary').toContain('cloudinary');
    await page.screenshot({ path: 'test-results/07-attachment-visible.png', fullPage: true });
  });

  test('officer posts an internal remark that citizens cannot see', async ({ page, request }) => {
    const s = readState();
    if (!s.citizen || !s.grievanceId) {
      test.skip(true, 'needs state from spec 01');
      return;
    }
    const c = s.citizen;
    const id = s.grievanceId;

    // Call the officer-remark endpoint directly as the officer with { internal: true }.
    // The officer role was granted in spec 02.
    const officerLogin = await request.post('http://localhost:8080/api/v1/user/login', {
      data: { email: c.email, password: c.password },
    });
    const { token } = (await officerLogin.json()) as { token: string };

    const INTERNAL_BODY = 'E2E internal note — citizens must NOT see this';
    const postResp = await request.post(
      `http://localhost:8080/api/v1/grievance/${id}/remarks`,
      {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        data: { body: INTERNAL_BODY, internal: true },
      },
    );
    expect(postResp.status(), 'officer internal remark should 200').toBeLessThan(400);

    // The citizen UI (we're authed as the OFFICER after spec 02's role promotion — role is
    // OFFICER now, so navigate to the officer detail which DOES show internal remarks).
    await login(page, c.email, c.password);
    await page.goto(`http://localhost:5174/officer/grievances/${id}`);
    await expect(page.getByText(INTERNAL_BODY).first()).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/07-internal-remark-officer-sees.png', fullPage: true });

    // Now the critical half: a plain CITIZEN must NOT see the internal body.
    // Admin fetches a public-only remarks view by hitting the citizen endpoint.
    const citizenResp = await request.get(
      `http://localhost:8080/api/v1/grievance/${id}/remarks`,
      {
        headers: {
          Authorization: `Bearer ${await getCitizenToken(request)}`,
        },
      },
    );
    const remarks = (await citizenResp.json()) as Array<{ body: string; internal: boolean }>;
    const leaked = remarks.find((r) => r.body === INTERNAL_BODY);
    expect(leaked, 'citizen should NOT receive the internal remark').toBeUndefined();
  });
});

/**
 * Helper: create a brand-new citizen on the fly (ensures role=CITIZEN), return their JWT.
 * WHY: our e2e-* user was promoted to OFFICER in spec 02, so we can't use them to prove
 * "citizens don't see internal remarks". A fresh citizen is simpler than role-reverting.
 */
async function getCitizenToken(request: import('@playwright/test').APIRequestContext): Promise<string> {
  const email = `citizen-check-${Date.now()}@yopmail.com`;
  const password = 'Watcher@E2E99!';
  await request.post('http://localhost:8080/api/v1/user/register', {
    data: {
      email,
      password,
      firstname: 'Check',
      lastname: 'Citizen',
    },
  });
  execSync(
    `"${PSQL}" "${DB}" -c "UPDATE users SET is_enabled = TRUE WHERE email = '${email}';"`,
    { shell: 'cmd.exe' },
  );
  const loginResp = await request.post('http://localhost:8080/api/v1/user/login', {
    data: { email, password },
  });
  const { token } = (await loginResp.json()) as { token: string };
  return token;
}
