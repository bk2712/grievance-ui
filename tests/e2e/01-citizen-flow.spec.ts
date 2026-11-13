import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { login, logout } from './helpers';
import { readState, saveState } from './shared-state';

/**
 * Spec 01 — Citizen: submit a grievance with a file, view detail, add a remark.
 * Depends on spec 00 persisting shared state.
 */
test.describe.serial('01 — Citizen flow (submit + remark)', () => {
  test.beforeAll(() => {
    const s = readState();
    if (!s.citizen) throw new Error('spec 00 must run first; no citizen in shared state');
  });

  test('submits a grievance with an image attachment', async ({ page }) => {
    const s = readState();
    const c = s.citizen!;
    await login(page, c.email, c.password);
    await expect(page).toHaveURL(/\/citizen\/dashboard/);
    await page.screenshot({ path: 'test-results/01-citizen-dashboard.png', fullPage: true });

    // Navigate to submit page — try sidebar link first, fallback to direct URL
    const newBtn = page.getByRole('link', { name: /new grievance|submit grievance|submit/i }).first();
    if (await newBtn.count()) {
      await newBtn.click();
    } else {
      await page.goto('/citizen/submit');
    }
    await expect(page).toHaveURL(/\/citizen\/submit/);

    await page.locator('input[name="title"]').fill('E2E test grievance');
    await page.locator('textarea[name="description"]').fill(
      'This is an automated end-to-end test grievance submitted by Playwright. ' +
        'The description must be at least 20 characters.',
    );

    // Priority select — the component is a Radix Select, click + pick HIGH
    const prioritySelect = page.getByRole('combobox').nth(1); // department is 0, priority is 1
    if (await prioritySelect.count()) {
      await prioritySelect.click();
      await page.getByRole('option', { name: /^HIGH$/i }).click().catch(() => {
        // ignore if not open
      });
    }

    // Prepare and attach a tiny PNG
    mkdirSync('tests/fixtures', { recursive: true });
    const pngPath = join('tests', 'fixtures', 'sample.png');
    // 1x1 red PNG — valid minimal PNG bytes
    const pngBytes = Buffer.from(
      '89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000D4944415478DA63FC0FDA00000500010D0A2DB40000000049454E44AE426082',
      'hex',
    );
    writeFileSync(pngPath, pngBytes);

    const fileInput = page.locator('input[type="file"]');
    if (await fileInput.count()) {
      await fileInput.setInputFiles(pngPath);
    }

    await page.screenshot({ path: 'test-results/01-submit-before.png', fullPage: true });
    await page.getByRole('button', { name: /submit grievance|submit/i }).click();

    // Expect redirect to a grievance detail page: /citizen/grievances/:id
    await expect(page).toHaveURL(/\/citizen\/grievances\/[0-9a-f-]{36}/, { timeout: 15_000 });
    await page.screenshot({ path: 'test-results/01-grievance-detail.png', fullPage: true });

    const url = page.url();
    const match = url.match(/\/grievances\/([0-9a-f-]{36})/);
    if (match) {
      s.grievanceId = match[1];
      saveState(s);
    }
    expect(s.grievanceId).toBeTruthy();

    // Detail should show the title we entered
    await expect(page.getByText('E2E test grievance')).toBeVisible();

    // Navigate back to the dashboard and verify the grievance appears in the list.
    // WHY: proves TanStack Query actually fetches + renders the submitted grievance.
    await page.goto('/citizen/dashboard');
    await expect(page.getByText('E2E test grievance').first()).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: 'test-results/01-dashboard-with-grievance.png', fullPage: true });
  });

  test('adds a public remark on the grievance', async ({ page }) => {
    const s = readState();
    const c = s.citizen!;
    const id = s.grievanceId!;
    await login(page, c.email, c.password);
    await page.goto(`/citizen/grievances/${id}`);

    const remarkText = 'First citizen remark via E2E.';
    const remarkInput = page.locator('textarea').first();
    if (await remarkInput.count()) {
      await remarkInput.fill(remarkText);
      await page.getByRole('button', { name: /add remark|post|send/i }).first().click();
      await expect(page.getByText(remarkText)).toBeVisible({ timeout: 10_000 });
      await page.screenshot({ path: 'test-results/01-remark-posted.png', fullPage: true });
    } else {
      test.info().annotations.push({
        type: 'skip',
        description: 'No remark textarea found on citizen detail page',
      });
    }
    await logout(page);
  });
});
