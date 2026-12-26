const { test, expect, openPanel, confirmBudgetReset } = require('./simulator');
const { snapshot, shareQuery } = require('./fiscal-fixtures');

const current = snapshot(2026);

async function edit(input, value) {
  await input.fill(String(value));
  await input.blur();
}

async function setGoal(page, type, value) {
  await edit(page.locator(`#target-${type}`), value);
  await expect(page).toHaveURL(new RegExp(`[?&]${type}Goal=${value}(&|$)`));
}

const goalStatus = page => page.locator('.goal-tracker h4 + div > div:first-child > span:last-child');

test.describe('Goals', () => {
  test.beforeEach(async ({ simulator: page }) => {
    await openPanel(page, 'Goals');
    await page.getByLabel('Enable Budget Goals').check();
  });

  test('edited targets survive panel changes and disabling clears the URL', async ({ simulator: page }) => {
    await setGoal(page, 'revenue', 450);
    await setGoal(page, 'deficit', 20);
    await setGoal(page, 'deficit', 0);
    await openPanel(page, 'Overview');
    await openPanel(page, 'Goals');
    await expect(page.locator('#target-revenue')).toHaveValue('450');
    await expect(page.locator('#target-deficit')).toHaveValue('0');
    await page.getByLabel('Enable Budget Goals').uncheck();
    await expect(page.locator('#target-deficit')).toBeHidden();
    await expect(page).not.toHaveURL(/(revenue|deficit)Goal=/);
  });

  test('zero deficit target has a nonblank status', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .deficit')).toHaveText(current.deficit);
    await setGoal(page, 'deficit', 0);
    await expect(page.locator('#target-deficit')).toHaveValue('0');
    const status = await goalStatus(page).innerText();
    expect(status.trim()).not.toBe('');
    expect(status).toMatch(/too large/i);
  });

  test('raising the revenue target above current revenue updates status', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
    await setGoal(page, 'revenue', 500);
    const before = await goalStatus(page).innerText();
    expect(before.trim()).not.toBe('');
    await setGoal(page, 'revenue', 600);
    const after = await goalStatus(page).innerText();
    expect(after.trim()).not.toBe('');
    expect(before).toMatch(/Over Target/);
    expect(after).toMatch(/Under Target/);
    expect(after).not.toEqual(before);
  });

  test('goal Auto-Balance brings a deficit within $0.5B of zero', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .deficit')).toHaveText(current.deficit);
    await setGoal(page, 'deficit', 0);
    await page.getByLabel('Auto-balance budget to match goal').check();
    await expect(page.locator('#target-deficit')).toBeDisabled();
    const totals = page.locator('.budget-totals .revenue, .budget-totals .spending');
    await expect(totals).toHaveCount(2);
    await expect.poll(async () => {
      const [revenue, spending] = (await totals.allInnerTexts()).map(s => Number(s.slice(1, -1)));
      return Math.abs(spending - revenue);
    }).toBeLessThanOrEqual(0.5);
    await expect(goalStatus(page)).toHaveText(/On Target/);
    await expect(page.locator('.goal-tracker')).not.toContainText(/could not meet the goal/i);
  });

  test('a deficit above target is not reported as a surplus', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .deficit')).toHaveText(current.deficit);
    await setGoal(page, 'deficit', 20);
    const status = await goalStatus(page).innerText();
    expect(status.trim()).not.toBe('');
    expect(status).not.toMatch(/\bsurplus\b/i);
    expect(status).toMatch(/too large/i);
  });

  test('the deficit input label has no unresolved placeholders', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 20);
    const label = await page.locator('label[for="target-deficit"]').innerText();
    expect(label.trim()).not.toBe('');
    expect(label).not.toMatch(/\{+\s*type\s*\}+/);
    expect(label).toMatch(/Target Deficit/);
    await expect(page.locator('.goal-tracker')).not.toContainText('{{');
  });

  test('positive, negative and zero deficit targets classify the current balance', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .deficit')).toHaveText(current.deficit);
    await setGoal(page, 'deficit', 80);
    await expect(goalStatus(page)).toHaveText(/too small/i);
    await setGoal(page, 'deficit', 0);
    await expect(goalStatus(page)).toHaveText(/too large/i);
    await setGoal(page, 'deficit', -10);
    await expect(page.locator('.goal-tracker')).toContainText('Surplus Goal:');
    await expect(goalStatus(page)).toHaveText(/deficit instead of a surplus/i);
  });

  test('simultaneous revenue and deficit goals report each actual result', async ({ simulator: page }) => {
    await setGoal(page, 'revenue', 500);
    await setGoal(page, 'deficit', 20);
    await expect(page.locator('.goal-tracker')).toContainText('Over Target');
    await expect(page.locator('.goal-tracker')).toContainText(/Deficit is too large/i);
    await expect(page.locator('.goal-tracker')).toContainText(`$${(current.revenueBillions - 500).toFixed(1)}B`);
    await expect(page.locator('.goal-tracker')).toContainText(`$${(current.deficitBillions - 20).toFixed(1)}B`);
  });

  test('compatible simultaneous goals can both be met by Auto-Balance', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
    const revenueTarget = Number((current.spendingBillions - 20).toFixed(1));
    await setGoal(page, 'revenue', revenueTarget);
    await setGoal(page, 'deficit', 20);
    await page.getByLabel('Auto-balance budget to match goal').check();
    await expect(page.locator('.budget-totals .revenue')).toHaveText(`$${revenueTarget.toFixed(1)}B`);
    await expect(page.locator('.budget-totals .deficit')).toHaveText('$20.0B');
    await expect(page.locator('.goal-tracker')).toContainText('Revenue Goal:');
    await expect(page.locator('.goal-tracker')).toContainText('On Target');
    await expect(page.locator('.goal-tracker')).not.toContainText(/could not meet the goal/i);
    await expect(page.locator('.goal-tracker')).not.toContainText(/Under Target|Over Target|too large|too small|instead of/i);
  });

  test('incompatible simultaneous goals are not reported as achieved', async ({ simulator: page }) => {
    await setGoal(page, 'revenue', 600);
    await setGoal(page, 'deficit', 20);
    await page.getByLabel('Auto-balance budget to match goal').check();
    const totals = page.locator('.budget-totals .revenue, .budget-totals .spending');
    await expect.poll(async () => {
      const [revenue, spending] = (await totals.allInnerTexts()).map(s => Number(s.slice(1, -1)));
      return Math.abs(spending - revenue - 20);
    }).toBeGreaterThan(0.5);
    await expect(page.locator('.goal-tracker')).toContainText(/could not meet the goal/i);
    await expect(page.locator('.goal-tracker')).toContainText(/instead of a deficit|too large|too small/i);
    await expect(page.locator('.goal-tracker')).not.toContainText('Your budget is right on target!');
  });

  test('an unattainable revenue goal stops at adjustment limits', async ({ simulator: page }) => {
    await setGoal(page, 'revenue', 5000);
    await page.getByLabel('Auto-balance budget to match goal').check();
    await expect(page.locator('#target-revenue')).toBeDisabled();
    await expect(page.locator('.goal-tracker')).toContainText(/could not meet the goal/i);
    await expect(goalStatus(page)).toHaveText(/Under Target/);
    await openPanel(page, 'Revenue');
    const revenueInputs = page.locator('.revenue-tile .percentage-input');
    await expect(revenueInputs.first()).toBeVisible();
    const rates = await revenueInputs.evaluateAll(inputs =>
      inputs.map(input => ({ rate: input.valueAsNumber, min: Number(input.min), max: Number(input.max) })));
    expect(rates.length).toBeGreaterThan(0);
    for (const { rate, min, max } of rates) {
      expect(rate).toBeGreaterThanOrEqual(min);
      expect(rate).toBeLessThanOrEqual(max);
    }
  });

  test('saved goals survive reload and still classify the current deficit', async ({ simulator: page }) => {
    await setGoal(page, 'revenue', 450);
    await setGoal(page, 'deficit', 0);
    await expect.poll(() => page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('budget-simulator-state') || 'null');
      return saved?.data?.budgetGoals?.targetDeficit ?? saved?.data?.budgetGoals?.deficitTarget;
    })).toBe(0);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await openPanel(page, 'Goals');
    await expect(page.getByLabel('Enable Budget Goals')).toBeChecked();
    await expect(page.locator('#target-revenue')).toHaveValue('450');
    await expect(page.locator('#target-deficit')).toHaveValue('0');
    await expect(page.locator('.goal-tracker')).toContainText('Over Target');
    await expect(page.locator('.goal-tracker')).toContainText(/too large/i);
  });

  test('spending edits and active goals both survive reload', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 20);
    await openPanel(page, 'Spending');
    await page.locator('#spending-oldAgeSecurity').press('Home');
    const spending = `$${(current.spendingBillions - current.oasBillions).toFixed(1)}B`;
    await expect(page.locator('.budget-totals .spending')).toHaveText(spending);
    await expect.poll(() => page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('budget-simulator-state') || 'null');
      return {
        oldAgeSecurity: saved?.data?.spendingCategories?.majorTransfersToPersons?.children?.oldAgeSecurity?.adjustmentFactor,
        deficit: saved?.data?.budgetGoals?.targetDeficit ?? saved?.data?.budgetGoals?.deficitTarget,
      };
    })).toEqual({ oldAgeSecurity: 0, deficit: 20 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.budget-totals .spending')).toHaveText(spending);
    await openPanel(page, 'Goals');
    await expect(page.getByLabel('Enable Budget Goals')).toBeChecked();
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/surplus instead of a deficit/i);
  });

  test('goal Auto-Balance stays in effect after visiting Results', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 0);
    await page.getByLabel('Auto-balance budget to match goal').check();
    const totals = page.locator('.budget-totals .revenue, .budget-totals .spending');
    await expect.poll(async () => {
      const [revenue, spending] = (await totals.allInnerTexts()).map(s => Number(s.slice(1, -1)));
      return Math.abs(spending - revenue);
    }).toBeLessThanOrEqual(0.05);
    await expect(goalStatus(page)).toHaveText(/On Target/);
    await openPanel(page, 'Results');
    const [revenue, spending] = (await totals.allInnerTexts()).map(s => Number(s.slice(1, -1)));
    expect(Math.abs(spending - revenue)).toBeLessThanOrEqual(0.05);
    await openPanel(page, 'Goals');
    await expect(page.getByLabel('Auto-balance budget to match goal')).toBeChecked();
    await expect(goalStatus(page)).toHaveText(/On Target/);
  });

  test('Results and Goals Auto-Balance turn each other off', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 0);
    await page.getByLabel('Auto-balance budget to match goal').check();
    await expect(goalStatus(page)).toHaveText(/On Target/);
    await openPanel(page, 'Results');
    const resultsAuto = page.getByRole('checkbox', { name: 'Auto-Balance Budget' });
    await resultsAuto.check();
    await expect(resultsAuto).toBeChecked();
    const totals = page.locator('.budget-totals .revenue, .budget-totals .spending');
    await expect.poll(async () => {
      const [revenue, spending] = (await totals.allInnerTexts()).map(s => Number(s.slice(1, -1)));
      return Math.abs(spending - revenue);
    }).toBeLessThanOrEqual(0.05);
    await openPanel(page, 'Goals');
    await expect(page.getByLabel('Auto-balance budget to match goal')).not.toBeChecked();
    await expect(goalStatus(page)).toHaveText(/On Target/);
    await page.getByLabel('Auto-balance budget to match goal').check();
    await openPanel(page, 'Results');
    await expect(resultsAuto).not.toBeChecked();
    await expect.poll(async () => {
      const [revenue, spending] = (await totals.allInnerTexts()).map(s => Number(s.slice(1, -1)));
      return Math.abs(spending - revenue);
    }).toBeLessThanOrEqual(0.05);
  });

  test('French goal labels and status have no unresolved placeholders', async ({ simulator: page }) => {
    await page.locator('#simulator-language-switch').selectOption('fr');
    await page.locator('[data-panel-key="goals"]').click();
    await page.getByLabel('Activer les objectifs budgétaires').check();
    await setGoal(page, 'deficit', 20);
    await expect(page.locator('label[for="target-deficit"]')).toHaveText('Cible Déficit ($B)');
    await expect(goalStatus(page)).toHaveText(/trop élevé/i);
    await expect(page.locator('.goal-tracker')).not.toContainText('{{');
    await expect(page.locator('.goal-tracker')).toContainText(`$${(current.deficitBillions - 20).toFixed(1)}B`);
  });

  test('a spending cut updates an active deficit goal from the new totals', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 20);
    await expect(goalStatus(page)).toHaveText(/too large/i);
    await openPanel(page, 'Spending');
    await page.locator('#spending-oldAgeSecurity').press('Home');
    await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('0');
    const spending = `$${(current.spendingBillions - current.oasBillions).toFixed(1)}B`;
    await expect(page.locator('.budget-totals .spending')).toHaveText(spending);
    await openPanel(page, 'Goals');
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/surplus instead of a deficit/i);
  });

  test('Reset restores original totals and keeps active goals', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 20);
    await openPanel(page, 'Spending');
    await page.locator('#spending-oldAgeSecurity').press('Home');
    await expect(page.locator('.budget-totals .spending')).toHaveText(`$${(current.spendingBillions - current.oasBillions).toFixed(1)}B`);
    await openPanel(page, 'Results');
    await page.getByRole('button', { name: 'Reset Budget' }).click();
    await confirmBudgetReset(page);
    await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
    await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
    await expect(page.locator('.budget-totals .deficit')).toHaveText(current.deficit);
    await openPanel(page, 'Goals');
    await expect(page.getByLabel('Enable Budget Goals')).toBeChecked();
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/too large/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
    await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
    await openPanel(page, 'Goals');
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/too large/i);
  });

  test('a shared budget is applied only after consent and then reclassifies active goals', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 20);
    await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
    const query = shareQuery({ year: '2026', s_oldAgeSecurity: '0' });
    await page.goto(`/#/budget-simulator?${query}`, { waitUntil: 'domcontentloaded' });
    const modal = page.locator('.shared-budget-modal');
    await expect(modal).toBeVisible();
    await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
    await modal.getByRole('button', { name: 'Close modal' }).click();
    await expect(modal).toBeHidden();
    await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
    await openPanel(page, 'Goals');
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/too large/i);

    await page.goto(`/#/budget-simulator?${query}`, { waitUntil: 'domcontentloaded' });
    await expect(modal).toBeVisible();
    await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
    await modal.getByRole('button', { name: /Apply This Budget/ }).click();
    await expect(modal).toBeHidden();
    await expect(page.locator('.budget-totals .spending')).toHaveText(`$${(current.spendingBillions - current.oasBillions).toFixed(1)}B`);
    await openPanel(page, 'Goals');
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/surplus instead of a deficit/i);
  });
});

test('published forecast stays distinct from historical actuals and uses published GDP', async ({ simulator: page }) => {
  await openPanel(page, 'Projections');
  await expect(page.locator('.reference-projections')).toContainText('Historical actual');
  await expect(page.locator('.reference-projections')).toContainText('Published forecast');
  await expect(page.locator('.reference-proj-table')).toBeVisible();
  await expect(page.locator('.proj-table')).toHaveCount(0);
  const first = page.locator('.reference-proj-table tbody tr').first();
  await expect(first).toContainText('2026-27');
  await expect(first).toContainText('Published forecast');
  await expect(first).toContainText('$1366.5B');
  await expect(first).toContainText('$3427B');
  await expect(first).toContainText('39.9%');
});

test('assumptions show the published reference path without custom macro controls', async ({ simulator: page }) => {
  await openPanel(page, 'Assumptions');
  await expect(page.locator('.reference-assumptions')).toContainText('Published economic assumptions');
  await expect(page.locator('.reference-assumptions')).toContainText('stay disabled');
  await expect(page.locator('.assumptions')).toHaveCount(0);
  await expect(page.locator('.reference-assumptions')).toContainText('Unavailable');
});

test('debt/GDP retains precision until formatted as a percentage', async ({ simulator: page }) => {
  await openPanel(page, 'Projections');
  const cells = page.locator('.reference-proj-table tbody tr').first().locator('td');
  await expect(cells).toHaveCount(8);
  const gdp = Number((await cells.nth(6).innerText()).replace(/[^0-9.]/g, ''));
  const debt = Number((await cells.nth(5).innerText()).replace(/[^0-9.]/g, ''));
  const ratio = Number((await cells.nth(7).innerText()).replace(/[^0-9.]/g, ''));
  expect(ratio).toBeCloseTo(100 * 1366.5 / 3427, 1);
  expect(gdp).toBe(3427);
  expect(debt).toBeCloseTo(1366.5, 1);
});
