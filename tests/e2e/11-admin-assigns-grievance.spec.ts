import { expect, test } from '@playwright/test';
import { execSync } from 'node:child_process';
import { invalidateToken, login, timestamp } from './helpers';

/**
 * Spec 11 — Admin visits /admin/grievances, opens detail, assigns an officer via UI.
 */

const PSQL = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
const DB = 'postgresql://postgres:bhavesh%4027@localhost:5432/govt_grievance_system';

test.describe.serial('11 — Admin assigns a grievance via UI', () => {
  const ts = timestamp();
  const citizenEmail = `assign-citizen-${ts}@gov.local`;
  const officerEmail = `assign-officer-${ts}@gov.local`;
  const password = 'Assign@E2e123!';
  const grievanceTitle = `Assign test ${ts}`;
  let grievanceId = '';

  test('seed: citizen + grievance + officer', async ({ request }) => {
    // Register citizen
    await request.post('http://localhost:8080/api/v1/user/register', {
      data: { email: citizenEmail, password, firstname: 'Assign', lastname: 'Citizen' },
    });
    execSync(
      `"${PSQL}" "${DB}" -c "UPDATE users SET is_enabled = TRUE WHERE email = '${citizenEmail}';"`,
      { shell: 'cmd.exe' },
    );

    const citizenLogin = await request.post('http://localhost:8080/api/v1/user/login', {
      data: { email: citizenEmail, password },
    });
    const { token: citizenToken } = (await citizenLogin.json()) as { token: string };

    // Submit grievance (no department — we'll let admin assign anyone)
    const grievanceJson = JSON.stringify({
      title: grievanceTitle,
      description: 'E2E test grievance for admin-assigns-via-UI spec.',
      priority: 'MEDIUM',
    });
    const submitResp = await request.post('http://localhost:8080/api/v1/grievance/submit', {
      headers: { Authorization: `Bearer ${citizenToken}` },
      multipart: {
        grievance: {
          name: 'grievance.json',
          mimeType: 'application/json',
          buffer: Buffer.from(grievanceJson),
        },
      },
    });
    const grievance = (await submitResp.json()) as { id: string };
    grievanceId = grievance.id;

    // Admin creates an officer (any department)
    const adminLogin = await request.post('http://localhost:8080/api/v1/user/login', {
      data: { email: 'admin@grievance.local', password: 'Admin@12345' },
    });
    const { token: adminToken } = (await adminLogin.json()) as { token: string };

    const deptsResp = await request.get('http://localhost:8080/api/v1/admin/departments', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const depts = (await deptsResp.json()) as { id: number }[];

    const createResp = await request.post('http://localhost:8080/api/v1/admin/users', {
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      data: {
        email: officerEmail,
        firstname: 'Assign',
        lastname: 'Officer',
        role: 'OFFICER',
        departmentId: depts[0].id,
        designation: 'Officer',
        temporaryPassword: password,
      },
    });
    expect(createResp.status()).toBeLessThan(400);
  });

  test('admin opens grievances page, filters, opens detail, assigns officer', async ({
    page,
  }) => {
    await login(page, 'admin@grievance.local', 'Admin@12345');
    await page.goto('http://localhost:5174/admin/grievances');

    // Filter down to our grievance by title search
    await page.getByPlaceholder(/search title or description/i).fill(grievanceTitle);
    await expect(page.getByText(grievanceTitle).first()).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/11-admin-list.png', fullPage: true });

    // Click the row to open detail
    await page.getByText(grievanceTitle).first().click();
    await expect(page).toHaveURL(/\/admin\/grievances\/[0-9a-f-]{36}/, { timeout: 10_000 });
    await expect(page.getByText(grievanceTitle).first()).toBeVisible();

    // Open the Assign dialog
    await page.getByRole('button', { name: /assign officer/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Pick the officer from the Select (scoped to the dialog)
    await dialog.getByRole('combobox').first().click();
    await page.getByRole('option').filter({ hasText: officerEmail }).click();

    // WHY the scope: the page-level button is "Assign officer", the dialog's submit is "Assign".
    // Without scoping, Playwright picks the first match and re-opens the dialog.
    await dialog.getByRole('button', { name: /^assign$/i }).click();
    await expect(page.getByText(/officer assigned/i).first()).toBeVisible({ timeout: 10_000 });

    // Dialog closes on success
    await expect(dialog).not.toBeVisible({ timeout: 5_000 });
    await page.screenshot({ path: 'test-results/11-admin-after-assign.png', fullPage: true });
  });

  test('officer now sees the grievance in their queue', async ({ page }) => {
    invalidateToken(officerEmail);  // force fresh login (role could have been cached)
    await login(page, officerEmail, password);
    await page.goto('http://localhost:5174/officer/queue');
    // Scope to table row — mobile cards (hidden on desktop) also carry the text.
    await expect(
      page.getByRole('row').filter({ hasText: grievanceTitle }),
    ).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/11-officer-sees-it.png', fullPage: true });
  });

  test('cleanup', async () => {
    invalidateToken(citizenEmail);
    invalidateToken(officerEmail);
    execSync(
      `"${PSQL}" "${DB}" -c "DELETE FROM grievance_status_history WHERE grievance_id = '${grievanceId}'; DELETE FROM user_applications WHERE id = '${grievanceId}'; DELETE FROM email_details WHERE user_id IN (SELECT id FROM users WHERE email IN ('${citizenEmail}','${officerEmail}')); DELETE FROM officer_profile WHERE user_id = (SELECT id FROM users WHERE email = '${officerEmail}'); DELETE FROM users WHERE email IN ('${citizenEmail}','${officerEmail}');"`,
      { shell: 'cmd.exe' },
    );
  });
});
