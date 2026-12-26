const { test, expect, openPanel } = require('./simulator');
const { snapshot, actuals, shareQuery } = require('./fiscal-fixtures');

const current = snapshot(2026);

async function previewScenario(page, name) {
  await openPanel(page, 'Presets');
  await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.preset-preview')).toBeVisible();
}

async function confirmScenario(page) {
  const consent = page.getByRole('checkbox', { name: 'Replace the current historical adjustments with this scenario' });
  if (await consent.count()) await consent.check();
  await page.getByRole('button', { name: 'Confirm scenario' }).click();
  await expect(page.locator('.preset-preview')).toHaveCount(0);
}

test('educational presets preview official 2025-26 examples without mutating the budget', async ({ simulator: page }) => {
  await openPanel(page, 'Presets');
  await expect(page.locator('.educational-presets')).toContainText('Educational scenarios');
  await expect(page.getByRole('group', { name: 'Budget presets' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Balanced Budget/ })).toHaveCount(0);

  await previewScenario(page, 'Balance with revenue only');
  await expect(page.locator('.preset-preview')).toContainText('$565.728B');
  await expect(page.locator('.preset-preview')).toContainText('Balanced $0.000B');
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.preset-preview')).toHaveCount(0);
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);

  await previewScenario(page, 'Balance with spending only');
  await expect(page.locator('.preset-preview')).toContainText('$526.412B');
  await page.getByRole('button', { name: 'Cancel' }).click();

  await previewScenario(page, 'Balance with a mixed approach');
  await expect(page.locator('.preset-preview')).toContainText('$546.070B');
  await expect(page.locator('.preset-preview')).toContainText('Balanced $0.000B');
  await confirmScenario(page);
  await expect(page.locator('.budget-totals .revenue')).toHaveText('$546.1B');
  await expect(page.locator('.budget-totals .spending')).toHaveText('$546.1B');

  await page.getByRole('button', { name: 'Reset to official actuals' }).click();
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);

  await openPanel(page, 'Presets');
  await page.getByRole('button', { name: 'Target surplus', exact: true }).click();
  await page.getByLabel('Target signed balance (CAD billions)').fill('10');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.preset-preview')).toContainText('$551.070B');
  await expect(page.locator('.preset-preview')).toContainText('$541.070B');
  await expect(page.locator('.preset-preview')).toContainText('Surplus $10.000B');
  await page.getByRole('button', { name: 'Cancel' }).click();

  await previewScenario(page, 'Illustrative receipt reduction');
  await expect(page.locator('.preset-preview')).toContainText('Personal Income Tax');
  await expect(page.locator('.preset-preview')).toContainText('Deficit $49.316B');
  await confirmScenario(page);
  await expect(page.locator('.budget-totals .revenue')).toHaveText('$516.4B');

  await page.getByRole('button', { name: 'Reset to official actuals' }).click();
  await previewScenario(page, 'Illustrative transfer expansion');
  await expect(page.locator('.preset-preview')).toContainText('Canada Health Transfer');
  await expect(page.locator('.preset-preview')).toContainText('Deficit $49.316B');
  await expect(page.locator('.preset-preview')).toContainText('Public debt charges');
});

for (const year of actuals.years) {
  test(`educational balance scenarios work for ${year.fiscalYear}`, async ({ simulator: page }) => {
    const expected = snapshot(year.year);
    if (year.year !== 2026) {
      await page.getByRole('radio', { name: expected.label, exact: true }).click();
    }
    await previewScenario(page, 'Balance with revenue only');
    await expect(page.locator('.preset-preview')).toContainText(`$${expected.spendingBillions.toFixed(3)}B`);
    await confirmScenario(page);
    await expect(page.locator('.budget-totals .revenue')).toHaveText(expected.spending);
    await expect(page.locator('.budget-totals .spending')).toHaveText(expected.spending);
  });
}

test('infeasible and invalid educational targets leave the budget unchanged', async ({ simulator: page }) => {
  await openPanel(page, 'Presets');
  await page.getByRole('button', { name: 'Target surplus', exact: true }).click();
  await page.getByLabel('Target signed balance (CAD billions)').fill('1000');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.educational-presets .error')).toContainText('0–200%');
  await expect(page.locator('.preset-preview')).toHaveCount(0);
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);

  await page.getByLabel('Revenue share of the balance change (%)').fill('150');
  await page.getByLabel('Target signed balance (CAD billions)').fill('10');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.educational-presets .error')).toContainText('0% and 100%');
  await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
});

test('educational preview requires replacement consent and rejects a stale confirmation', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const pit = page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' });
  await pit.locator('.percentage-input').fill('110');
  await pit.locator('.percentage-input').blur();
  await previewScenario(page, 'Balance with revenue only');
  await expect(page.getByRole('button', { name: 'Confirm scenario' })).toBeDisabled();
  await expect(page.locator('.preset-preview')).toContainText('replace the current historical adjustments');
  await page.getByRole('checkbox', { name: 'Replace the current historical adjustments with this scenario' }).check();
  await openPanel(page, 'Revenue');
  await pit.locator('.percentage-input').fill('120');
  await pit.locator('.percentage-input').blur();
  await openPanel(page, 'Presets');
  await expect(page.locator('.educational-presets .error')).toContainText('Preview the scenario again');
  await expect(page.locator('.preset-preview')).toHaveCount(0);
  await expect(page.locator('.budget-totals .revenue')).not.toHaveText('$565.7B');
});

test('changing the fiscal year invalidates an educational preview', async ({ simulator: page }) => {
  await previewScenario(page, 'Balance with spending only');
  await page.getByRole('radio', { name: '2024-2025', exact: true }).click();
  await openPanel(page, 'Presets');
  await expect(page.locator('.preset-preview')).toHaveCount(0);
  await expect(page.locator('.educational-presets .error')).toContainText('Preview the scenario again');
  await expect(page.locator('.budget-totals .revenue')).toHaveText(snapshot(2025).revenue);
});

test('applying an educational scenario disables auto-balance and leaves the projection plan unchanged', async ({ simulator: page }) => {
  await openPanel(page, 'Goals');
  await page.getByLabel('Enable Budget Goals').check();
  await page.locator('#target-revenue').fill(String(Number((current.revenueBillions + 0.1).toFixed(1))));
  await page.locator('#target-revenue').blur();
  await page.getByLabel('Auto-balance budget to match goal').check();
  await openPanel(page, 'Projections');
  await page.locator('.reference-projections select').nth(1).selectOption('annual');
  await page.locator('.reference-projections input[type="number"]').fill('10');
  await page.getByRole('button', { name: 'Apply change' }).click();
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');

  await previewScenario(page, 'Balance with a mixed approach');
  await confirmScenario(page);
  await openPanel(page, 'Goals');
  await expect(page.getByLabel('Auto-balance budget to match goal')).not.toBeChecked();
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');
  await expect(page.locator('.reference-proj-table tbody tr').first()).toContainText('Published forecast');
});

test('saved and shared educational scenarios persist canonical factors rather than preset ids', async ({ simulator: page, browser }) => {
  await previewScenario(page, 'Illustrative receipt reduction');
  await confirmScenario(page);
  await expect(page.locator('.budget-totals .revenue')).toHaveText('$516.4B');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.budget-totals .revenue')).toHaveText('$516.4B');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(saved.data.activePreset == null || saved.data.activePreset === '').toBeTruthy();
  expect(saved.data.revenueSources.personalIncomeTax.rate).toBeLessThan(1);

  await openPanel(page, 'Results');
  await page.evaluate(() => {
    navigator.clipboard.writeText = async url => { window.copiedBudget = url; };
  });
  await page.getByRole('button', { name: 'Share Budget' }).click();
  await page.getByRole('button', { name: 'Copy link to share' }).click();
  const link = await page.evaluate(() => window.copiedBudget);
  expect(link).not.toMatch(/preset=/i);
  const recipient = await browser.newPage();
  try {
    await recipient.goto(link, { waitUntil: 'domcontentloaded' });
    const modal = recipient.locator('.shared-budget-modal');
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: /Apply This Budget/ }).click();
    await expect(recipient.locator('.budget-totals .revenue')).toHaveText('$516.4B');
  } finally {
    await recipient.close();
  }
});

test('legacy saves stay protected until an educational scenario is explicitly confirmed', async ({ simulator: page }) => {
  await page.evaluate(() => {
    localStorage.setItem('budget-simulator-state', JSON.stringify({
      version: '1.0',
      timestamp: Date.now(),
      data: { currentYear: 2024, revenueSources: { personalIncomeTax: { rate: 21 } } },
    }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  await previewScenario(page, 'Official actual');
  await expect(page.getByRole('button', { name: 'Confirm scenario' })).toBeDisabled();
  await expect(page.locator('.preset-preview')).toContainText('previous simulator model');
  await page.getByRole('button', { name: 'Cancel' }).click();
  const preserved = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(preserved.version).toBe('1.0');
  await previewScenario(page, 'Official actual');
  await confirmScenario(page);
  await expect(page.locator('.legacy-state-notice')).toHaveCount(0);
});

test('French educational presets keep official actuals and illustrative labels distinct', async ({ simulator: page }) => {
  await page.locator('#simulator-language-switch').selectOption('fr');
  await page.locator('[data-panel-key="presets"]').click();
  await expect(page.locator('.educational-presets')).toContainText('Scénarios éducatifs');
  await page.getByRole('button', { name: 'Équilibrer par une approche mixte' }).click();
  await page.getByRole('button', { name: 'Prévisualiser le scénario' }).click();
  await expect(page.locator('.preset-preview')).toContainText('Aperçu du scénario');
  await expect(page.locator('.preset-preview')).toContainText('$546.070B');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: 'Confirmer le scénario' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmer le scénario' }).focus();
  await page.keyboard.press('Enter');
  await page.locator('[data-panel-key="overview"]').click();
  await expect(page.locator('.overview .kpi strong').nth(0)).toHaveText('$546.1B');
  await expect(page.locator('.overview .kpi strong').nth(1)).toHaveText('$546.1B');
});

test('manual edits after an educational scenario remain available and sentiment stays disabled', async ({ simulator: page }) => {
  await previewScenario(page, 'Balance with revenue only');
  await confirmScenario(page);
  await openPanel(page, 'Revenue');
  const pit = page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' }).getByRole('slider');
  await pit.press('Home');
  await expect(pit).toHaveValue('0');
  await openPanel(page, 'Sentiment');
  await expect(page.locator('.feature-unavailable')).toContainText('temporarily disabled');
  await expect(page.locator('.overall-sentiment .score-value')).toHaveCount(0);
});

test('a malformed shared preset id cannot regenerate an educational scenario', async ({ simulator: page }) => {
  const query = `${shareQuery({ year: '2026' })}&preset=balancedBudget`;
  await page.goto(`/#/budget-simulator?${query}`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
  await expect(page.getByRole('button', { name: /Balanced Budget/ })).toHaveCount(0);
});
