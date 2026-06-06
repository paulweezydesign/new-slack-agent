import { test, expect } from '@playwright/test';

test.describe('Homepage Demo Experience', () => {
  test('homepage renders the hero copy and demo agent roster', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByTestId('homepage-hero')).toContainText('Autonomous Delivery Platform');
    await expect(page.getByRole('heading', { name: 'Multi-Agent Dev Firm' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Available Agents' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Agent Testing' })).toBeVisible();

    await expect(page.getByTestId('agent-card')).toHaveCount(6);
    await expect(page.getByRole('button', { name: 'Project Manager Agent' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Social Media Agent' })).toBeVisible();
  });

  test('selecting a different agent updates the demo response', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Designer Agent' }).click();
    await expect(page.getByTestId('selected-agent-name')).toContainText('Designer Agent');
    await expect(page.getByTestId('selected-agent-type')).toContainText('designer');

    await page.getByTestId('test-agent-button').click();
    await expect(page.getByTestId('test-agent-button')).toHaveText('Testing Agent...');
    await expect(page.getByTestId('agent-response')).toContainText("Hello! I'm the Designer Agent.");
    await expect(page.getByTestId('agent-response')).toContainText('ui_design');
  });

  test('system status reflects initialized demo agents', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByTestId('system-status')).toContainText('System Status');
    await expect(page.getByTestId('active-agent-count')).toHaveText('6');
    await expect(page.getByTestId('system-status')).toContainText('TypeScript');
    await expect(page.getByTestId('system-status')).toContainText('Next.js');
    await expect(page.getByTestId('system-status')).toContainText('Agent SDK Ready');
  });
});
