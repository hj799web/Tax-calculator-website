const { test, expect, openPanel, knownIssue } = require('./simulator');

async function edit(input, value) {
  await input.fill(String(value));
  await input.blur();
}

async function setGoal(page, type, value) {
  await edit(page.locator(`#target-${type}`), value);
  await expect(page).toHaveURL(new RegExp(`[?&]${type}Goal=${value}(&|$)`));
}

// Each status test sets just one goal. Read its status separately from the gap message.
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
    await expect(page.locator('.budget-totals .deficit')).toHaveText('$59.0B');
    await setGoal(page, 'deficit', 0);
    await expect(page.locator('#target-deficit')).toHaveValue('0');
    const status = await goalStatus(page).innerText();
    expect(status.trim()).not.toBe('');
    expect(status).toMatch(/too large/i);
  });

  test('raising the revenue target above current revenue updates status', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .revenue')).toHaveText('$433.9B');
    await setGoal(page, 'revenue', 400);
    const before = await goalStatus(page).innerText();
    expect(before.trim()).not.toBe('');
    await setGoal(page, 'revenue', 500);
    const after = await goalStatus(page).innerText();
    expect(after.trim()).not.toBe('');
    expect(before).toMatch(/Over Target/);
    expect(after).toMatch(/Under Target/);
    expect(after).not.toEqual(before);
  });

  test('goal Auto-Balance brings a deficit within $0.5B of zero', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .deficit')).toHaveText('$59.0B');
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
    await expect(page.locator('.budget-totals .deficit')).toHaveText('$59.0B');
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
    await expect(page.locator('.budget-totals .deficit')).toHaveText('$59.0B');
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
    await expect(page.locator('.goal-tracker')).toContainText('Under Target');
    await expect(page.locator('.goal-tracker')).toContainText(/Deficit is too large/i);
    await expect(page.locator('.goal-tracker')).toContainText('$66.1B');
    await expect(page.locator('.goal-tracker')).toContainText('$39.0B');
  });

  test('compatible simultaneous goals can both be met by Auto-Balance', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .spending')).toHaveText('$492.9B');
    await setGoal(page, 'revenue', 472.9);
    await setGoal(page, 'deficit', 20);
    await page.getByLabel('Auto-balance budget to match goal').check();
    await expect(page.locator('.budget-totals .revenue')).toHaveText('$472.9B');
    await expect(page.locator('.budget-totals .deficit')).toHaveText('$20.0B');
    await expect(page.locator('.goal-tracker')).toContainText('Revenue Goal:');
    await expect(page.locator('.goal-tracker')).toContainText('On Target');
    await expect(page.locator('.goal-tracker')).not.toContainText(/could not meet the goal/i);
    await expect(page.locator('.goal-tracker')).not.toContainText(/Under Target|Over Target|too large|too small|instead of/i);
  });

  test('incompatible simultaneous goals are not reported as achieved', async ({ simulator: page }) => {
    await setGoal(page, 'revenue', 500);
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
    const rates = await page.locator('.revenue-tile .percentage-input').evaluateAll(inputs =>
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
    await expect(page.locator('.goal-tracker')).toContainText('Under Target');
    await expect(page.locator('.goal-tracker')).toContainText(/too large/i);
  });

  test('spending edits and active goals both survive reload', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 20);
    await openPanel(page, 'Spending');
    await page.locator('#spending-healthcare').press('Home');
    await expect(page.locator('.budget-totals .spending')).toHaveText('$442.5B');
    await expect.poll(() => page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('budget-simulator-state') || 'null');
      return {
        healthcare: saved?.data?.spendingCategories?.healthcare?.adjustmentFactor,
        deficit: saved?.data?.budgetGoals?.targetDeficit ?? saved?.data?.budgetGoals?.deficitTarget,
      };
    })).toEqual({ healthcare: 0, deficit: 20 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.budget-totals .spending')).toHaveText('$442.5B');
    await openPanel(page, 'Goals');
    await expect(page.getByLabel('Enable Budget Goals')).toBeChecked();
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/too small/i);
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
    await expect(page.locator('.goal-tracker')).toContainText('$39.0B');
  });

  test('a spending cut updates an active deficit goal from the new totals', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 20);
    await expect(goalStatus(page)).toHaveText(/too large/i);
    await openPanel(page, 'Spending');
    await page.locator('#spending-healthcare').press('Home');
    await expect(page.locator('#spending-healthcare')).toHaveValue('0');
    await expect(page.locator('.budget-totals .spending')).toHaveText('$442.5B');
    await openPanel(page, 'Goals');
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/too small/i);
  });

  test('Reset restores original totals and keeps active goals', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 20);
    await openPanel(page, 'Spending');
    await page.locator('#spending-healthcare').press('Home');
    await expect(page.locator('.budget-totals .spending')).toHaveText('$442.5B');
    await openPanel(page, 'Results');
    await page.getByRole('button', { name: 'Reset Budget' }).click();
    await expect(page.locator('.budget-totals .revenue')).toHaveText('$433.9B');
    await expect(page.locator('.budget-totals .spending')).toHaveText('$492.9B');
    await expect(page.locator('.budget-totals .deficit')).toHaveText('$59.0B');
    await openPanel(page, 'Goals');
    await expect(page.getByLabel('Enable Budget Goals')).toBeChecked();
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/too large/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.budget-totals .revenue')).toHaveText('$433.9B');
    await expect(page.locator('.budget-totals .spending')).toHaveText('$492.9B');
    await openPanel(page, 'Goals');
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/too large/i);
  });

  test('a shared budget is applied only after consent and then reclassifies active goals', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 20);
    await expect(page.locator('.budget-totals .spending')).toHaveText('$492.9B');
    await page.goto('/#/budget-simulator?year=2024&s_healthcare=0', { waitUntil: 'domcontentloaded' });
    const modal = page.locator('.shared-budget-modal');
    await expect(modal).toBeVisible();
    await expect(page.locator('.budget-totals .spending')).toHaveText('$492.9B');
    await modal.getByRole('button', { name: 'Close modal' }).click();
    await expect(modal).toBeHidden();
    await expect(page.locator('.budget-totals .spending')).toHaveText('$492.9B');
    await openPanel(page, 'Goals');
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/too large/i);

    await page.goto('/#/budget-simulator?year=2024&s_healthcare=0', { waitUntil: 'domcontentloaded' });
    await expect(modal).toBeVisible();
    await expect(page.locator('.budget-totals .spending')).toHaveText('$492.9B');
    await modal.getByRole('button', { name: /Apply This Budget/ }).click();
    await expect(modal).toBeHidden();
    await expect(page.locator('.budget-totals .spending')).toHaveText('$442.5B');
    await openPanel(page, 'Goals');
    await expect(page.locator('#target-deficit')).toHaveValue('20');
    await expect(goalStatus(page)).toHaveText(/too small/i);
  });
});

const projectionRows = page => page.locator('.proj-table tbody tr');

test('projection balances and debt roll forward across deficits and surpluses', async ({ simulator: page }) => {
  await openPanel(page, 'Projections');
  const rows = projectionRows(page);
  await expect(rows).toHaveCount(10);
  const data = (await rows.allInnerTexts()).map(row => row.split('\t').map(Number));
  expect(data[0][4]).toBeLessThan(0);
  expect(data.at(-1)[4]).toBeGreaterThan(0);
  for (const [i, [year, , revenue, spending, balance, debt]] of data.entries()) {
    expect(year).toBe(data[0][0] + i);
    // Each displayed amount is rounded independently to $0.1B.
    expect(Math.abs(balance - (revenue - spending))).toBeLessThan(0.15);
    if (i) expect(Math.abs(debt - (data[i - 1][5] - balance))).toBeLessThan(0.15);
  }
});

test('shortened horizon compounds GDP at default growth and inflation', async ({ simulator: page }) => {
  await openPanel(page, 'Projections');
  const setting = name => page.locator('.assumptions .row').filter({ hasText: name }).getByRole('spinbutton');
  const growth = Number(await setting('Real GDP growth').inputValue());
  const inflation = Number(await setting('Inflation').inputValue());
  const factor = 1 + (growth + inflation) / 100;
  await edit(setting('Horizon'), 3);
  const rows = projectionRows(page);
  await expect(rows).toHaveCount(3);
  const gdp = rows.locator('td:nth-child(2)');
  await expect(gdp).toHaveText([0, 1, 2].map(year => (2500 * factor ** year).toFixed(1)));
});

test('debt/GDP retains precision until formatted as a percentage', async ({ simulator: page }) => {
  await openPanel(page, 'Projections');
  const cells = projectionRows(page).first().getByRole('cell');
  await expect(cells).toHaveCount(7);
  const [, gdp, , , , debt, ratio] = await cells.allInnerTexts();
  knownIssue('P1');
  expect(parseFloat(ratio)).toBeCloseTo(100 * Number(debt) / Number(gdp), 1);
});
