const { test, expect, openPanel } = require('./simulator');

const BEFORE_ONTARIO_80000 = {
  grossCash: '$80,000.00',
  federalTax: '$9,552.31',
  provincialTax: '$4,940.17',
  incomeTax: '$14,492.48',
  cppContribution: '$4,382.10',
  eiPremium: '$1,077.48',
  totalContributions: '$5,459.58',
  totalDeductions: '$19,952.06',
  takeHome: '$60,047.94',
};

async function skipTourIfPresent(page) {
  const tour = page.getByRole('dialog', { name: 'Pick a Tour' });
  if (await tour.isVisible().catch(() => false)) {
    await tour.getByRole('button', { name: 'Skip for now' }).click();
    await expect(tour).toBeHidden();
  }
}

async function fillOntario80000(page) {
  await page.goto('/#/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /2025 income/i }).click();
  await page.locator('.select-region').selectOption({ label: 'Ontario' });
  const income = page.locator('#employmentIncome');
  await income.fill('80000');
  await income.blur();
  await expect(page.locator('[data-result="takeHome"]')).toBeVisible();
}

test.describe('D1.2C financial displays, panels, tables, and charts', () => {
  test('standardizes calculator results without wrapping the page or changing Ontario $80,000 outputs', async ({ page }) => {
    await fillOntario80000(page);
    await expect(page.locator('.fi-design')).toHaveCount(0);
    await expect(page.locator('.result-box')).toHaveClass(/fi-panel/);
    await expect(page.locator('.pie-chart-container')).toHaveClass(/fi-chart/);

    for (const [key, value] of Object.entries(BEFORE_ONTARIO_80000)) {
      await expect(page.locator(`[data-result="${key}"] dd`)).toContainText(value);
    }

    const panel = await page.locator('.result-box').evaluate((el) => {
      const computed = getComputedStyle(el);
      return {
        radius: computed.borderRadius,
        shadow: computed.boxShadow,
        image: computed.backgroundImage,
      };
    });
    expect(panel.radius).toBe('4px');
    expect(panel.shadow === 'none' || panel.shadow === '').toBeTruthy();
    expect(panel.image).toBe('none');

    const amount = await page.locator('[data-result="takeHome"] dd').evaluate((el) => {
      const computed = getComputedStyle(el);
      return computed.fontVariantNumeric;
    });
    expect(amount).toContain('tabular-nums');
  });

  test('keeps zero income distinct from unavailable results', async ({ page }) => {
    await page.goto('/#/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /2025 income/i }).click();
    await page.locator('.select-region').selectOption({ label: 'Ontario' });
    const income = page.locator('#employmentIncome');
    await income.fill('0');
    await income.blur();
    await expect(page.locator('[data-result="grossCash"] dd')).toContainText('$0.00');
    await expect(page.locator('[data-result="takeHome"] dd')).toContainText('$0.00');
    await expect(page.locator('[data-result="takeHome"]')).not.toContainText(/Unavailable|Indisponible/i);
  });

  test('standardizes simulator overview metrics, results, analysis charts, and banner chrome', async ({ page }) => {
    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    await skipTourIfPresent(page);
    await expect(page.locator('.fi-design')).toHaveCount(0);
    await expect(page.locator('.budget-changes-banner')).toHaveClass(/fi-banner/);
    await expect(page.locator('.panel-body')).toHaveClass(/fi-panel/);

    await openPanel(page, 'Overview');
    await expect(page.locator('.overview .kpi').first()).toHaveClass(/fi-metric/);
    await expect(page.locator('.overview .kpi').filter({ hasText: 'Total Revenue' }).locator('strong')).toContainText('$526.4B');
    await expect(page.locator('.overview .kpi').filter({ hasText: 'Total Spending' }).locator('strong')).toContainText('$565.7B');
    await expect(page.locator('.overview-balance strong')).toContainText('$39.3B');

    await openPanel(page, 'Results');
    await expect(page.locator('.results-card')).toHaveClass(/fi-panel/);
    await expect(page.locator('.budget-results')).toBeVisible();

    await openPanel(page, 'Analysis');
    await expect(page.locator('.charts-panel')).toHaveClass(/fi-panel/);
    await expect(page.locator('.spending-pie-chart .chart-title')).toHaveText('Spending Breakdown');
    await expect(page.locator('.spending-pie-chart canvas')).toBeVisible();
    await expect(page.locator('.spending-pie-chart .signed-breakdown')).toContainText('Quebec abatement');
    await expect(page.locator('.spending-pie-chart .signed-breakdown')).toContainText('$-');

    await openPanel(page, 'Projections');
    const revenueCell = page.locator('.reference-proj-table tbody tr').first().locator('td').nth(2);
    await expect(revenueCell).toHaveClass(/fi-num/);
    await expect(revenueCell).toHaveCSS('text-align', 'right');
    await expect(page.locator('.reference-proj-table tbody tr').first().locator('td').nth(1)).toHaveCSS('text-align', 'left');
  });

  test('keeps spending at 0% valid and French financial labels readable', async ({ page }) => {
    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    await skipTourIfPresent(page);
    await openPanel(page, 'Spending');
    await page.locator('#spending-oldAgeSecurity').fill('0');
    await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('0');
    await expect(page.locator('.main-category-item .slider-labels').first()).toHaveCSS('display', 'flex');

    await page.locator('#simulator-language-switch').selectOption('fr');
    await page.locator('[data-panel-key="overview"]').click();
    await expect(page.locator('.overview .kpi').first()).toBeVisible();
    await page.locator('[data-panel-key="analysis"]').click();
    await expect(page.locator('.spending-pie-chart .chart-title')).toHaveText('Répartition des dépenses');
  });

  test('uses an ivory page background without Parliament imagery or overlays', async ({ page }) => {
    for (const path of ['/#/', '/#/welcome', '/#/simulator?skipOnboarding=1', '/#/how-it-works', '/#/simulator-onboarding', '/#/terms-of-service']) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('.background-image')).toHaveCount(0);
      await expect(page.locator('.background-overlay')).toHaveCount(0);
      const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(background).toBe('rgb(245, 242, 235)');
      const html = await page.content();
      expect(html).not.toMatch(/calculator-bg|parliament\.webp/);
    }
  });

  test('keeps evidence preview tables and missing-value labels while research flags stay off', async ({ page }) => {
    await page.goto('/#/evidence', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: 'Historical explorer not released' })).toBeVisible();

    await page.goto('/#/evidence?preview=research', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.fi-design')).toHaveCount(0);
    await expect(page.locator('[data-testid="series-table"]')).toHaveClass(/fi-table/);
    await expect(page.locator('.headline-card').first()).toHaveClass(/fi-metric/);
    await page.locator('[data-testid="series-select"]').selectOption('revenue.gst');
    await expect(page.locator('[data-testid="series-table"]')).toContainText('Not reported');
    await expect(page.locator('[data-testid="series-table"] tbody tr').first().locator('td').nth(1)).toHaveCSS('text-align', 'right');
    await expect(page.locator('[data-testid="series-table"] tbody tr').first().locator('td').nth(3)).toHaveCSS('text-align', 'left');
  });
});
