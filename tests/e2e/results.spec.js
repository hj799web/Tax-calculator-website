const { test, expect, openPanel, confirmBudgetReset } = require('./simulator');
const { snapshot, shareQuery } = require('./fiscal-fixtures');

const current = snapshot(2026);

async function cutOldAgeSecurity(page) {
  await openPanel(page, 'Spending');
  const slider = page.locator('#spending-oldAgeSecurity');
  const spending = page.locator('.budget-totals .spending');
  await expect(slider).toHaveValue('100');
  const baseline = await spending.innerText();
  await slider.press('PageDown');
  await expect(slider).toHaveValue('80');
  await expect(spending).not.toHaveText(baseline);
  const edited = await spending.innerText();
  return { spending, baseline, edited };
}

async function waitForAutosave(page) {
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem('budget-simulator-state'))
      ?.data.spendingCategories.majorTransfersToPersons.children.oldAgeSecurity.adjustmentFactor
  )).toBe(0.8);
}

test('Results: Reset restores default spending', async ({ simulator: page }) => {
  const { spending, baseline } = await cutOldAgeSecurity(page);
  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await confirmBudgetReset(page);
  await expect(spending).toHaveText(baseline, { timeout: 3000 });
});

test('Results: Reset disables Auto-Balance and persists the original totals', async ({ simulator: page }) => {
  const revenue = page.locator('.budget-totals .revenue');
  const initialRevenue = await revenue.innerText();
  const { spending, baseline } = await cutOldAgeSecurity(page);
  await openPanel(page, 'Results');
  const auto = page.getByRole('checkbox', { name: 'Auto-Balance Budget' });
  await auto.check();
  await expect(revenue).not.toHaveText(initialRevenue);
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await confirmBudgetReset(page);
  await expect(spending).toHaveText(baseline, { timeout: 3000 });
  await expect(revenue).toHaveText(initialRevenue);
  await expect(auto).not.toBeChecked();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(spending).toHaveText(baseline);
  await expect(revenue).toHaveText(initialRevenue);
  await expect(auto).not.toBeChecked();
});

test('Results: Save confirms the edited budget', async ({ simulator: page }) => {
  await cutOldAgeSecurity(page);
  await openPanel(page, 'Results');
  await waitForAutosave(page);
  await page.evaluate(() => localStorage.removeItem('budget-simulator-state'));
  let confirmation;
  page.once('dialog', async dialog => {
    confirmation = dialog.message();
    await dialog.accept();
  });
  await page.getByRole('button', { name: 'Save Budget' }).click();
  await expect.poll(() => confirmation, { timeout: 3000 }).toBe('Budget saved successfully!');
  await waitForAutosave(page);
});

test('Results: Save reports a failed storage write', async ({ simulator: page }) => {
  await openPanel(page, 'Results');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
  });
  const dialog = page.waitForEvent('dialog');
  const click = page.getByRole('button', { name: 'Save Budget' }).click();
  const notice = await dialog;
  await notice.accept();
  await click;
  expect(notice.message()).toContain('Budget could not be saved');
});

test('Results: Share opens the budget preview', async ({ simulator: page }) => {
  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Share Budget' }).click();
  await expect(page.getByRole('heading', { name: 'Share Your Budget', level: 2 })).toBeVisible({ timeout: 3000 });
  await checkPreview(page, 'Deficit');
  await expect(page.locator('.link-preview-metrics')).toContainText('Closing accumulated deficit');
  await expect(page.locator('.social-share-modal')).toContainText('temporarily disabled');
  await expect(page.locator('.social-share-modal').getByText('Alberta')).toHaveCount(0);
});

async function checkPreview(page, balance) {
  const result = label => page.locator('.result-item').filter({ hasText: label }).locator('.font-medium').innerText();
  const values = [
    await result('Total Revenue'),
    await result('Total Spending'),
    (await result('Surplus/Deficit')).replace(`${balance}:`, '').replaceAll(/\s/g, ''),
    await result('Closing accumulated deficit'),
  ];
  const preview = page.locator('.link-preview-metrics');
  await expect(preview).toContainText(balance);
  await expect(preview.locator('.metric-value')).toHaveText(values);
  return values;
}

async function copyBudget(page, balance) {
  await page.evaluate(() => {
    navigator.clipboard.writeText = async url => { window.copiedBudget = url; };
  });
  await page.getByRole('button', { name: 'Share Budget' }).click();
  const [revenue, spending, amount, debt] = await checkPreview(page, balance);
  await page.getByRole('button', { name: 'Copy link to share' }).click();
  const link = new URL(await page.evaluate(() => window.copiedBudget));
  expect(link.origin).toBe(new URL(page.url()).origin);
  expect(link.hash).toMatch(/^#\/budget-simulator\?/);
  return { link, revenue, spending, amount, debt };
}

test('Copied link reproduces the edited Results totals in another browser context', async ({ simulator: page, browser }) => {
  await editBudget(page);
  const { link, revenue, spending, amount: surplus, debt } = await copyBudget(page, 'Surplus');
  const query = new URLSearchParams(link.hash.split('?')[1]);
  expect(query.get('v')).toBe('3');
  expect(query.get('vintage')).toBe('2026-11-06');
  expect(query.get('detail')).toBe('2026-12-20');
  expect(query.get('year')).toBe('2026');
  expect(query.get('s_oldAgeSecurity')).toBe('0');
  expect(query.get('s_canadaHealthTransfer')).toBe('0');
  expect(Number(query.get('surplus'))).toBeCloseTo(Number(query.get('revenue')) - Number(query.get('spending')), 8);
  const recipient = await browser.newPage();
  try {
    await recipient.goto(link.href, { waitUntil: 'domcontentloaded' });
    const modal = recipient.locator('.shared-budget-modal');
    await expect(modal.locator('.budget-summary .metric-value')).toHaveText([surplus, revenue, spending, debt]);
    expect(await savedBudget(recipient)).toBeNull();
    await modal.getByRole('button', { name: /Apply This Budget/ }).click();
    await expect(modal).toBeHidden();
    await expect(recipient.locator('.budget-totals .total-value')).toHaveText([revenue, spending, surplus]);
    const applied = JSON.parse(await savedBudget(recipient)).data.spendingCategories;
    expect(applied.majorTransfersToPersons.children.oldAgeSecurity.adjustmentFactor).toBe(0);
    await recipient.reload({ waitUntil: 'domcontentloaded' });
    await openPanel(recipient, 'Spending');
    await expect(recipient.locator('#spending-oldAgeSecurity')).toHaveValue('0');
    await expect(recipient.locator('#spending-canadaHealthTransfer')).toHaveValue('0');
  } finally {
    await recipient.close();
  }
});

const savedBudget = page => page.evaluate(() => localStorage.getItem('budget-simulator-state'));
const fiscalYear = (page, year) => page.getByRole('radio', { name: `${year - 1}-${year}`, exact: true });

test('A shared year and its edits replace an existing budget only on Apply', async ({ simulator: sender, browser }) => {
  test.slow();
  await fiscalYear(sender, 2026).click();
  await openPanel(sender, 'Revenue');
  const tax = page => page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' });
  await expect(tax(sender).locator('.percentage-input')).toHaveValue('100');
  await tax(sender).locator('.percentage-input').fill('110');
  await tax(sender).locator('.percentage-input').blur();
  await openPanel(sender, 'Results');
  const { link, revenue, spending, amount, debt } = await copyBudget(sender, 'Deficit');
  const params = new URLSearchParams(link.hash.split('?')[1]);
  expect(params.get('year')).toBe('2026');
  params.set('revenue', '9999');
  params.set('spending', 'NaN');
  params.set('surplus', '1234');
  params.set('debt', '-100');
  link.hash = `/budget-simulator?${params}`;

  const context = await browser.newContext();
  try {
    const owner = await context.newPage();
    await owner.goto(new URL('/#/simulator', link).href, { waitUntil: 'domcontentloaded' });
    const tourSkip = owner.getByRole('button', { name: 'Skip for now' });
    if (await tourSkip.isVisible().catch(() => false)) await tourSkip.click();
    await fiscalYear(owner, 2022).click();
    const { edited } = await cutOldAgeSecurity(owner);
    await waitForAutosave(owner);
    const original = await savedBudget(owner);
    expect(JSON.parse(original).data.currentYear).toBe(2022);

    const recipient = await context.newPage();
    await recipient.goto(link.href, { waitUntil: 'domcontentloaded' });
    const modal = recipient.locator('.shared-budget-modal');
    await expect(modal.locator('h2')).toContainText('2025-2026');
    await expect(modal.locator('.budget-summary .metric-value')).toHaveText([amount, revenue, spending, debt]);
    await expect(fiscalYear(recipient, 2022)).toBeChecked();
    await expect(recipient.locator('.budget-totals .spending')).toHaveText(edited);
    expect(await savedBudget(recipient)).toBe(original);
    await modal.getByRole('button', { name: 'Close modal' }).click();
    await expect(modal).toBeHidden();
    await openPanel(recipient, 'Spending');
    await expect(modal).toBeHidden();
    await expect(recipient.locator('#spending-oldAgeSecurity')).toHaveValue('80');
    expect(await savedBudget(recipient)).toBe(original);

    await recipient.goto(link.href, { waitUntil: 'domcontentloaded' });
    await expect(modal).toBeVisible();
    expect(await savedBudget(recipient)).toBe(original);
    await modal.getByRole('button', { name: /Apply This Budget/ }).click();
    await expect(modal).toBeHidden();
    await expect(fiscalYear(recipient, 2026)).toBeChecked();
    const applied = JSON.parse(await savedBudget(recipient)).data;
    expect(applied.currentYear).toBe(2026);
    expect(applied.revenueSources.personalIncomeTax.rate).toBe(1.1);
    expect(applied.spendingCategories.majorTransfersToPersons.children.oldAgeSecurity.adjustmentFactor).toBe(1);
    await recipient.reload({ waitUntil: 'domcontentloaded' });
    await expect(fiscalYear(recipient, 2026)).toBeChecked();
    await openPanel(recipient, 'Revenue');
    await expect(tax(recipient).locator('.base-amount')).toContainText(`$${current.pitBillions.toFixed(1)}B`);
    await expect(tax(recipient).locator('.percentage-input')).toHaveValue('110');
    await openPanel(recipient, 'Results');
    await expect(recipient.locator('.result-item .font-medium')).toHaveText([
      revenue, spending, current.debtCharges, `Deficit: ${amount}`, debt,
    ]);
  } finally {
    await context.close();
  }
});

test('Malformed shared controls or years cannot be applied or rewrite a saved budget', async ({ simulator: page }) => {
  await cutOldAgeSecurity(page);
  await waitForAutosave(page);
  const before = await savedBudget(page);
  const viewer = await page.context().newPage();
  const modal = viewer.locator('.shared-budget-modal');
  for (const query of [
    'year=2024&s_healthcare=0',
    'v=3&vintage=2026-11-06&year=2026&s_oldAgeSecurity=0',
    `${shareQuery({ year: '2026', s_oldAgeSecurity: '0' })}`.replace('detail=2026-12-20', 'detail=2026-01-01'),
    shareQuery({ year: '2099', s_oldAgeSecurity: '0' }),
    shareQuery({ year: '2025.5', s_oldAgeSecurity: '0' }),
    `${shareQuery({ year: '2024', s_oldAgeSecurity: '0' })}&year=2026`,
    shareQuery({ r_gst: 'NaN' }),
    shareQuery({ r_personalIncomeTax: '2.1', s_oldAgeSecurity: '1' }),
    shareQuery({ s_canadaHealthTransfer: '-1' }),
    shareQuery({ s_oldAgeSecurity: '' }),
    shareQuery({ year: '', s_oldAgeSecurity: '1' }),
    shareQuery({ year: '2026', s_unknown: '0' }),
    shareQuery({ s_oldAgeSecurity: '2.1' }),
    `${shareQuery({ s_oldAgeSecurity: '1' })}&s_oldAgeSecurity=0`,
    shareQuery({ t_personalTaxCredits: '101' }),
    shareQuery({ r_otherRevenue: '1' }),
    'revenue=400&spending=100',
  ]) {
    await viewer.goto(`/#/budget-simulator?${query}`, { waitUntil: 'domcontentloaded' });
    await expect(modal.getByRole('alert'), query).toContainText('Your budget has not changed');
    await expect(modal.locator('.apply-button')).toHaveCount(0);
    await expect(modal.locator('.metric-value')).toHaveCount(0);
    await modal.getByRole('button', { name: 'Close modal' }).click();
    await expect(modal).toBeHidden();
    expect(await savedBudget(viewer), query).toBe(before);
  }
});

test('Partial schema-3 links use model defaults, not recipient edits or supplied totals', async ({ simulator: page }) => {
  await editBudget(page);
  const viewer = await page.context().newPage();
  const modal = viewer.locator('.shared-budget-modal');
  const year2022 = snapshot(2022);
  const spending = ((year2022.record.totalExpense - year2022.record.expense.oldAgeSecurity) / 1000);
  const deficit = spending - year2022.revenueBillions;
  const debt = year2022.record.closingFederalDebt / 1000
    + year2022.record.budgetBalance / 1000
    - (year2022.revenueBillions - spending);
  await viewer.goto(`/#/budget-simulator?${shareQuery({ year: '2022', s_oldAgeSecurity: '0' })}`, { waitUntil: 'domcontentloaded' });
  await expect(modal.locator('.metric-value')).toHaveText([
    `$${deficit.toFixed(1)}B`,
    year2022.revenue,
    `$${spending.toFixed(1)}B`,
    `$${debt.toFixed(1)}B`,
  ]);
  await viewer.goto(`/#/budget-simulator?${shareQuery({ revenue: '9999', r_personalIncomeTax: '1' })}`, { waitUntil: 'domcontentloaded' });
  await expect(modal.locator('h2')).toContainText('2025-2026');
  await expect(modal.locator('.metric-value')).toHaveText([
    current.deficit, current.revenue, current.spending, current.closingDebt,
  ]);
  await modal.getByRole('button', { name: /Apply This Budget/ }).click();
  await expect(modal).toBeHidden();
  await openPanel(viewer, 'Spending');
  await expect(viewer.locator('#spending-canadaHealthTransfer')).toHaveValue('100');
  await expect(viewer.locator('.tax-expenditure-item .percentage-input')).toHaveCount(0);
});

test('Results: Auto-Balance closes the default deficit', async ({ simulator: page }) => {
  await openPanel(page, 'Results');
  const balance = page.locator('.result-item').filter({ hasText: 'Surplus/Deficit' });
  await expect(balance).toContainText(/Deficit:\s*\$[1-9]/);
  await page.getByRole('checkbox', { name: 'Auto-Balance Budget' }).check();
  await expect(balance).toContainText(/\$0\.0B$/, { timeout: 3000 });
});

test('Auto-Balance stops at relative-factor limits and leaves any residual deficit', async ({ simulator: page }) => {
  await openPanel(page, 'Spending');
  const sliders = page.locator('.spending-card input[type=range]');
  await expect(sliders).toHaveCount(30);
  for (const slider of await sliders.all()) {
    await slider.press('End');
    await expect(slider).toHaveValue('200');
  }
  await openPanel(page, 'Results');
  await page.getByRole('checkbox', { name: 'Auto-Balance Budget' }).check();
  await expect(page.locator('.budget-totals .revenue')).not.toHaveText(current.revenue, { timeout: 3000 });
  await openPanel(page, 'Revenue');
  await expect(page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' })
    .locator('.percentage-input')).toHaveValue('200');
  const rates = await page.locator('.revenue-tile .percentage-input').evaluateAll(inputs =>
    inputs.map(input => ({ rate: input.valueAsNumber, min: Number(input.min), max: Number(input.max) })));
  expect(rates).toHaveLength(8);
  for (const { rate, min, max } of rates) {
    expect(rate).toBeGreaterThanOrEqual(min);
    expect(rate).toBeLessThanOrEqual(max);
    expect(rate).toBe(200);
  }
  const parseDisplayed = text => {
    const match = text.match(/\$(-?[\d,.]+)B/);
    expect(match, text).not.toBeNull();
    return Number(match[1].replaceAll(',', ''));
  };
  await openPanel(page, 'Results');
  const revenueItem = page.locator('.result-item').filter({ hasText: 'Total Revenue' });
  const spendingItem = page.locator('.result-item').filter({ hasText: 'Total Spending' });
  const [revenue, spent] = await Promise.all([
    revenueItem.locator('.font-medium').innerText(),
    spendingItem.locator('.font-medium').first().innerText(),
  ]);
  expect(parseDisplayed(spent)).toBeGreaterThan(parseDisplayed(revenue));
});

test('Auto-Balance follows new spending only while enabled', async ({ simulator: page }) => {
  await openPanel(page, 'Results');
  const auto = page.getByRole('checkbox', { name: 'Auto-Balance Budget' });
  await auto.check();
  const revenue = page.locator('.budget-totals .revenue');
  await expect(revenue).toHaveText(current.spending);
  await openPanel(page, 'Spending');
  await page.locator('#spending-oldAgeSecurity').press('End');
  const afterOas = `$${(current.spendingBillions + current.oasBillions).toFixed(1)}B`;
  await expect(page.locator('.budget-totals .spending')).toHaveText(afterOas);
  await expect(revenue).toHaveText(afterOas, { timeout: 3000 });
  await openPanel(page, 'Results');
  await expect(auto).toBeChecked();
  await auto.uncheck();
  await openPanel(page, 'Spending');
  await page.locator('#spending-canadaHealthTransfer').press('End');
  const afterHealth = `$${(current.spendingBillions + current.oasBillions + current.chtBillions).toFixed(1)}B`;
  await expect(page.locator('.budget-totals .spending')).toHaveText(afterHealth);
  await openPanel(page, 'Results');
  await expect(auto).not.toBeChecked();
  await expect(revenue).toHaveText(afterOas);
});

test('Old Age Security cut autosaves and survives switching panels', async ({ simulator: page }) => {
  const { spending, edited } = await cutOldAgeSecurity(page);
  await openPanel(page, 'Results');
  await waitForAutosave(page);
  await expect(spending).toHaveText(edited);
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('80');
});

test('Reload restores autosaved spending without manual Save', async ({ simulator: page }) => {
  const { spending, edited } = await cutOldAgeSecurity(page);
  await waitForAutosave(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await openPanel(page, 'Spending');
  await expect(spending).toBeVisible();
  await expect(spending).toHaveText(edited, { timeout: 3000 });
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('80');
  await waitForAutosave(page);
});

async function editBudget(page) {
  await openPanel(page, 'Revenue');
  const rate = page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' }).locator('.percentage-input');
  await rate.fill('110');
  await rate.blur();
  await openPanel(page, 'Spending');
  for (const id of ['oldAgeSecurity', 'canadaHealthTransfer']) {
    const slider = page.locator(`#spending-${id}`);
    await slider.press('Home');
    await expect(slider).toHaveValue('0');
  }
  const revenue = current.revenueBillions + current.pitBillions * 0.1;
  const spending = current.spendingBillions - current.oasBillions - current.chtBillions;
  await openPanel(page, 'Results');
  await expect(page.locator('.budget-totals .spending')).toHaveText(`$${spending.toFixed(1)}B`);
  await expect(page.locator('.budget-totals .revenue')).toHaveText(`$${revenue.toFixed(1)}B`);
}

test('Save and reload retain zero spending and relative revenue factors', async ({ simulator: page }) => {
  await editBudget(page);
  const totals = page.locator('.budget-totals .total-value');
  const before = await totals.allInnerTexts();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Save Budget' }).click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(totals).toHaveText(before);
  await openPanel(page, 'Revenue');
  await expect(page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' })
    .locator('.percentage-input')).toHaveValue('110');
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('0');
  await expect(page.locator('#spending-canadaHealthTransfer')).toHaveValue('0');
  await expect(page.locator('.tax-expenditure-item .percentage-input')).toHaveCount(0);
});

async function storageSnapshot(page) {
  await page.waitForTimeout(700);
  return page.evaluate(() => ({
    budget: localStorage.getItem('budget-simulator-state'),
    projection: localStorage.getItem('budget-projection-plan'),
  }));
}

async function applyProjectionEdit(page) {
  await openPanel(page, 'Projections');
  await page.locator('.reference-projections select').nth(1).selectOption('annual');
  await page.locator('.reference-projections input[type="number"]').fill('10');
  await page.getByRole('button', { name: 'Apply change' }).click();
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');
}

test('Results reset keeps ordinary behaviour when no replacement risk exists', async ({ simulator: page }) => {
  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await expect(page.locator('.reset-consent')).toHaveCount(0);
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
  await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
});

test('legacy replace button requires confirmation and cancel keeps the preserved save', async ({ simulator: page }) => {
  await page.evaluate(() => {
    localStorage.setItem('budget-simulator-state', JSON.stringify({
      version: '1.0',
      timestamp: Date.now(),
      data: { currentYear: 2024, revenueSources: { personalIncomeTax: { rate: 21 } } },
    }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  const before = await storageSnapshot(page);

  await page.getByRole('button', { name: 'Replace saved budget' }).click();
  await expect(page.locator('.legacy-replace-consent')).toBeVisible();
  await expect(page.locator('.legacy-replace-consent').getByRole('button', { name: 'Replace saved budget' })).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.legacy-replace-consent')).toHaveCount(0);
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  expect(await storageSnapshot(page)).toEqual(before);
  expect(JSON.parse(before.budget).version).toBe('1.0');

  await page.getByRole('button', { name: 'Replace saved budget' }).click();
  await page.getByRole('checkbox', { name: 'Replace the preserved legacy save' }).check();
  await page.locator('.legacy-replace-consent').getByRole('button', { name: 'Replace saved budget' }).click();
  await expect(page.locator('.legacy-state-notice')).toHaveCount(0);
  const replaced = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(replaced.version).not.toBe('1.0');
});

test('Results reset protects a preserved legacy save until confirmation', async ({ simulator: page }) => {
  await applyProjectionEdit(page);
  await page.evaluate(() => {
    localStorage.setItem('budget-simulator-state', JSON.stringify({
      version: '1.0',
      timestamp: Date.now(),
      data: { currentYear: 2024, revenueSources: { personalIncomeTax: { rate: 21 } } },
    }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  const before = await storageSnapshot(page);
  const historyBefore = await page.locator('.budget-changes-banner').innerText();

  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await expect(page.locator('.reset-consent')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm reset' })).toBeDisabled();
  await expect(page.locator('.reset-consent')).toContainText('previous simulator model');
  await expect(page.locator('.reset-consent')).toContainText('Resetting will replace');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.reset-consent')).toHaveCount(0);
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
  expect(await storageSnapshot(page)).toEqual(before);
  expect(JSON.parse(before.budget).version).toBe('1.0');
  expect(await page.locator('.budget-changes-banner').innerText()).toBe(historyBefore);
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');

  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await confirmBudgetReset(page);
  await expect(page.locator('.legacy-state-notice')).toHaveCount(0);
  const replaced = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(replaced.version).not.toBe('1.0');
});

test('granted reset consent cannot replace a subsequently modified budget', async ({ simulator: page }) => {
  const { spending, baseline, edited } = await cutOldAgeSecurity(page);
  await waitForAutosave(page);
  await applyProjectionEdit(page);
  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await page.getByRole('checkbox', { name: 'Replace the current historical adjustments and any preserved legacy save' }).check();
  await expect(page.getByRole('button', { name: 'Confirm reset' })).toBeEnabled();

  await openPanel(page, 'Spending');
  await page.locator('#spending-oldAgeSecurity').press('PageDown');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('60');
  await expect(spending).not.toHaveText(edited);
  const laterEdit = await spending.innerText();
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem('budget-simulator-state'))
      ?.data.spendingCategories.majorTransfersToPersons.children.oldAgeSecurity.adjustmentFactor
  )).toBe(0.6);

  await openPanel(page, 'Results');
  await expect(page.locator('.reset-consent')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Confirm reset' })).toHaveCount(0);
  await expect(page.locator('.consent-stale')).toContainText('changed after reset consent');
  await expect(spending).toHaveText(laterEdit);
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('60');
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');

  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await expect(page.locator('.reset-consent')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm reset' })).toBeDisabled();
  await confirmBudgetReset(page);
  await expect(spending).toHaveText(baseline, { timeout: 3000 });
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');
});

test('changing the fiscal year invalidates pending reset consent', async ({ simulator: page }) => {
  await cutOldAgeSecurity(page);
  await applyProjectionEdit(page);
  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await page.getByRole('checkbox', { name: 'Replace the current historical adjustments and any preserved legacy save' }).check();
  await expect(page.getByRole('button', { name: 'Confirm reset' })).toBeEnabled();

  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('radio', { name: '2024-2025', exact: true }).click();
  await expect(page.getByRole('radio', { name: '2024-2025', exact: true })).toBeChecked();
  await expect(page.locator('.reset-consent')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Confirm reset' })).toHaveCount(0);
  await expect(page.locator('.consent-stale')).toContainText('changed after reset consent');
  await expect(page.locator('.budget-totals .revenue')).toHaveText(snapshot(2025).revenue);
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');
});

test('replacing a preserved legacy save invalidates pending reset consent', async ({ simulator: page }) => {
  await applyProjectionEdit(page);
  await page.evaluate(() => {
    localStorage.setItem('budget-simulator-state', JSON.stringify({
      version: '1.0',
      timestamp: Date.now(),
      data: { currentYear: 2024, revenueSources: { personalIncomeTax: { rate: 21 } } },
    }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  const { spending, edited } = await cutOldAgeSecurity(page);

  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await page.getByRole('checkbox', { name: 'Replace the current historical adjustments and any preserved legacy save' }).check();
  await expect(page.getByRole('button', { name: 'Confirm reset' })).toBeEnabled();

  await page.getByRole('button', { name: 'Replace saved budget' }).click();
  await page.getByRole('checkbox', { name: 'Replace the preserved legacy save' }).check();
  await page.locator('.legacy-replace-consent').getByRole('button', { name: 'Replace saved budget' }).click();
  await expect(page.locator('.legacy-state-notice')).toHaveCount(0);
  await expect(page.locator('.reset-consent')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Confirm reset' })).toHaveCount(0);
  await expect(page.locator('.consent-stale')).toContainText('changed after reset consent');
  await expect(spending).toHaveText(edited);
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('80');
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');

  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await expect(page.locator('.reset-consent')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm reset' })).toBeDisabled();
});

test('granted legacy replacement consent cannot replace a subsequently modified budget', async ({ simulator: page }) => {
  await applyProjectionEdit(page);
  await page.evaluate(() => {
    localStorage.setItem('budget-simulator-state', JSON.stringify({
      version: '1.0',
      timestamp: Date.now(),
      data: { currentYear: 2024, revenueSources: { personalIncomeTax: { rate: 21 } } },
    }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.legacy-state-notice')).toBeVisible();

  await page.getByRole('button', { name: 'Replace saved budget' }).click();
  await page.getByRole('checkbox', { name: 'Replace the preserved legacy save' }).check();
  await expect(page.locator('.legacy-replace-consent').getByRole('button', { name: 'Replace saved budget' })).toBeEnabled();

  await openPanel(page, 'Spending');
  await page.locator('#spending-oldAgeSecurity').press('PageDown');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('80');
  await expect(page.locator('.legacy-replace-consent')).toHaveCount(0);
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  await expect(page.locator('.consent-stale')).toContainText('changed after replacement consent');
  const preserved = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(preserved.version).toBe('1.0');
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');

  await page.getByRole('button', { name: 'Replace saved budget' }).click();
  await expect(page.locator('.legacy-replace-consent').getByRole('button', { name: 'Replace saved budget' })).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Replace the preserved legacy save' }).check();
  await page.locator('.legacy-replace-consent').getByRole('button', { name: 'Replace saved budget' }).click();
  await expect(page.locator('.legacy-state-notice')).toHaveCount(0);
  const replaced = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(replaced.version).not.toBe('1.0');
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');
});

test('Results reset of modified historical inputs requires confirmation and cancel is non-mutating', async ({ simulator: page }) => {
  const { spending, baseline, edited } = await cutOldAgeSecurity(page);
  await waitForAutosave(page);
  await applyProjectionEdit(page);
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('80');
  const before = await storageSnapshot(page);
  const historyBefore = await page.locator('.budget-changes-banner').innerText();
  expect(historyBefore).toContain('Old Age Security');

  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await expect(page.locator('.reset-consent')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm reset' })).toBeDisabled();
  await expect(page.locator('.reset-consent')).toContainText('Resetting will replace the current historical adjustments');
  await expect(spending).toHaveText(edited);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.reset-consent')).toHaveCount(0);
  await expect(spending).toHaveText(edited);
  expect(await storageSnapshot(page)).toEqual(before);
  expect(await page.locator('.budget-changes-banner').innerText()).toBe(historyBefore);
  await expect(page.locator('.budget-changes-banner')).not.toContainText('Budget Reset');
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('80');
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');

  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await confirmBudgetReset(page);
  await expect(spending).toHaveText(baseline, { timeout: 3000 });
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('100');
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');
});
