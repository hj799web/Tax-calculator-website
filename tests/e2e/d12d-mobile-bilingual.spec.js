const { test, expect } = require('@playwright/test');
const { snapshot } = require('./fiscal-fixtures');

const current = snapshot(2026);

const BEFORE_ONTARIO_80000 = {
  takeHome: '$60,047.94',
  federalTax: '$9,552.31',
};

async function dismissTaxPopup(page) {
  const later = page.getByRole('button', { name: /Maybe later|Plus tard/i });
  await later.waitFor({ state: 'visible', timeout: 1500 }).catch(() => {});
  if (await later.isVisible().catch(() => false)) {
    await later.click();
  }
}

async function fillOntario(page) {
  await page.goto('/#/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /2025 income|revenus de 2025/i }).click();
  await page.locator('.select-region').selectOption({ label: 'Ontario' });
  const income = page.locator('#employmentIncome');
  await income.fill('80000');
  await income.blur();
  await expect(page.locator('[data-result="takeHome"]')).toBeVisible();
  await dismissTaxPopup(page);
}

test.describe('D1.2D mobile, bilingual, and accessibility review', () => {
  test('keeps salary frequencies visible at 320px without clipping overflow', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/#/', { waitUntil: 'domcontentloaded' });
    const hourly = page.locator('.salary-option').filter({ hasText: /Hourly|Horaire/ });
    await expect(hourly).toBeVisible();
    const box = await hourly.boundingBox();
    expect(box).toBeTruthy();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow).toBeFalsy();
  });

  test('translates French allocation categories and keeps Ontario tax totals', async ({ page }) => {
    await fillOntario(page);
    await expect(page.locator('[data-result="takeHome"] dd')).toContainText(BEFORE_ONTARIO_80000.takeHome);
    await expect(page.locator('[data-result="federalTax"] dd')).toContainText(BEFORE_ONTARIO_80000.federalTax);
    await page.getByRole('button', { name: 'French' }).click();
    await dismissTaxPopup(page);
    await page.getByRole('tab', { name: 'Où vont vos impôts' }).click();
    await dismissTaxPopup(page);
    await expect(page.locator('.allocation-table')).toContainText('Santé');
    await expect(page.locator('.allocation-table')).not.toContainText('Healthcare');
  });

  test('does not advertise disabled sentiment or badge features on the welcome page', async ({ page }) => {
    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Public Sentiment')).toHaveCount(0);
    await expect(page.getByText('Earn Badges')).toHaveCount(0);
    await expect(page.getByText('Explore federal spending, revenue and fiscal trade-offs through interactive simulations.')).toBeVisible();
  });

  test('shows a translated mobile dock and keeps simulator actuals unchanged', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    const tour = page.getByRole('dialog', { name: 'Pick a Tour' });
    if (await tour.isVisible().catch(() => false)) {
      await tour.getByRole('button', { name: 'Skip for now' }).click();
      await expect(tour).toBeHidden();
    }
    await expect(page.locator('.overview .kpi').filter({ hasText: /Total Revenue|Recettes totales/ }).locator('strong')).toContainText(current.revenue);
    await expect(page.locator('.dockbar')).toBeVisible();
    await expect(page.locator('.dockbar')).toContainText('Changes');
    await page.locator('#simulator-language-switch').selectOption('fr');
    await expect(page.locator('.dockbar')).toContainText('Changements');
    await page.locator('.dockbar .pill').click();
    await expect(page.getByRole('dialog', { name: /Changements budgétaires/i })).toBeVisible();
  });
});
