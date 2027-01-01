const { test, expect } = require('@playwright/test');

const VIEWPORTS = [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

const BEFORE = {
  takeHome: '$60,047.94',
  federalTax: '$9,552.31',
  provincialTax: '$4,940.17',
  totalDeductions: '$19,952.06',
};

async function dismissTaxPopup(page) {
  const later = page.getByRole('button', { name: /Maybe later|Plus tard/i });
  await later.waitFor({ state: 'visible', timeout: 1500 }).catch(() => {});
  if (await later.isVisible().catch(() => false)) {
    await later.click();
  }
}

async function expectNoOverflow(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBeFalsy();
}

async function fillOntario(page, language = 'en') {
  await page.goto('/#/', { waitUntil: 'domcontentloaded' });
  if (language === 'fr') {
    await page.getByRole('button', { name: /French|Français/i }).click();
  }
  await page.getByRole('button', { name: /2025 income|revenus de 2025/i }).click();
  await page.locator('.select-region').selectOption({ label: 'Ontario' });
  const income = page.locator('#employmentIncome');
  await income.fill('80000');
  await income.blur();
  await expect(page.locator('[data-result="takeHome"]')).toBeVisible();
  await dismissTaxPopup(page);
}

test.describe('D3 tax calculator workspace', () => {
  test('keeps Ontario 2025 outputs and institutional navigation', async ({ page }) => {
    await fillOntario(page);
    await expect(page.locator('.calculator-header')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Tax Calculator' })).toBeVisible();
    await expect(page.locator('[data-result="takeHome"] dd')).toContainText(BEFORE.takeHome);
    await expect(page.locator('[data-result="federalTax"] dd')).toContainText(BEFORE.federalTax);
    await expect(page.locator('[data-result="provincialTax"] dd')).toContainText(BEFORE.provincialTax);
    await expect(page.locator('[data-result="totalDeductions"] dd')).toContainText(BEFORE.totalDeductions);
    const firstResult = await page.locator('[data-result]').first().getAttribute('data-result');
    expect(firstResult).toBe('takeHome');
    await expect(page.locator('.export-button')).toBeVisible();
    await expect(page.locator('.export-button')).toHaveAttribute('aria-label', 'Export income tax and contributions as PDF');
  });

  test('reveals additional income and deductions when they contain values', async ({ page }) => {
    await page.goto('/#/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /2025 income/i }).click();
    await page.locator('.select-region').selectOption({ label: 'Ontario' });
    await page.locator('#employmentIncome').fill('80000');
    await page.locator('#employmentIncome').blur();
    await expect(page.locator('#selfEmploymentIncome')).toBeHidden();
    await page.locator('summary').filter({ hasText: 'Additional Income Sources' }).click();
    await page.locator('#selfEmploymentIncome').fill('5000');
    await page.locator('#selfEmploymentIncome').blur();
    await dismissTaxPopup(page);
    await page.locator('summary').filter({ hasText: 'Deductions and Credits' }).click();
    await page.locator('#rrspDeduction').fill('2000');
    await page.locator('#rrspDeduction').blur();
    await dismissTaxPopup(page);
    await expect(page.locator('[data-result="takeHome"] dd')).toContainText('$64,090.90');
    await expect(page.locator('#selfEmploymentIncome')).toBeVisible();
    await expect(page.locator('#rrspDeduction')).toBeVisible();
  });

  test('keeps valid zero distinct from invalid income', async ({ page }) => {
    await page.goto('/#/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /2025 income/i }).click();
    await page.locator('.select-region').selectOption({ label: 'Ontario' });
    await page.locator('#employmentIncome').fill('0');
    await page.locator('#employmentIncome').blur();
    await expect(page.locator('[data-result="takeHome"] dd')).toContainText('$0.00');

    await page.locator('#employmentIncome').fill('abc');
    await page.locator('#employmentIncome').blur();
    await expect(page.locator('[data-result="takeHome"]')).toHaveCount(0);
    await expect(page.locator('.placeholder-text')).toContainText('Correct the highlighted amounts');
  });

  test('explains illustrative spending and keeps income and fiscal years distinct', async ({ page }) => {
    await fillOntario(page);
    await page.getByRole('button', { name: 'Explore where my taxes go' }).click();
    await dismissTaxPopup(page);
    await expect(page.locator('.income-section')).toBeVisible();
    await expect(page.locator('.income-section')).toContainText('illustrative estimates');
    await expect(page.locator('.income-section')).toContainText('2025-26 federal fiscal-year data, separate from your income year');
    await page.getByRole('button', { name: 'Return to tax results' }).click();
    await expect(page.locator('[data-result="takeHome"]')).toBeVisible();
  });

  for (const language of ['en', 'fr']) {
    for (const viewport of VIEWPORTS) {
      test(`keeps the calculator usable in ${language} at ${viewport.width}px`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await fillOntario(page, language);
        await expect(page.locator('.salary-option').filter({ hasText: /Hourly|Horaire/ })).toBeVisible();
        await expect(page.locator('#employmentIncome')).toBeVisible();
        await expect(page.locator('[data-result="takeHome"]')).toBeVisible();
        await expectNoOverflow(page);
      });
    }
  }
});
