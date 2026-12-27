const { test, expect } = require('@playwright/test');

test.describe('D1 institutional design showcase', () => {
  test('loads the development showcase with official tokens, icons, and illustrative labels', async ({ page }) => {
    await page.goto('/#/design-system', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: /Institutional design system/i })).toBeVisible();
    await expect(page.getByText(/Development-only design showcase/i)).toBeVisible();
    await expect(page.getByText(/Illustrative composition/i).first()).toBeVisible();
    await expect(page.getByText('$428B')).toHaveCount(0);
    await expect(page.getByText('100+')).toHaveCount(0);

    const tokens = await page.locator('.fi-design').evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        ivory: style.getPropertyValue('--fi-ivory').trim(),
        midnight: style.getPropertyValue('--fi-midnight').trim(),
        bronze: style.getPropertyValue('--fi-bronze').trim(),
        stone: style.getPropertyValue('--fi-stone').trim(),
        slate: style.getPropertyValue('--fi-slate').trim(),
        bronzeText: style.getPropertyValue('--fi-bronze-text').trim(),
        muted: style.getPropertyValue('--fi-muted-text').trim(),
      };
    });
    expect(tokens).toEqual({
      ivory: '#F5F2EB',
      midnight: '#102331',
      bronze: '#927545',
      stone: '#E5E0D7',
      slate: '#64717C',
      bronzeText: '#765B31',
      muted: '#505D68',
    });

    for (const name of [
      'Food safety', 'Water quality', 'Cybersecurity', 'Diplomacy', 'Immigration',
      'Weather alerts', 'Scientific research', 'Aviation safety', 'Emergency response',
      'Disease surveillance', 'Legal rights', 'National statistics',
    ]) {
      await expect(page.locator('#icons').getByText(name, { exact: true })).toBeVisible();
    }
  });

  test('switches the showcase to French and keeps long labels usable', async ({ page }) => {
    await page.goto('/#/design-system', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'FR', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Système de conception institutionnelle/i })).toBeVisible();
    await expect(page.getByText('Calculateur d’impôt').first()).toBeVisible();
    await expect(page.getByText('Explorateur de données probantes').first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-CA');
    await expect(page.locator('.fi-design')).toHaveAttribute('lang', 'fr-CA');
  });

  test('supports keyboard access for dialog, tabs, and a zero slider value', async ({ page }) => {
    await page.goto('/#/design-system', { waitUntil: 'domcontentloaded' });
    const slider = page.getByLabel(/Illustrative spending factor/i);
    await expect(slider).toHaveValue('0');
    await slider.focus();
    await expect(slider).toBeFocused();

    await page.getByRole('tab', { name: 'Overview' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true');

    await page.getByRole('button', { name: /Open confirmation dialog/i }).click();
    const dialog = page.getByRole('dialog', { name: /Replace the illustrative scenario/i });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('does not change the live calculator or simulator routes', async ({ page }) => {
    await page.goto('/#/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.main-title')).toBeVisible();
    await expect(page.locator('.fi-design')).toHaveCount(0);

    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: /Budget Simulator/i })).toBeVisible();
    await expect(page.locator('.fi-design')).toHaveCount(0);
  });
});
