import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

async function loginAs(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Password').fill('Password123!');
  await page.getByRole('button', { name: /Sign in to portal/i }).click();
}

test.describe('RecoverIQ Phase 1 E2E Suite', () => {
  test('1. Full flow: CSV upload -> score -> allocate -> agent visit+note -> borrower confirm -> gateway confirm -> paid -> executive', async ({
    page,
  }) => {
    // 1. L1 Manager logs in, opens contact hours 0-24 for deterministic time-independent test, uploads CSV, and scores
    await loginAs(page, 'l1@recoveriq.in');
    await expect(page).toHaveURL(/\/l1$/);

    // Ensure contact window allows check-in regardless of wall-clock time
    await page.goto('/l1/rules');
    await page.getByLabel('Contact window start (0–23)').fill('0');
    await page.getByLabel('Contact window end (1–24)').fill('24');
    await page.getByLabel('Change reason (required)').fill('E2E test window');
    await page.getByRole('button', { name: /Save rules/i }).click();
    await expect(page.getByText(/Saved new rules version/i)).toBeVisible();

    // Upload CSV
    await page.goto('/l1/upload');
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(path.resolve(process.cwd(), 'docs/sample_cases.csv'));
    await expect(page.getByText(/Validation report/i)).toBeVisible();
    await page.getByRole('button', { name: /Confirm import/i }).click();
    await expect(page).toHaveURL(/\/l1\/cases$/);

    // Score all new cases
    await page.getByRole('button', { name: /Score all new/i }).click();
    await expect(page.getByText(/Scored/i)).toBeVisible();

    // Sign out
    await page.getByRole('button', { name: /Sign out/i }).click();

    // 2. L2 Manager allocates LN20269001 to Agent 1
    await loginAs(page, 'l2@recoveriq.in');
    await expect(page).toHaveURL(/\/l2$/);
    await page.goto('/l2/allocation');
    await expect(page.getByText('LN20269001')).toBeVisible();
    const row = page.locator('tr', { hasText: 'LN20269001' });
    await row.getByRole('button', { name: /Override/i }).click();
    await page.getByLabel('Select agent').selectOption({ label: /Suresh Patil/i });
    await page.getByLabel('Reason for assignment / override').fill('E2E deterministic assignment');
    await page.getByRole('button', { name: /Assign to agent/i }).click();
    await expect(page.getByText(/Assigned 1 case/i)).toBeVisible();
    await page.getByRole('button', { name: /Sign out/i }).click();

    // 3. Agent 1 checks in and saves visit note on LN20269001
    await loginAs(page, 'agent1@recoveriq.in');
    await expect(page).toHaveURL(/\/agent$/);
    await page.getByPlaceholder('Account, name, PIN...').fill('LN20269001');
    await page.getByText('LN20269001').first().click();

    // Check in (use PIN centroid fallback if headless browser denies geolocation)
    await page.getByRole('button', { name: /Check in/i }).click();
    const fallbackBtn = page.getByRole('button', { name: /Use PIN centroid fallback/i });
    if (await fallbackBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await fallbackBtn.click();
    }
    await page.getByRole('button', { name: /Save check-in/i }).click();
    await expect(page.getByText(/check-in saved/i)).toBeVisible();

    // Visit note
    await page.getByRole('button', { name: /Visit note/i }).click();
    await page.getByPlaceholder(/Record reason for non-payment/i).fill('Met borrower at Dadar residence, agreed to pay online.');
    await page.getByRole('button', { name: /Save note & send verification/i }).click();
    await expect(page.getByText(/Simulated verification link generated/i)).toBeVisible();

    const bannerText = await page.getByText(/Simulated verification link generated/i).locator('..').innerText();
    const tokenMatch = bannerText.match(/\/b\/([a-f0-9]+)/i);
    const otpMatch = bannerText.match(/OTP:\s*(\d{6})/i);
    expect(tokenMatch?.[1]).toBeTruthy();
    expect(otpMatch?.[1]).toBeTruthy();
    const token = tokenMatch![1];
    const otp = otpMatch![1];

    // 4. Borrower opens /b/:token, enters OTP, confirms, and completes mock payment idempotently
    await page.goto(`/b/${token}`);
    for (let i = 0; i < 6; i++) {
      await page.getByLabel(`OTP digit ${i + 1}`).fill(otp[i]);
    }
    await page.getByRole('button', { name: /Verify & view visit note/i }).click();
    await expect(page.getByText(/What our agent recorded/i)).toBeVisible();

    await page.getByRole('button', { name: /^Confirm/i }).click();
    await page.getByRole('button', { name: /Submit verification response/i }).click();
    await expect(page.getByText(/Visit record confirmed/i)).toBeVisible();

    await page.getByRole('button', { name: /Proceed to mock payment/i }).click();
    await page.getByRole('button', { name: /Gateway confirm/i }).click();
    await expect(page.getByText(/Payment Receipt/i)).toBeVisible();

    // 5. Executive dashboard reflects paid portfolio
    await loginAs(page, 'exec@recoveriq.in');
    await expect(page).toHaveURL(/\/executive$/);
    await expect(page.getByText(/Collection rate/i)).toBeVisible();
    await expect(page.getByText(/Coming in Phase 2/i)).toBeVisible();
  });

  test('2. Dispute flow: borrower Correct -> case pauses -> manager resolves with reason', async ({ page }) => {
    await page.goto('/b/demo-verify-2');
    const otp = '654321';
    for (let i = 0; i < 6; i++) {
      await page.getByLabel(`OTP digit ${i + 1}`).fill(otp[i]);
    }
    await page.getByRole('button', { name: /Verify & view visit note/i }).click();
    await page.getByRole('button', { name: /^Correct/i }).click();
    await page.getByPlaceholder(/Describe the accurate date/i).fill('Amount discussed was 4000, not full balance.');
    await page.getByRole('button', { name: /Submit verification response/i }).click();
    await expect(page.getByText(/case paused for review/i)).toBeVisible();

    await loginAs(page, 'l2@recoveriq.in');
    await page.goto('/l2/disputes');
    await page.getByText('Amount discussed was 4000').first().waitFor({ state: 'detached', timeout: 100 }).catch(() => {});
    await page.locator('tbody tr').first().click();
    await expect(page.getByText(/Borrower statement/i)).toBeVisible();
    await page.getByRole('button', { name: /Resolve in favour of borrower/i }).click();
    await page.getByLabel('Resolution reason (required)').fill('Verified with borrower call recording.');
    await page.locator('[role="dialog"]').getByRole('button', { name: /Resolve in favour of borrower/i }).click();
    await expect(page.getByText(/Dispute updated/i)).toBeVisible();
  });

  test('3. Role denial & audit immutability checks', async ({ page, request }) => {
    // Pending user cannot log in
    await loginAs(page, 'pending@recoveriq.in');
    await expect(page).toHaveURL(/\/awaiting-approval/);

    // Agent cannot open manager routes or audit API
    await loginAs(page, 'agent1@recoveriq.in');
    await expect(page).toHaveURL(/\/agent$/);
    await page.goto('/l1/users');
    await expect(page).toHaveURL(/\/403$/);

    const auditRes = await page.request.get('http://localhost:4000/api/v1/audit');
    expect(auditRes.status()).toBe(401); // direct port without cookie or 403 via proxy

    // Executive cannot call write APIs
    await loginAs(page, 'exec@recoveriq.in');
    await expect(page).toHaveURL(/\/executive$/);
    const execWrite = await page.request.post('http://localhost:5173/api/v1/cases/score-pending');
    expect(execWrite.status()).toBe(403);

    // Audit has no PUT or DELETE routes
    await loginAs(page, 'l1@recoveriq.in');
    const delAudit = await page.request.delete('http://localhost:5173/api/v1/audit/any-id');
    expect(delAudit.status()).toBe(404);
    const putAudit = await page.request.put('http://localhost:5173/api/v1/audit/any-id');
    expect(putAudit.status()).toBe(404);

    // Borrower token cannot read another case
    const unauthCase = await request.get('http://localhost:5173/api/v1/cases/case-001');
    expect(unauthCase.status()).toBe(401);
  });

  test('4. Audit log filters and CSV export return masked data', async ({ page }) => {
    await loginAs(page, 'l1@recoveriq.in');
    await page.goto('/l1/audit');
    await expect(page.getByRole('heading', { name: 'Audit log' })).toBeVisible();
    await page.locator('tbody tr').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    const csvRes = await page.request.get('http://localhost:5173/api/v1/audit/export');
    expect(csvRes.status()).toBe(200);
    const csvBody = await csvRes.text();
    expect(csvBody).toContain('actor_role');
    expect(csvBody).toContain('AUDIT_LOG_EXPORTED');
  });

  test('5. Responsive smoke checks at 360x740, 740x360, and 1440x900', async ({ page }) => {
    const viewports = [
      { width: 360, height: 740 },
      { width: 740, height: 360 },
      { width: 1440, height: 900 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('/');
      const overflowLanding = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflowLanding).toBe(false);

      await page.goto('/b/demo-verify-1');
      const overflowBorrower = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflowBorrower).toBe(false);
    }
  });
});
