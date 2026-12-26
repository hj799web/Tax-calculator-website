const { test, expect, openPanel } = require('./simulator');
const { snapshot, actuals, shareQuery } = require('./fiscal-fixtures');

const current = snapshot(2026);

test('fresh users open on 2025-2026 official actuals', async ({ simulator: page }) => {
  await expect(page.getByRole('radio', { name: '2025-2026', exact: true })).toBeChecked();
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
  await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
  await expect(page.locator('.budget-totals .deficit')).toHaveText(current.deficit);
});

for (const year of actuals.years) {
  test(`neutral ${year.fiscalYear} totals match official actuals`, async ({ simulator: page }) => {
    const expected = snapshot(year.year);
    if (year.year !== 2026) {
      await page.getByRole('radio', { name: expected.label, exact: true }).click();
    }
    await expect(page.locator('.budget-totals .revenue')).toHaveText(expected.revenue);
    await expect(page.locator('.budget-totals .spending')).toHaveText(expected.spending);
    await expect(page.locator('.budget-totals .deficit')).toHaveText(expected.deficit);
    await openPanel(page, 'Overview');
    await expect(page.locator('.overview .kpi strong').nth(0)).toHaveText(expected.revenue);
    await expect(page.locator('.overview .kpi strong').nth(1)).toHaveText(expected.spending);
    await expect(page.locator('.overview .kpi strong').nth(2)).toHaveText(expected.debtCharges);
    await expect(page.locator('.overview .kpi strong').nth(4)).toHaveText(expected.closingDebt);
    await openPanel(page, 'Results');
    await page.getByRole('button', { name: 'Reset Budget' }).click();
    await expect(page.locator('.budget-totals .revenue')).toHaveText(expected.revenue);
    await expect(page.locator('.budget-totals .spending')).toHaveText(expected.spending);
  });
}

test('2025-26 keeps negative pollution proceeds and omits unreported COVID lines', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const pollution = page.locator('.revenue-tile').filter({ hasText: 'Pollution pricing proceeds' });
  await expect(pollution).toContainText('$-0.006B');
  await expect(pollution).not.toContainText('$0.0B');
  await expect(pollution.locator('.percentage-input')).toHaveCount(0);
  await openPanel(page, 'Spending');
  await expect(page.getByRole('heading', { name: 'COVID-19 income support for workers' })).toHaveCount(0);
  await expect(page.getByText('Quebec abatement')).toBeVisible();
  await expect(page.locator('#spending-quebecAbatement')).toHaveCount(0);
});

test('2022-23 shows separately reported COVID worker support under major transfers to persons', async ({ simulator: page }) => {
  await page.getByRole('radio', { name: '2022-2023', exact: true }).click();
  await openPanel(page, 'Spending');
  await expect(page.getByRole('heading', { name: 'Major transfers to persons' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'COVID-19 income support for workers' })).toBeVisible();
  await expect(page.locator('#spending-covidWorkerSupport')).toHaveCount(0);
});

test('relative revenue and spending edits use official bases and zero remains valid', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const pit = page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' });
  await expect(pit.locator('.percentage-input')).toHaveValue('100');
  await pit.locator('.percentage-input').fill('110');
  await pit.locator('.percentage-input').blur();
  const pitActual = current.record.revenue.personalIncomeTax / 1000;
  await expect(pit.locator('.total-amount')).toContainText(`$${(pitActual * 1.1).toFixed(1)}B`);
  await expect(page.locator('.budget-changes-banner')).toContainText('Personal Income Tax');
  await expect(page.locator('.budget-changes-banner')).toContainText('relative factor increased by 10.0%');
  await openPanel(page, 'Spending');
  await page.locator('#spending-oldAgeSecurity').press('Home');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('0');
  const expectedSpending = (current.record.totalExpense - current.record.expense.oldAgeSecurity) / 1000;
  await expect(page.locator('.budget-totals .spending')).toHaveText(`$${expectedSpending.toFixed(1)}B`);
});

test('changing years after an edit asks for confirmation and then loads that year actuals', async ({ simulator: page }) => {
  await openPanel(page, 'Spending');
  await page.locator('#spending-oldAgeSecurity').press('Home');
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('radio', { name: '2023-2024', exact: true }).click();
  await expect(page.getByRole('radio', { name: '2025-2026', exact: true })).toBeChecked();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('radio', { name: '2023-2024', exact: true }).click();
  const expected = snapshot(2024);
  await expect(page.locator('.budget-totals .revenue')).toHaveText(expected.revenue);
  await expect(page.locator('.budget-totals .spending')).toHaveText(expected.spending);
  await expect(page.locator('.budget-changes-banner .change-count')).toHaveText('(0)');
});

test('legacy share links are not applied as the new relative-factor schema', async ({ simulator: page }) => {
  await page.goto('/#/budget-simulator?year=2024&s_healthcare=0', { waitUntil: 'domcontentloaded' });
  const modal = page.locator('.shared-budget-modal');
  await expect(modal.getByRole('alert')).toContainText('Your budget has not changed');
  await expect(modal.locator('.apply-button')).toHaveCount(0);
});

test('legacy saved state is not restored as relative factors', async ({ simulator: page }) => {
  await page.evaluate(() => {
    localStorage.setItem('budget-simulator-state', JSON.stringify({
      version: '1.0',
      timestamp: Date.now(),
      data: { currentYear: 2024, revenueSources: { personalIncomeTax: { rate: 21 } } },
    }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
  await expect(page.getByRole('radio', { name: '2025-2026', exact: true })).toBeChecked();
});

test('educational presets are available and sentiment stays present but disabled', async ({ simulator: page }) => {
  await openPanel(page, 'Presets');
  await expect(page.locator('.educational-presets')).toContainText('Educational scenarios');
  await openPanel(page, 'Sentiment');
  await expect(page.locator('.feature-unavailable')).toContainText('temporarily disabled');
  await openPanel(page, 'Projections');
  await expect(page.locator('.reference-projections')).toContainText('Published forecast');
  await openPanel(page, 'Assumptions');
  await expect(page.locator('.reference-assumptions')).toContainText('Published economic assumptions');
  await openPanel(page, 'Spending');
  await expect(page.locator('.spending-card')).toContainText('Tax expenditure controls are temporarily disabled');
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
});

test('goal Auto-Balance closes a $0.1B revenue gap within the $0.05B tolerance', async ({ simulator: page }) => {
  await openPanel(page, 'Goals');
  await page.getByLabel('Enable Budget Goals').check();
  const target = Number((current.revenueBillions + 0.1).toFixed(1));
  await page.locator('#target-revenue').fill(String(target));
  await page.locator('#target-revenue').blur();
  await page.getByLabel('Auto-balance budget to match goal').check();
  await expect.poll(async () => {
    const revenue = Number((await page.locator('.budget-totals .revenue').innerText()).replace(/[^0-9.-]/g, ''));
    return Math.abs(revenue - target);
  }).toBeLessThanOrEqual(0.05);
  await expect(page.locator('.goal-tracker')).not.toContainText(/could not meet the goal/i);
});

test('switching years disables both Auto-Balance modes and loads unmodified official actuals', async ({ simulator: page }) => {
  await openPanel(page, 'Results');
  await page.getByRole('checkbox', { name: 'Auto-Balance Budget' }).check();
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.spending, { timeout: 3000 });
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('radio', { name: '2023-2024', exact: true }).click();
  const year = snapshot(2024);
  await expect(page.getByRole('checkbox', { name: 'Auto-Balance Budget' })).not.toBeChecked();
  await expect(page.locator('.budget-totals .revenue')).toHaveText(year.revenue);
  await expect(page.locator('.budget-totals .spending')).toHaveText(year.spending);
  await expect(page.locator('.budget-changes-banner .change-count')).toHaveText('(0)');

  await openPanel(page, 'Goals');
  await page.getByLabel('Enable Budget Goals').check();
  await page.locator('#target-deficit').fill('0');
  await page.locator('#target-deficit').blur();
  await page.getByLabel('Auto-balance budget to match goal').check();
  await expect(page.getByLabel('Auto-balance budget to match goal')).toBeChecked();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('radio', { name: '2022-2023', exact: true }).click();
  const earlier = snapshot(2023);
  await expect(page.locator('.budget-totals .revenue')).toHaveText(earlier.revenue);
  await expect(page.locator('.budget-totals .spending')).toHaveText(earlier.spending);
  await openPanel(page, 'Goals');
  await expect(page.getByLabel('Auto-balance budget to match goal')).not.toBeChecked();
  await openPanel(page, 'Results');
  await expect(page.getByRole('checkbox', { name: 'Auto-Balance Budget' })).not.toBeChecked();
});

test('Analysis shows signed spending amounts and translated category labels', async ({ simulator: page }) => {
  await page.getByRole('radio', { name: '2022-2023', exact: true }).click();
  await openPanel(page, 'Analysis');
  const chart = page.locator('.spending-pie-chart');
  await expect(chart.locator('.chart-title')).toHaveText('Spending Breakdown');
  await expect(chart.locator('.signed-breakdown')).toContainText('Quebec abatement');
  await expect(chart.locator('.signed-breakdown')).toContainText('$-7.4B');
  await expect(chart.locator('.signed-breakdown')).toContainText('COVID-19 income support for workers');
  await expect(chart.locator('.signed-breakdown')).toContainText('$-3.5B');
  await expect(chart.locator('canvas')).toBeVisible();
  await page.locator('#simulator-language-switch').selectOption('fr');
  await expect(chart.locator('.chart-title')).toHaveText('Répartition des dépenses');
  await expect(chart.locator('.signed-breakdown')).toContainText('Abattement du Québec');
  await expect(chart.locator('.signed-breakdown')).toContainText('Soutien du revenu lié à la COVID-19 pour les travailleurs');
  await expect(chart.locator('.signed-breakdown')).not.toContainText('quebecAbatement');
  await page.setViewportSize({ width: 390, height: 844 });
  const quebecAmount = chart.locator('.signed-breakdown-item').filter({ hasText: 'Abattement du Québec' }).locator('.signed-breakdown-amount');
  await expect(quebecAmount).toBeVisible();
  await expect(quebecAmount).toHaveText('$-7.4B');
  await quebecAmount.scrollIntoViewIfNeeded();
  await expect.poll(async () => {
    const box = await quebecAmount.boundingBox();
    return box ? box.x + box.width : Number.POSITIVE_INFINITY;
  }).toBeLessThanOrEqual(390);
  const amountBox = await quebecAmount.boundingBox();
  expect(amountBox.x).toBeGreaterThanOrEqual(0);
});

test('a schema-3 share preview ignores supplied totals and applies only after consent', async ({ simulator: page }) => {
  const query = shareQuery({
    year: '2022',
    s_oldAgeSecurity: '0',
    revenue: '9999',
    spending: '1',
    surplus: '50',
    debt: '-10',
  });
  await page.goto(`/#/budget-simulator?${query}`, { waitUntil: 'domcontentloaded' });
  const modal = page.locator('.shared-budget-modal');
  const year = snapshot(2022);
  const spending = ((year.record.totalExpense - year.record.expense.oldAgeSecurity) / 1000).toFixed(1);
  await expect(modal.locator('h2')).toContainText('2021-2022');
  await expect(modal.locator('.budget-summary .metric-value').nth(1)).toHaveText(year.revenue);
  await expect(modal.locator('.budget-summary .metric-value').nth(2)).toHaveText(`$${spending}B`);
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
  await modal.getByRole('button', { name: /Apply This Budget/ }).click();
  await expect(page.locator('.budget-totals .spending')).toHaveText(`$${spending}B`);
});
