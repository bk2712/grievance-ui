import { expect, test } from '@playwright/test';
import { execSync } from 'node:child_process';
import { login, logout } from './helpers';
import { readState } from './shared-state';

/**
 * Spec 03 — Officer: pick up a grievance, run it through the lifecycle.
 */
test.describe.serial('03 — Officer flow', () => {
  test('officer dashboard loads for the promoted user', async ({ page }) => {
    const c = readState().citizen!;
    await login(page, c.email, c.password);
    await expect(page).toHaveURL(/\/officer\/dashboard/, { timeout: 15_000 });
    await page.screenshot({ path: 'test-results/03-officer-dashboard.png', fullPage: true });
  });

  test('assigns the grievance to the officer (via SQL, deterministic)', async () => {
    const s = readState();
    const id = s.grievanceId!;
    const email = s.citizen!.email;
    const sql = `
      UPDATE user_applications
      SET assigned_officer_id = (SELECT id FROM users WHERE email = '${email}'),
          status = 'ASSIGNED',
          updated_at = NOW()
      WHERE id = '${id}';
      INSERT INTO grievance_status_history (grievance_id, from_status, to_status, changed_by, changed_at, remarks)
      VALUES ('${id}', 'SUBMITTED', 'ASSIGNED',
              (SELECT id FROM users WHERE email = '${email}'), NOW(),
              'Assigned via E2E test');
    `;
    const PSQL = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
    execSync(
      `"${PSQL}" "postgresql://postgres:bhavesh%4027@localhost:5432/govt_grievance_system" -c "${sql.replace(/\n/g, ' ')}"`,
      { stdio: 'inherit', shell: 'cmd.exe' },
    );
  });

  test('transitions grievance ASSIGNED → IN_PROGRESS via UI', async ({ page }) => {
    const s = readState();
    const c = s.citizen!;
    const id = s.grievanceId!;
    await login(page, c.email, c.password);
    await page.goto(`http://localhost:5174/officer/grievances/${id}`);
    await expect(page.getByText('E2E test grievance')).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/03-officer-detail-before.png', fullPage: true });

    // The "New status" label uniquely identifies the status Select.
    const statusSelect = page.getByLabel('New status');
    await expect(statusSelect).toBeVisible();
    await statusSelect.click();
    // humanizeStatus("IN_PROGRESS") → "In progress"
    await page.getByRole('option', { name: 'In progress' }).click();
    await page.getByLabel('Note (optional)').fill('Starting investigation');
    await page.getByRole('button', { name: /save update/i }).click();
    // Toast + status badge should flip to "In progress"
    await expect(page.getByText(/status updated/i).first()).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/03-officer-in-progress.png', fullPage: true });
  });

  test('transitions IN_PROGRESS → RESOLVED', async ({ page }) => {
    const s = readState();
    const c = s.citizen!;
    const id = s.grievanceId!;
    await login(page, c.email, c.password);
    await page.goto(`http://localhost:5174/officer/grievances/${id}`);
    await expect(page.getByText('E2E test grievance')).toBeVisible({ timeout: 10_000 });

    const statusSelect = page.getByLabel('New status');
    await expect(statusSelect).toBeVisible();
    await statusSelect.click();
    await page.getByRole('option', { name: 'Resolved' }).click();
    await page.getByLabel('Note (optional)').fill('Resolved to satisfaction');
    await page.getByRole('button', { name: /save update/i }).click();
    await expect(page.getByText(/status updated/i).first()).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/03-officer-resolved.png', fullPage: true });
    await logout(page);
  });
});
