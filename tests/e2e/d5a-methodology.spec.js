const { test, expect } = require('@playwright/test');

async function openMethodology(page, locale = 'en') {
  await page.addInitScript((code) => {
    window.localStorage.setItem('locale', code);
  }, locale);
  await page.goto('/#/how-it-works', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.how-it-works-container h1')).toBeVisible();
}

test.describe('D5A Data and Methodology', () => {
  test('publishes the corrected bilingual methodology and official sources', async ({ page }) => {
    await openMethodology(page, 'en');
    await expect(page.locator('.how-it-works-container h1')).toHaveText('Data & Methodology');
    await expect(page.locator('nav.toc')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'On this page' })).toBeVisible();
    await expect(page.locator('#budget-simulator')).toContainText('110% represents 10% more receipts');
    await expect(page.locator('#debt-and-projections')).toContainText('exact simulated historical ratio is unavailable');
    await expect(page.locator('#faq')).toContainText('replacement consent');
    await expect(page.locator('.how-it-works-container')).not.toContainText('simplified effective rates');
    await expect(page.locator('#data-sources-and-accuracy a[href*="fiscal-reference-tables/2026"]')).toHaveCount(3);
    await expect(page.locator('#faq > p')).toHaveCount(12);

    await page.getByRole('button', { name: 'French' }).click();
    await expect(page.locator('.how-it-works-container h1')).toHaveText('Données et méthodologie');
    await expect(page.locator('#budget-simulator')).toContainText('110 %');
    await expect(page.locator('#data-sources-and-accuracy a[href*="tableaux-reference-financiers/2026"]')).toBeVisible();
    await expect(page.locator('.how-it-works-container')).not.toContainText('taux effectifs simplifiés');
  });

  test('moves keyboard focus to the chosen section without leaving the route', async ({ page }) => {
    await openMethodology(page, 'en');
    await page.getByRole('link', { name: 'Federal budget simulation' }).click();
    await expect(page).toHaveURL(/#\/how-it-works/);
    await expect(page.locator('#budget-simulator')).toBeFocused();
  });

  test('keeps the static guide anchors and corrected methodology', async ({ page }) => {
    await page.goto('/how-it-works.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toHaveText('Data & Methodology');
    await expect(page.locator('#calculator-methodology')).toContainText('2026 income is generally reported in 2027');
    await expect(page.locator('#income-types-and-deductions')).toContainText('includes half of the entered gains for each supported year');
    await expect(page.locator('#quebec-specific-features')).toContainText('combined net income when a spouse applies');
    await expect(page.locator('#faq')).toContainText('remembers preferences such as your selected income year');
    await expect(page.locator('body')).not.toContainText('simplified effective rates');
    await expect(page.locator('.back-link').first()).toBeVisible();
  });
});
