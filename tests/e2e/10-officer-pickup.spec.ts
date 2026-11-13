import { expect, test } from '@playwright/test';
import { execSync } from 'node:child_process';
import { invalidateToken, login, timestamp } from './helpers';

/**
 * Spec 10 — Officer self-picks-up an unassigned grievance from the Open tab.
 *
 * Full UI click-path:
 *   1. Admin creates a new citizen + submits a grievance in SANITATION
 *      (we need an unassigned grievance in a dept the officer belongs to)
 *   2. Admin creates a new officer in that same department
 *   3. Officer logs in → /officer/queue
 *   4. Switches to the "Open in my department" tab
 *   5. Clicks the "Pick up" button on the unassigned grievance
 *   6. Switches back to "My queue" tab — grievance now appears there
 *
 * Cleans up all its own fixtures at the end.
 */

const PSQL = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
const DB = 'postgresql://postgres:bhavesh%4027@localhost:5432/govt_grievance_system';

test.describe.serial('10 — Officer picks up open grievance', () => {
  const ts = timestamp();
  const citizenEmail = `pickup-citizen-${ts}@gov.local`;
  const officerEmail = `pickup-officer-${ts}@gov.local`;
  const password = 'Pickup@E2e123!';
  const grievanceTitle = `Pickup test ${ts}`;

  test('seed: create citizen + submit grievance + create officer in same dept', async ({
    request,
  }) => {
    // 1. Create citizen via public API (no admin needed)
    const regResp = await request.post('http://localhost:8080/api/v1/user/register', {
      data: {
        email: citizenEmail,
        password,
        firstname: 'Pick',
        lastname: 'Citizen',
      },
    });
    expect(regResp.status()).toBeLessThan(400);

    // 2. Enable citizen (simulate email verification)
    execSync(
      `"${PSQL}" "${DB}" -c "UPDATE users SET is_enabled = TRUE WHERE email = '${citizenEmail}';"`,
      { shell: 'cmd.exe' },
    );

    // 3. Login as citizen + submit a grievance in SANITATION
    const citizenLogin = await request.post('http://localhost:8080/api/v1/user/login', {
      data: { email: citizenEmail, password },
    });
    const { token: citizenToken } = (await citizenLogin.json()) as { token: string };

    // Find SANITATION dept id
    const depts = await request.get('http://localhost:8080/api/v1/admin/users', {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    // ^ citizen can't hit /admin/users (will 403). Use the public endpoint instead.
    void depts;
    const deptsPublic = await request.get('http://localhost:8080/api/v1/departments', {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    const deptList = (await deptsPublic.json()) as { id: number; code: string }[];
    const sanitation = deptList.find((d) => d.code === 'SANITATION');
    expect(sanitation, 'SANITATION dept must exist').toBeTruthy();

    // Submit multipart grievance
    const form = new FormData();
    const grievanceJson = JSON.stringify({
      title: grievanceTitle,
      description: 'Overflowing drain near school playground — children walking through it daily.',
      departmentId: sanitation!.id,
      priority: 'HIGH',
    });
    form.append('grievance', new Blob([grievanceJson], { type: 'application/json' }));
    const submitResp = await request.post('http://localhost:8080/api/v1/grievance/submit', {
      headers: { Authorization: `Bearer ${citizenToken}` },
      multipart: { grievance: { name: 'grievance.json', mimeType: 'application/json', buffer: Buffer.from(grievanceJson) } },
    });
    expect(submitResp.status()).toBeLessThan(400);

    // 4. Admin creates officer in SANITATION
    const adminLogin = await request.post('http://localhost:8080/api/v1/user/login', {
      data: { email: 'admin@grievance.local', password: 'Admin@12345' },
    });
    const { token: adminToken } = (await adminLogin.json()) as { token: string };

    const createResp = await request.post('http://localhost:8080/api/v1/admin/users', {
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      data: {
        email: officerEmail,
        firstname: 'Pick',
        lastname: 'Officer',
        role: 'OFFICER',
        departmentId: sanitation!.id,
        designation: 'Field Officer',
        temporaryPassword: password,
      },
    });
    expect(createResp.status(), 'create officer').toBeLessThan(400);
  });

  test('officer sees grievance in Open tab + picks it up', async ({ page }) => {
    await login(page, officerEmail, password);
    await page.goto('http://localhost:5174/officer/queue');

    // Switch to the "Open in my department" tab
    await page.getByRole('tab', { name: /open in my department/i }).click();

    // Both desktop table + mobile cards render concurrently (responsive classes). Scope to the
    // table row so we don't match the hidden-on-desktop mobile card copy.
    const tableRow = page.getByRole('row').filter({ hasText: grievanceTitle });
    await expect(tableRow).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/10-open-tab.png', fullPage: true });

    await tableRow.getByRole('button', { name: /pick up/i }).click();

    await expect(page.getByText(/assigned to you/i).first()).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/10-after-pickup.png', fullPage: true });

    // Switch back to My queue — grievance now there
    await page.getByRole('tab', { name: /my queue/i }).click();
    await expect(
      page.getByRole('row').filter({ hasText: grievanceTitle }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test('cleanup', async () => {
    // Invalidate any cached tokens for these users
    invalidateToken(citizenEmail);
    invalidateToken(officerEmail);

    execSync(
      `"${PSQL}" "${DB}" -c "DELETE FROM grievance_status_history WHERE changed_by IN (SELECT id FROM users WHERE email IN ('${citizenEmail}','${officerEmail}')); DELETE FROM user_applications WHERE user_id = (SELECT id FROM users WHERE email = '${citizenEmail}'); DELETE FROM email_details WHERE user_id IN (SELECT id FROM users WHERE email IN ('${citizenEmail}','${officerEmail}')); DELETE FROM officer_profile WHERE user_id = (SELECT id FROM users WHERE email = '${officerEmail}'); DELETE FROM users WHERE email IN ('${citizenEmail}','${officerEmail}');"`,
      { shell: 'cmd.exe' },
    );
  });
});
