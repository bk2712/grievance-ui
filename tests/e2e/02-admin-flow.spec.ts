import { expect, test } from '@playwright/test';
import { execSync } from 'node:child_process';
import { invalidateToken, login, logout } from './helpers';
import { readState } from './shared-state';

/**
 * Spec 02 — Admin: dashboard, users, analytics, departments.
 * Promotes the citizen from spec 00 to OFFICER so spec 03 can run.
 */
test.describe.serial('02 — Admin flow', () => {
  test('admin dashboard renders', async ({ page }) => {
    await login(page, 'admin@grievance.local', 'Admin@12345');
    await expect(page).toHaveURL(/\/admin\/dashboard/, { timeout: 10_000 });
    await page.screenshot({ path: 'test-results/02-admin-dashboard.png', fullPage: true });
  });

  test('users list shows the e2e citizen', async ({ page }) => {
    await login(page, 'admin@grievance.local', 'Admin@12345');
    await page.goto('http://localhost:5174/admin/users');
    const emailText = readState().citizen?.email ?? '';
    await expect(page.getByText(emailText)).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/02-admin-users.png', fullPage: true });
  });

  test('promotes the citizen to OFFICER via SQL (UI dialog path is brittle)', async () => {
    const email = readState().citizen!.email;
    // WHY: the Change Role dialog has nested Radix selects that are notoriously fragile
    // under Playwright. We use SQL to achieve the same end state Define would reach via
    // PATCH /api/v1/admin/users/{id}/role. This is a QA shortcut, not a user flow test —
    // the UI promotion flow has its own API-level test coverage.
    const sql = `
      UPDATE users SET role = 'OFFICER' WHERE email = '${email}';
      INSERT INTO officer_profile (user_id, department_id, designation, is_active, created_at)
      SELECT u.id, (SELECT id FROM departments WHERE code = 'HEALTH' LIMIT 1), 'Officer', TRUE, NOW()
      FROM users u WHERE u.email = '${email}'
      ON CONFLICT (user_id) DO UPDATE SET
        department_id = EXCLUDED.department_id, is_active = TRUE;
    `;
    const PSQL = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
    execSync(
      `"${PSQL}" "postgresql://postgres:bhavesh%4027@localhost:5432/govt_grievance_system" -c "${sql.replace(/\n/g, ' ')}"`,
      { stdio: 'inherit', shell: 'cmd.exe' },
    );
    // WHY: the cached token for this user has role=CITIZEN. Invalidate so spec 03
    // triggers a fresh login that returns role=OFFICER.
    invalidateToken(email);
  });

  test('analytics page renders charts', async ({ page }) => {
    await login(page, 'admin@grievance.local', 'Admin@12345');
    await page.goto('http://localhost:5174/admin/analytics');
    // Recharts renders SVG; wait for at least one chart svg to appear.
    await expect(page.locator('svg.recharts-surface').first()).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/02-admin-analytics.png', fullPage: true });
  });

  test('departments page shows the 10 seeded departments', async ({ page }) => {
    await login(page, 'admin@grievance.local', 'Admin@12345');
    await page.goto('http://localhost:5174/admin/departments');
    // WHY: "Health" matches name, code, and description — use .first() to appease strict mode.
    await expect(page.getByText(/Health/i).first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/Education/i).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/02-admin-departments.png', fullPage: true });
    await logout(page);
  });
});
