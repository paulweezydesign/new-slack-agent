import { test, expect } from '@playwright/test';

test.describe('App Routing And Health', () => {
  test('health endpoint returns an application status payload', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.ok()).toBeTruthy();

    const payload = await response.json();
    expect(payload.status).toBe('OK');
    expect(payload.service).toBe('Multi-Agent Dev Firm');
    expect(payload.environment).toBe('development');
    expect(payload.checks.nextjs).toContain('Server running');
  });

  test('dashboard route redirects unauthenticated users to sign in', async ({ page }) => {
    await page.goto('/dashboard');

    await page.waitForURL(/\/auth\/signin$/, { timeout: 10000 });
    await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();
  });

  test('homepage remains usable on narrow viewports', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Multi-Agent Dev Firm' })).toBeVisible();
    await expect(page.getByTestId('agent-card')).toHaveCount(6);
    await expect(page.getByTestId('test-agent-button')).toBeVisible();
  });
});
