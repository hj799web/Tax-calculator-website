const { test, expect, openPanel, knownIssue } = require('./simulator');

// All amounts are displayed in CAD billions, rounded to one decimal place.
function billions(text) {
  const match = text.match(/\$(-?[\d,.]+)B/);
  expect(match, text).not.toBeNull();
  return Number(match[1].replaceAll(',', ''));
}

async function overview(page) {
  await openPanel(page, 'Overview');
  const metrics = page.locator('.overview .kpi strong');
  await expect(metrics).toHaveCount(5);
  const [revenue, spending, interest, deficit] = (await metrics.allTextContents()).slice(0, 4).map(billions);
  expect(Math.abs(spending - revenue - deficit)).toBeLessThan(0.11);
  return { revenue, spending, interest, deficit };
}

async function commit(input, value) {
  await input.fill(String(value));
  await input.blur();
}

function incomeTax(page) {
  return page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' });
}

test('Revenue subtotals, program groups and fixed debt charges reconcile with Overview', async ({ simulator: page }) => {
  const totals = await overview(page);
  await openPanel(page, 'Revenue');
  const groups = page.locator('.revenue-controls .group-total');
  await expect(groups).toHaveCount(3);
  const sum = (await groups.allTextContents()).map(billions).reduce((a, b) => a + b);
  expect(Math.abs(totals.revenue - sum)).toBeLessThan(0.11);

  await openPanel(page, 'Spending');
  // Other Categories already includes Government Operations; don't count it twice.
  const group = name => page.locator('.group-summary').filter({ hasText: name }).innerText();
  const programs = billions(await group('Main Categories')) + billions(await group('Other Categories'));
  expect(Math.abs(totals.spending - programs - totals.interest)).toBeLessThan(0.11);
});

test('Income tax slider and dollar amount update the rate and revenue tile', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const tile = incomeTax(page);
  const rate = tile.locator('.percentage-input');
  const amount = tile.locator('.amount-input');
  await tile.getByRole('slider').press('ArrowRight');
  await expect(rate).toHaveValue('21.1');
  await expect(amount).toHaveValue('211');
  await commit(amount, 220);
  await expect(rate).toHaveValue('22');
  await expect(tile.locator('.total-amount')).toContainText('$220.0B');
});

test('A rate edit changes only revenue; Results labels the surplus', async ({ simulator: page }) => {
  const initial = await overview(page);
  await openPanel(page, 'Revenue');
  const tile = incomeTax(page);
  await commit(tile.locator('.percentage-input'), 30);
  await expect(tile.locator('.amount-input')).toHaveValue('300');
  const changed = await overview(page);
  expect(Math.abs(changed.revenue - initial.revenue - 90)).toBeLessThan(0.11);
  expect(changed.spending).toBe(initial.spending);
  expect(changed.deficit).toBeLessThan(0);
  await openPanel(page, 'Results');
  const balance = page.locator('.result-item').filter({ hasText: 'Surplus/Deficit' });
  await expect(balance).toContainText('Surplus: +');
  expect(billions(await balance.innerText())).toBeCloseTo(-changed.deficit, 1);
});

test('B1: a rate edit preserves the original personal income tax comparison base', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const tile = incomeTax(page);
  const original = await tile.locator('.base-amount').innerText();
  await commit(tile.locator('.percentage-input'), 30);
  await expect(tile.locator('.total-amount')).toContainText('$300.0B');
  const current = await tile.locator('.base-amount').innerText();
  expect(current).toBe(original);
  expect(current).toContain('$210.0B');
  await expect(tile.locator('.total-amount')).toContainText('+$90.0B');
  await page.locator('.year-selector').getByRole('radio', { checked: true }).click();
  await expect(tile.getByRole('slider')).toHaveValue('30');
});

test('Spending dollars update the percentage, deficit and Results; category reset restores totals', async ({ simulator: page }) => {
  const initial = await overview(page);
  await openPanel(page, 'Spending');
  const tile = page.locator('.main-category-item').filter({ has: page.locator('#spending-healthcare') });
  await commit(tile.locator('.amount-input'), 63);
  await expect(tile.getByRole('slider')).toHaveValue('125');
  await expect(tile.locator('.percentage-input')).toHaveValue('125');
  const changed = await overview(page);
  expect(changed.spending - initial.spending).toBeCloseTo(12.6, 1);
  expect(changed.revenue).toBe(initial.revenue);
  await openPanel(page, 'Results');
  const balance = page.locator('.result-item').filter({ hasText: 'Surplus/Deficit' });
  await expect(balance).toContainText('Deficit:');
  expect(billions(await balance.innerText())).toBeCloseTo(changed.deficit, 1);
  await openPanel(page, 'Spending');
  await tile.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(tile.getByRole('slider')).toHaveValue('100');
  expect(await overview(page)).toEqual(initial);
});

test('B2: tabbing through the unchanged amount field preserves a percentage edit', async ({ simulator: page }) => {
  await page.clock.install();
  await openPanel(page, 'Spending');
  const tile = page.locator('.main-category-item').filter({ has: page.locator('#spending-healthcare') });
  const rate = tile.locator('.percentage-input');
  await rate.fill('125');
  await rate.press('Tab');
  await expect(tile.locator('.amount-input')).toBeFocused();
  await expect(tile.locator('.impact-value')).toContainText('$63.0B');
  await expect(tile.locator('.amount-input')).toHaveValue('63');
  await page.keyboard.press('Tab');
  await expect(tile.locator('.amount-input')).not.toBeFocused();
  // Advance past the component's 150 ms debounced commit before reading the total.
  await page.clock.runFor(300);
  const spending = (await overview(page)).spending;
  expect(spending).toBeCloseTo(505.5, 1);
});

for (const [category, base, group] of [
  ['healthcare', 50.4, 'Main Categories'],
  ['studentLoans', 24, 'Other Categories'],
]) {
  const zeroSpending = async page => {
    const initial = await overview(page);
    await openPanel(page, 'Spending');
    const subtotal = page.locator('.group-summary').filter({ hasText: group });
    const before = billions(await subtotal.innerText());
    const tile = page.locator('.main-category-item, .subcategory-item')
      .filter({ has: page.locator(`#spending-${category}`) });
    await commit(tile.locator('.percentage-input'), 125);
    await expect(tile.getByRole('slider')).toHaveValue('125');
    await commit(tile.locator('.percentage-input'), 0);
    await expect(subtotal).toContainText(`$${(before - base).toFixed(1)}B`);
    const changed = await overview(page);
    expect(changed.spending).toBeCloseTo(initial.spending - base, 1);
    expect(changed.revenue).toBe(initial.revenue);
    return tile;
  };

  test(`B3: ${category} stays at 0% after changing panels`, async ({ simulator: page }) => {
    const tile = await zeroSpending(page);
    await openPanel(page, 'Spending');
    await expect(tile).toBeVisible();
    const values = await tile.locator('input').evaluateAll(inputs => inputs.map(input => input.valueAsNumber));
    knownIssue('B3');
    expect(values).toEqual([0, 0, 0]);
  });

  test(`B4: projections include the full ${category} cut to zero`, async ({ simulator: page }) => {
    const projectedSpending = async () => {
      await openPanel(page, 'Projections');
      const row = page.locator('.proj-table tbody tr').first();
      return Number(await row.locator('td').nth(3).innerText());
    };
    const before = await projectedSpending();
    await zeroSpending(page);
    const after = await projectedSpending();
    // Compare deltas: projection interest is modeled separately from fixed costs.
    knownIssue('B4');
    expect(after).toBeCloseTo(before - base, 1);
  });
}

test('B5: a pending revenue refresh does not discard the next edit', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const tile = incomeTax(page);
  const rate = tile.locator('.percentage-input');
  await expect(rate).toHaveValue('21');
  // Freeze time so the second edit always precedes the first edit's 50 ms refresh.
  const start = Date.now();
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start + 1000);
  await commit(tile.locator('.amount-input'), 220);
  await expect(rate).toHaveValue('22');
  await rate.fill('30');
  await expect(rate).toHaveValue('30');
  await page.clock.runFor(100);
  await expect(rate).toHaveValue('30');
  await rate.blur();
  await page.clock.runFor(500);
  const current = await tile.locator('.total-amount').innerText();
  expect(current).toContain('$300.0B');
  await expect(tile.getByRole('slider')).toHaveValue('30');
  await expect(tile.locator('.amount-input')).toHaveValue('300');
});
