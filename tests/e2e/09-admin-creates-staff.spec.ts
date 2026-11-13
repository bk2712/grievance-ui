import { expect, test } from '@playwright/test';
import { execSync } from 'node:child_process';
import { timestamp } from './helpers';

/**
 * Spec 09 — Admin creates a staff account via the UI.
 *
 * Full click-path:
 *   1. Admin logs into the staff portal (5174)
 *   2. Navigates to /admin/users
 *   3. Clicks "+ New Staff"
 *   4. Fills the dialog (email, name, role=OFFICER, department, password)
 *   5. Saves → row appears in the table
 *   6. Logs out
 *   7. New officer logs in on the staff portal → lands on /officer/dashboard
 *
 * This spec is the sole "citizens cannot self-signup as staff" proof — the entire path
 * from zero to functioning officer account happens through admin UI only.
 */

const PSQL = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
const DB = 'postgresql://postgres:bhavesh%4027@localhost:5432/govt_grievance_system';

test.describe.serial('09 — Admin creates staff account via UI', () => {
  const ts = timestamp();
  const email = `staff-${ts}@gov.local`;
  const password = 'Officer@E2e123!';

  test('admin uses the + New Staff dialog to create an officer', async ({ page }) => {
    // Direct UI login (we deliberately don't use the API helper here — want to prove the
    // full click-path works end-to-end on the staff portal).
    await page.goto('http://localhost:5174/login');
    await page.locator('input[type="email"]').fill('admin@grievance.local');
    await page.locator('input[type="password"]').fill('Admin@12345');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/5174\/admin\/dashboard/, { timeout: 15_000 });

    await page.goto('http://localhost:5174/admin/users');
    // Wait for the "+ New Staff" button to render — more reliable than looking for a heading
    // because shadcn CardTitle renders as a div, not an h1/h2.
    await expect(page.getByRole('button', { name: /new staff/i })).toBeVisible({
      timeout: 10_000,
    });

    // Open the dialog
    await page.getByRole('button', { name: /new staff/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Fill form
    await page.locator('#cs-email').fill(email);
    await page.locator('#cs-first').fill('Jane');
    await page.locator('#cs-last').fill('Officer');

    // Role defaults to OFFICER — leave it. Pick the first department from the Select.
    const deptSelect = page.getByRole('combobox').filter({ hasText: /select department|department/i }).first();
    await deptSelect.click();
    // Pick the first available department option (any option)
    await page.getByRole('option').first().click();

    await page.locator('#cs-designation').fill('Field Officer');
    await page.locator('#cs-pw').fill(password);

    await page.screenshot({ path: 'test-results/09-create-staff-dialog.png', fullPage: true });
    await page.getByRole('button', { name: /^create$/i }).click();

    // Success toast + dialog closes + row appears
    await expect(page.getByText(/staff account created|can now sign in/i).first()).toBeVisible({
      timeout: 10_000,
    });
    // WHY: the email appears in both the toast and the new table row — use .first() to appease strict mode.
    await expect(page.getByText(email).first()).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/09-after-create.png', fullPage: true });
  });

  test('new officer can log in on the staff portal', async ({ page }) => {
    await page.goto('http://localhost:5174/login');
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/5174\/officer\/dashboard/, { timeout: 15_000 });
    await page.screenshot({ path: 'test-results/09-new-officer-dashboard.png', fullPage: true });
  });

  test('cleanup — remove the created staff user', async () => {
    // WHY: so re-running the suite doesn't accumulate test staff rows. Email was unique
    // per run (uses timestamp()), but we clean up to leave the DB tidy.
    execSync(
      `"${PSQL}" "${DB}" -c "DELETE FROM officer_profile WHERE user_id = (SELECT id FROM users WHERE email = '${email}'); DELETE FROM users WHERE email = '${email}';"`,
      { shell: 'cmd.exe', stdio: 'inherit' },
    );
  });
});
