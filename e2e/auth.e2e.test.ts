import { test, expect } from '@playwright/test';

test.describe('Authentication Routes', () => {
  test('sign-in page renders the current auth form and recovery links', async ({ page }) => {
    await page.goto('/auth/signin');

    await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Forgot your password?' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign up here' })).toBeVisible();
  });

  test('sign-in route exposes recovery and sign-up destinations', async ({ page }) => {
    await page.goto('/auth/signin');

    const forgotPasswordLink = page.getByRole('link', { name: 'Forgot your password?' });
    const signUpLink = page.getByRole('link', { name: 'Sign up here' });

    await expect(forgotPasswordLink).toHaveAttribute('href', '/auth/forgot-password');
    await expect(signUpLink).toHaveAttribute('href', '/auth/signup');

    await page.goto('/auth/forgot-password');
    await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
  });

  test('sign-up page hides tenant id for admins and shows it for client accounts', async ({ page }) => {
    await page.goto('/auth/signup');

    await expect(page.getByLabel('Tenant ID')).toBeVisible();
    await page.getByLabel('Role').selectOption('admin');
    await expect(page.getByLabel('Tenant ID')).toBeHidden();

    await page.getByLabel('Role').selectOption('client');
    await expect(page.getByLabel('Tenant ID')).toBeVisible();
  });

  test('sign-up page renders the required account fields', async ({ page }) => {
    await page.goto('/auth/signup');

    await expect(page.locator('#name')).toBeVisible();
    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('#tenantId')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.locator('#confirmPassword')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible();
  });
});
