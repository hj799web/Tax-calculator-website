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
    knownIssue('G1');
    expect(status.trim()).not.toBe('');
  });

  test('raising the revenue target above current revenue updates status', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .revenue')).toHaveText('$433.9B');
    await setGoal(page, 'revenue', 400);
    const before = await goalStatus(page).innerText();
    expect(before.trim()).not.toBe('');
    await setGoal(page, 'revenue', 500);
    const after = await goalStatus(page).innerText();
    expect(after.trim()).not.toBe('');
    knownIssue('G2');
    expect(after).not.toEqual(before);
  });

  test('goal Auto-Balance brings a deficit within $0.5B of zero', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .deficit')).toHaveText('$59.0B');
    await setGoal(page, 'deficit', 0);
    await page.getByLabel('Auto-balance budget to match goal').check();
    await expect(page.locator('#target-deficit')).toBeDisabled();
    const totals = page.locator('.budget-totals .revenue, .budget-totals .spending');
    await expect(totals).toHaveCount(2);
    knownIssue('G3');
    await expect.poll(async () => {
      const [revenue, spending] = (await totals.allInnerTexts()).map(s => Number(s.slice(1, -1)));
      return Math.abs(spending - revenue);
    }).toBeLessThanOrEqual(0.5);
  });

  test('a deficit above target is not reported as a surplus', async ({ simulator: page }) => {
    await expect(page.locator('.budget-totals .deficit')).toHaveText('$59.0B');
    await setGoal(page, 'deficit', 20);
    const status = await goalStatus(page).innerText();
    expect(status.trim()).not.toBe('');
    knownIssue('G4');
    expect(status).not.toMatch(/\bsurplus\b/i);
  });

  test('the deficit input label has no unresolved placeholders', async ({ simulator: page }) => {
    await setGoal(page, 'deficit', 20);
    const label = await page.locator('label[for="target-deficit"]').innerText();
    expect(label.trim()).not.toBe('');
    knownIssue('G5');
    expect(label).not.toMatch(/\{+\s*type\s*\}+/);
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
