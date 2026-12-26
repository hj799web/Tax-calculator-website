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

async function resetToOfficialActuals(page) {
  await openPanel(page, 'Presets');
  await page.getByRole('button', { name: 'Reset to official actuals' }).click();
  await expect(page.locator('.preset-preview')).toBeVisible();
  await confirmScenario(page);
}

async function storageSnapshot(page) {
  await page.waitForTimeout(700);
  return page.evaluate(() => localStorage.getItem('budget-simulator-state'));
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

  await resetToOfficialActuals(page);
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

  await resetToOfficialActuals(page);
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
  await page.locator('.budget-changes-banner').getByRole('button', { name: 'Collapse' }).click();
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

test('obsolete badges stay hidden and are not recalculated after an educational scenario', async ({ simulator: page }) => {
  await previewScenario(page, 'Balance with a mixed approach');
  await confirmScenario(page);
  await expect(page.locator('.fixed-badge-container')).toHaveCount(0);
  await expect(page.getByText('Your Achievements')).toHaveCount(0);
  await expect(page.getByText(/Fiscal Hawk|Stimulus Commander|Centrist Pragmatist/)).toHaveCount(0);
  await openPanel(page, 'Results');
  await expect(page.locator('.achievement-badges')).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(saved.data.badges || []).toEqual([]);
});

test('changing educational scenario parameters invalidates the preview and clears consent', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const pit = page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' });
  await pit.locator('.percentage-input').fill('110');
  await pit.locator('.percentage-input').blur();
  await openPanel(page, 'Presets');
  await page.getByRole('button', { name: 'Balance with a mixed approach', exact: true }).click();
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await page.getByRole('checkbox', { name: 'Replace the current historical adjustments with this scenario' }).check();
  await page.getByLabel('Revenue share of the balance change (%)').fill('40');
  await expect(page.locator('.preset-preview')).toHaveCount(0);
  await expect(page.locator('.educational-presets .error')).toContainText('Preview the scenario again');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.getByRole('button', { name: 'Confirm scenario' })).toBeDisabled();
  await expect(page.getByRole('checkbox', { name: 'Replace the current historical adjustments with this scenario' })).not.toBeChecked();

  await page.getByRole('button', { name: 'Target surplus', exact: true }).click();
  await page.getByLabel('Target signed balance (CAD billions)').fill('10');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await page.getByLabel('Target signed balance (CAD billions)').fill('12');
  await expect(page.locator('.preset-preview')).toHaveCount(0);

  await page.getByRole('button', { name: 'Illustrative receipt reduction', exact: true }).click();
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await page.getByLabel('Personal income tax receipt reduction (CAD billions)').fill('8');
  await expect(page.locator('.preset-preview')).toHaveCount(0);

  await page.getByRole('button', { name: 'Illustrative transfer expansion', exact: true }).click();
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await page.getByLabel('Canada Health Transfer expansion (CAD billions)').fill('7');
  await expect(page.locator('.preset-preview')).toHaveCount(0);
  await expect(page.locator('.budget-totals .revenue')).not.toHaveText('$546.1B');
});

test('blank, malformed, negative and out-of-range educational inputs are rejected', async ({ simulator: page }) => {
  await openPanel(page, 'Presets');
  await page.getByRole('button', { name: 'Balance with a mixed approach', exact: true }).click();
  await page.getByLabel('Revenue share of the balance change (%)').fill('');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.educational-presets .error')).toContainText('blank value is not treated as zero');
  await expect(page.locator('.preset-preview')).toHaveCount(0);

  await page.getByLabel('Revenue share of the balance change (%)').fill('abc');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.educational-presets .error')).toContainText('0% and 100%');

  await page.getByRole('button', { name: 'Target surplus', exact: true }).click();
  await page.getByLabel('Revenue share of the balance change (%)').fill('50');
  await page.getByLabel('Target signed balance (CAD billions)').fill('');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.educational-presets .error')).toContainText('blank value is not treated as zero');
  await page.getByLabel('Target signed balance (CAD billions)').fill('-4');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.educational-presets .error')).toContainText('cannot be negative');

  await page.getByRole('button', { name: 'Illustrative receipt reduction', exact: true }).click();
  await page.getByLabel('Personal income tax receipt reduction (CAD billions)').fill('');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.educational-presets .error')).toContainText('blank value is not treated as zero');
  await page.getByLabel('Personal income tax receipt reduction (CAD billions)').fill('-3');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.educational-presets .error')).toContainText('cannot be negative');

  await page.getByRole('button', { name: 'Illustrative transfer expansion', exact: true }).click();
  await page.getByLabel('Canada Health Transfer expansion (CAD billions)').fill('-2');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.educational-presets .error')).toContainText('cannot be negative');
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);

  await page.getByRole('button', { name: 'Target surplus', exact: true }).click();
  await page.getByLabel('Revenue share of the balance change (%)').fill('0');
  await page.getByLabel('Target signed balance (CAD billions)').fill('0');
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await expect(page.locator('.preset-preview')).toContainText('$526.412B');
});

test('preview, cancel and reset cancel leave localStorage and inputs unchanged', async ({ simulator: page }) => {
  await previewScenario(page, 'Balance with a mixed approach');
  await confirmScenario(page);
  const before = await storageSnapshot(page);
  await openPanel(page, 'Presets');
  await page.getByRole('button', { name: 'Balance with revenue only', exact: true }).click();
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  expect(await storageSnapshot(page)).toBe(before);
  await page.getByRole('button', { name: 'Cancel' }).click();
  expect(await storageSnapshot(page)).toBe(before);
  await expect(page.locator('.budget-totals .revenue')).toHaveText('$546.1B');

  await page.getByRole('button', { name: 'Reset to official actuals' }).click();
  await expect(page.locator('.preset-preview')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm scenario' })).toBeDisabled();
  expect(await storageSnapshot(page)).toBe(before);
  await page.getByRole('button', { name: 'Cancel' }).click();
  expect(await storageSnapshot(page)).toBe(before);
  await expect(page.locator('.budget-totals .revenue')).toHaveText('$546.1B');
});

test('reset to official actuals protects a preserved legacy save until confirmation', async ({ simulator: page }) => {
  await page.evaluate(() => {
    localStorage.setItem('budget-simulator-state', JSON.stringify({
      version: '1.0',
      timestamp: Date.now(),
      data: { currentYear: 2024, revenueSources: { personalIncomeTax: { rate: 21 } } },
    }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  await openPanel(page, 'Presets');
  await page.getByRole('button', { name: 'Reset to official actuals' }).click();
  await expect(page.getByRole('button', { name: 'Confirm scenario' })).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel' }).click();
  const preserved = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(preserved.version).toBe('1.0');
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
});

test('applying an educational scenario records fiscal changes and keeps the banner accessible', async ({ simulator: page }) => {
  await previewScenario(page, 'Balance with a mixed approach');
  await confirmScenario(page);
  const banner = page.locator('.budget-changes-banner');
  await expect(banner).toBeVisible();
  await expect(banner.locator('.budget-totals')).toBeVisible();
  await expect(banner).not.toContainText('No budget changes yet');
  await expect(banner).toContainText('Educational balance scenario');
  await banner.getByRole('button', { name: /Income Taxes/ }).click();
  await expect(banner).toContainText('Personal Income Tax');
  await banner.getByRole('button', { name: 'Collapse' }).focus();
  await page.keyboard.press('Enter');
  await expect(banner.getByRole('button', { name: 'Expand' })).toBeVisible();

  const confirm = page.getByRole('button', { name: 'Preview scenario' });
  await confirm.focus();
  await expect(confirm).toBeFocused();
  const overlap = await page.evaluate(() => {
    const bannerBox = document.querySelector('.budget-changes-banner')?.getBoundingClientRect();
    const previewButton = [...document.querySelectorAll('button')].find(button => button.textContent.trim() === 'Preview scenario');
    const buttonBox = previewButton?.getBoundingClientRect();
    if (!bannerBox || !buttonBox) return true;
    return !(bannerBox.right < buttonBox.left || bannerBox.left > buttonBox.right || bannerBox.bottom < buttonBox.top || bannerBox.top > buttonBox.bottom);
  });
  expect(overlap).toBeFalsy();

  await openPanel(page, 'Spending');
  await page.locator('#spending-oldAgeSecurity').press('Home');
  await page.locator('#spending-canadaHealthTransfer').press('Home');
  await openPanel(page, 'Results');
  await expect(page.getByRole('tab', { name: 'Results', exact: true })).toHaveAttribute('aria-selected', 'true');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: /Changes/ }).click();
  const sheet = page.locator('.sheet');
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText('Educational balance scenario');
});
