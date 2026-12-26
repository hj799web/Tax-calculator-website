const { test, expect, openPanel } = require('./simulator');
const { snapshot } = require('./fiscal-fixtures');

const current = snapshot(2026);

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

test('Revenue subtotals, program groups and fixed accounting lines reconcile with Overview', async ({ simulator: page }) => {
  const totals = await overview(page);
  await openPanel(page, 'Revenue');
  const groups = page.locator('.revenue-controls .group-total');
  await expect(groups).toHaveCount(3);
  const sum = (await groups.allTextContents()).map(billions).reduce((a, b) => a + b);
  expect(Math.abs(totals.revenue - sum)).toBeLessThan(0.11);

  await openPanel(page, 'Spending');
  const group = name => page.locator('.group-summary').filter({ hasText: name }).innerText();
  const programs = billions(await group('Major transfers to persons')) + billions(await group('Other consolidated expenses'));
  const fixed = billions(await group('Fixed historical accounting'));
  expect(Math.abs(totals.spending - programs - fixed)).toBeLessThan(0.11);
  expect(totals.interest).toBeCloseTo(current.record.expense.publicDebtCharges / 1000, 1);
});

test('Income tax slider and dollar amount update the relative factor and revenue tile', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const tile = incomeTax(page);
  const rate = tile.locator('.percentage-input');
  const amount = tile.locator('.amount-input');
  await tile.getByRole('slider').press('ArrowRight');
  await expect(rate).toHaveValue('101');
  await expect(amount).toHaveValue((current.pitBillions * 1.01).toFixed(1));
  const target = Number((current.pitBillions * 1.1).toFixed(1));
  await commit(amount, target);
  await expect(rate).toHaveValue('110');
  await expect(tile.locator('.total-amount')).toContainText(`$${target.toFixed(1)}B`);
});

test('A relative revenue edit changes only revenue; Results labels the deficit', async ({ simulator: page }) => {
  const initial = await overview(page);
  await openPanel(page, 'Revenue');
  const tile = incomeTax(page);
  await commit(tile.locator('.percentage-input'), 110);
  const expectedAmount = current.pitBillions * 1.1;
  await expect(tile.locator('.amount-input')).toHaveValue(expectedAmount.toFixed(1));
  const changed = await overview(page);
  expect(Math.abs(changed.revenue - initial.revenue - current.pitBillions * 0.1)).toBeLessThan(0.11);
  expect(changed.spending).toBe(initial.spending);
  expect(changed.deficit).toBeGreaterThan(0);
  await openPanel(page, 'Results');
  const balance = page.locator('.result-item').filter({ hasText: 'Surplus/Deficit' });
  await expect(balance).toContainText('Deficit:');
  expect(billions(await balance.innerText())).toBeCloseTo(changed.deficit, 1);
});

test('B1: a relative edit preserves the original personal income tax comparison base', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const tile = incomeTax(page);
  const original = await tile.locator('.base-amount').innerText();
  await commit(tile.locator('.percentage-input'), 110);
  await expect(tile.locator('.total-amount')).toContainText(`$${(current.pitBillions * 1.1).toFixed(1)}B`);
  const currentBase = await tile.locator('.base-amount').innerText();
  expect(currentBase).toBe(original);
  expect(currentBase).toContain(`$${current.pitBillions.toFixed(1)}B`);
  await expect(tile.locator('.total-amount')).toContainText(`+$${(current.pitBillions * 0.1).toFixed(1)}B`);
  await page.locator('.year-selector').getByRole('radio', { checked: true }).click();
  await expect(tile.getByRole('slider')).toHaveValue('110');
});

test('Spending dollars update the percentage, deficit and Results; category reset restores totals', async ({ simulator: page }) => {
  const initial = await overview(page);
  await openPanel(page, 'Spending');
  const tile = page.locator('.main-category-item').filter({ has: page.locator('#spending-oldAgeSecurity') });
  const raised = current.oasBillions * 1.25;
  await commit(tile.locator('.amount-input'), raised);
  await expect(tile.getByRole('slider')).toHaveValue('125');
  await expect(tile.locator('.percentage-input')).toHaveValue('125');
  const changed = await overview(page);
  expect(changed.spending - initial.spending).toBeCloseTo(current.oasBillions * 0.25, 1);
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
  const tile = page.locator('.main-category-item').filter({ has: page.locator('#spending-oldAgeSecurity') });
  const rate = tile.locator('.percentage-input');
  await rate.fill('125');
  await rate.press('Tab');
  await expect(tile.locator('.amount-input')).toBeFocused();
  await expect(tile.locator('.impact-value')).toContainText(`$${(current.oasBillions * 1.25).toFixed(1)}B`);
  await expect(tile.locator('.amount-input')).toHaveValue(String(current.oasBillions * 1.25));
  await page.keyboard.press('Tab');
  await expect(tile.locator('.amount-input')).not.toBeFocused();
  await page.clock.runFor(300);
  const spending = (await overview(page)).spending;
  expect(spending).toBeCloseTo(current.spendingBillions + current.oasBillions * 0.25, 1);
});

for (const [category, base, group] of [
  ['oldAgeSecurity', current.oasBillions, 'Major transfers to persons'],
  ['canadaHealthTransfer', current.chtBillions, 'Other consolidated expenses'],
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
    const remaining = group === 'Major transfers to persons'
      ? (current.record.expense.childrensBenefits + current.record.expense.employmentInsurance) / 1000
      : before - base;
    await expect(subtotal).toContainText(`$${remaining.toFixed(1)}B`);
    const changed = await overview(page);
    expect(changed.spending).toBe(Number((current.spendingBillions - base).toFixed(1)));
    expect(changed.revenue).toBe(initial.revenue);
    return tile;
  };

  test(`B3: ${category} stays at 0% after changing panels`, async ({ simulator: page }) => {
    const tile = await zeroSpending(page);
    await openPanel(page, 'Spending');
    await expect(tile).toBeVisible();
    const values = await tile.locator('input').evaluateAll(inputs => inputs.map(input => input.valueAsNumber));
    expect(values).toEqual([0, 0, 0]);
  });

  test(`B4: a full ${category} cut to zero does not rewrite the published forecast`, async ({ simulator: page }) => {
    await zeroSpending(page);
    await openPanel(page, 'Projections');
    await expect(page.locator('.reference-proj-table')).toContainText('Published forecast');
    await expect(page.locator('.reference-proj-table tbody tr').first()).toContainText('Deficit $62.3B');
    await expect(page.locator('.proj-table')).toHaveCount(0);
  });
}

test('B5: a pending revenue refresh does not discard the next edit', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const tile = incomeTax(page);
  const rate = tile.locator('.percentage-input');
  await expect(rate).toHaveValue('100');
  const start = Date.now();
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start + 1000);
  await commit(tile.locator('.amount-input'), Number((current.pitBillions * 1.1).toFixed(1)));
  await expect(rate).toHaveValue('110');
  await rate.fill('130');
  await expect(rate).toHaveValue('130');
  await page.clock.runFor(100);
  await expect(rate).toHaveValue('130');
  await rate.blur();
  await page.clock.runFor(500);
  const currentTotal = await tile.locator('.total-amount').innerText();
  expect(currentTotal).toContain(`$${(current.pitBillions * 1.3).toFixed(1)}B`);
  await expect(tile.getByRole('slider')).toHaveValue('130');
  await expect(tile.locator('.amount-input')).toHaveValue((current.pitBillions * 1.3).toFixed(1));
});
