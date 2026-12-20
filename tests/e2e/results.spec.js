const { test, expect, openPanel } = require('./simulator');

async function cutHealthcare(page) {
  await openPanel(page, 'Spending');
  const slider = page.locator('#spending-healthcare');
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
    JSON.parse(localStorage.getItem('budget-simulator-state'))?.data.spendingCategories.healthcare.adjustmentFactor
  )).toBe(0.8);
}

test('Results: Reset restores default spending', async ({ simulator: page }) => {
  const { spending, baseline } = await cutHealthcare(page);
  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await expect(spending).toHaveText(baseline, { timeout: 3000 });
});

test('Results: Reset disables Auto-Balance and persists the original totals', async ({ simulator: page }) => {
  const revenue = page.locator('.budget-totals .revenue');
  const initialRevenue = await revenue.innerText();
  const { spending, baseline } = await cutHealthcare(page);
  await openPanel(page, 'Results');
  const auto = page.getByRole('checkbox', { name: 'Auto-Balance Budget' });
  await auto.check();
  await expect(revenue).not.toHaveText(initialRevenue);
  await page.getByRole('button', { name: 'Reset Budget' }).click();
  await expect(spending).toHaveText(baseline, { timeout: 3000 });
  await expect(revenue).toHaveText(initialRevenue);
  await expect(auto).not.toBeChecked();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(spending).toHaveText(baseline);
  await expect(revenue).toHaveText(initialRevenue);
  await expect(auto).not.toBeChecked();
});

test('Results: Save confirms the edited budget', async ({ simulator: page }) => {
  await cutHealthcare(page);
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
});

async function checkPreview(page, balance) {
  const result = label => page.locator('.result-item').filter({ hasText: label }).locator('.font-medium').innerText();
  const values = [
    await result('Total Revenue'),
    await result('Total Spending'),
    (await result('Surplus/Deficit')).replace(`${balance}:`, '').replaceAll(/\s/g, ''),
    await result('Debt-to-GDP Ratio'),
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
  expect(query.get('year')).toBe('2024');
  expect(query.get('s_healthcare')).toBe('0');
  expect(query.get('s_studentLoans')).toBe('0');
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
    expect(applied.healthcare.adjustmentFactor).toBe(0);
    await recipient.reload({ waitUntil: 'domcontentloaded' });
    await openPanel(recipient, 'Spending');
    await expect(recipient.locator('#spending-healthcare')).toHaveValue('0');
    await expect(recipient.locator('#spending-studentLoans')).toHaveValue('0');
  } finally {
    await recipient.close();
  }
});

const savedBudget = page => page.evaluate(() => localStorage.getItem('budget-simulator-state'));
const fiscalYear = (page, year) => page.getByRole('radio', { name: `${year - 1}-${year}`, exact: true });

test('A shared year and its edits replace an existing budget only on Apply', async ({ simulator: sender, browser }) => {
  test.slow(); // Two independent budgets, a fresh recipient tab and a full reload.
  await fiscalYear(sender, 2026).click();
  await openPanel(sender, 'Revenue');
  const tax = page => page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' });
  await expect(tax(sender).locator('.percentage-input')).toHaveValue('22');
  await tax(sender).locator('.percentage-input').fill('24');
  await tax(sender).locator('.percentage-input').blur();
  await openPanel(sender, 'Results');
  const { link, revenue, spending, amount, debt } = await copyBudget(sender, 'Deficit');
  const params = new URLSearchParams(link.hash.split('?')[1]);
  expect(params.get('year')).toBe('2026');
  // A recipient must see the same four figures even when every summary field lies.
  params.set('revenue', '9999');
  params.set('spending', 'NaN');
  params.set('surplus', '1234');
  params.set('debt', '-100');
  link.hash = `/budget-simulator?${params}`;

  const context = await browser.newContext();
  try {
    const owner = await context.newPage();
    await owner.goto(new URL('/#/simulator', link).href, { waitUntil: 'domcontentloaded' });
    await owner.getByRole('button', { name: 'Skip for now' }).click();
    await fiscalYear(owner, 2022).click();
    const { edited } = await cutHealthcare(owner);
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
    await expect(recipient.locator('#spending-healthcare')).toHaveValue('80');
    expect(await savedBudget(recipient)).toBe(original);

    await recipient.goto(link.href, { waitUntil: 'domcontentloaded' });
    await expect(modal).toBeVisible();
    expect(await savedBudget(recipient)).toBe(original);
    await modal.getByRole('button', { name: /Apply This Budget/ }).click();
    await expect(modal).toBeHidden();
    await expect(fiscalYear(recipient, 2026)).toBeChecked();
    const applied = JSON.parse(await savedBudget(recipient)).data;
    expect(applied.currentYear).toBe(2026);
    expect(applied.revenueSources.personalIncomeTax.rate).toBe(24);
    expect(applied.spendingCategories.healthcare.adjustmentFactor).toBe(1);
    await recipient.reload({ waitUntil: 'domcontentloaded' });
    await expect(fiscalYear(recipient, 2026)).toBeChecked();
    await openPanel(recipient, 'Revenue');
    await expect(tax(recipient).locator('.base-amount')).toContainText('$220.0B');
    await expect(tax(recipient).locator('.percentage-input')).toHaveValue('24');
    await openPanel(recipient, 'Results');
    await expect(recipient.locator('.result-item .font-medium')).toHaveText([
      revenue, spending, '$47.3B', `Deficit: ${amount}`, debt,
    ]);
  } finally {
    await context.close();
  }
});

test('Malformed shared controls or years cannot be applied or rewrite a saved budget', async ({ simulator: page }) => {
  await cutHealthcare(page);
  await waitForAutosave(page);
  const before = await savedBudget(page);
  const viewer = await page.context().newPage();
  const modal = viewer.locator('.shared-budget-modal');
  for (const query of [
    'year=2099&s_healthcare=0', 'year=2025.5&s_healthcare=0', 'year=2024&year=2026&s_healthcare=0',
    'r_gst=NaN', 'r_personalIncomeTax=51&s_healthcare=1', 's_studentLoans=-1', 's_healthcare=',
    'year=&s_healthcare=1', 'year=2026&s_unknown=0', 's_healthcare=2.1',
    's_healthcare=1&s_healthcare=0', 't_personalTaxCredits=101', 'revenue=400&spending=100',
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

test('Partial and legacy links use model defaults, not recipient edits or supplied totals', async ({ simulator: page }) => {
  await editBudget(page);
  const viewer = await page.context().newPage();
  const modal = viewer.locator('.shared-budget-modal');
  await viewer.goto('/#/budget-simulator?year=2022&s_healthcare=0', { waitUntil: 'domcontentloaded' });
  await expect(modal.locator('.metric-value')).toHaveText(['$31.5B', '$411.0B', '$442.5B', '48.2%']);
  await viewer.goto('/#/budget-simulator?revenue=9999&r_personalIncomeTax=21', { waitUntil: 'domcontentloaded' });
  await expect(modal.locator('h2')).toContainText('2023-2024');
  await expect(modal.locator('.metric-value')).toHaveText(['$59.0B', '$434.0B', '$492.9B', '49.3%']);
  await modal.getByRole('button', { name: /Apply This Budget/ }).click();
  await expect(modal).toBeHidden();
  await openPanel(viewer, 'Spending');
  await expect(viewer.locator('#spending-studentLoans')).toHaveValue('100');
  await expect(viewer.locator('.tax-expenditure-item .percentage-input').first()).toHaveValue('0');
});

test('Results: Auto-Balance closes the default deficit', async ({ simulator: page }) => {
  await openPanel(page, 'Results');
  const balance = page.locator('.result-item').filter({ hasText: 'Surplus/Deficit' });
  await expect(balance).toContainText(/Deficit:\s*\$[1-9]/);
  await page.getByRole('checkbox', { name: 'Auto-Balance Budget' }).check();
  await expect(balance).toContainText(/\$0\.0B$/, { timeout: 3000 });
});

test('Auto-Balance fills the remaining gap after hitting the personal tax cap', async ({ simulator: page }) => {
  await openPanel(page, 'Spending');
  const sliders = page.locator('.main-category-item input[type=range]');
  await expect(sliders).toHaveCount(7);
  for (const slider of await sliders.all()) {
    await slider.press('End');
    await expect(slider).toHaveValue('200');
  }
  const spending = page.locator('.budget-totals .spending');
  await expect(spending).toHaveText('$748.8B');
  await openPanel(page, 'Results');
  await page.getByRole('checkbox', { name: 'Auto-Balance Budget' }).check();
  await expect(page.locator('.budget-totals .revenue')).toHaveText('$748.8B', { timeout: 3000 });
  await expect(spending).toHaveText('$748.8B');
  await openPanel(page, 'Revenue');
  await expect(page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' })
    .locator('.percentage-input')).toHaveValue('50');
  const rates = await page.locator('.revenue-tile .percentage-input').evaluateAll(inputs =>
    inputs.map(input => ({ rate: input.valueAsNumber, min: Number(input.min), max: Number(input.max) })));
  expect(rates).toHaveLength(10);
  for (const { rate, min, max } of rates) {
    expect(rate).toBeGreaterThanOrEqual(min);
    expect(rate).toBeLessThanOrEqual(max);
  }
});

test('Auto-Balance follows new spending only while enabled', async ({ simulator: page }) => {
  await openPanel(page, 'Results');
  const auto = page.getByRole('checkbox', { name: 'Auto-Balance Budget' });
  await auto.check();
  const revenue = page.locator('.budget-totals .revenue');
  await expect(revenue).toHaveText('$492.9B');
  await openPanel(page, 'Spending');
  await page.locator('#spending-healthcare').press('End');
  await expect(page.locator('.budget-totals .spending')).toHaveText('$543.3B');
  await expect(revenue).toHaveText('$543.3B', { timeout: 3000 });
  await openPanel(page, 'Results');
  await expect(auto).toBeChecked();
  await auto.uncheck();
  await openPanel(page, 'Spending');
  await page.locator('#spending-education').press('End');
  await expect(page.locator('.budget-totals .spending')).toHaveText('$555.3B');
  await openPanel(page, 'Results');
  await expect(auto).not.toBeChecked();
  await expect(revenue).toHaveText('$543.3B');
});

test('Healthcare cut autosaves and survives switching panels', async ({ simulator: page }) => {
  const { spending, edited } = await cutHealthcare(page);
  await openPanel(page, 'Results');
  await waitForAutosave(page);
  await expect(spending).toHaveText(edited);
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-healthcare')).toHaveValue('80');
});

test('Reload restores autosaved spending without manual Save', async ({ simulator: page }) => {
  const { spending, edited } = await cutHealthcare(page);
  await waitForAutosave(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await openPanel(page, 'Spending');
  await expect(spending).toBeVisible();
  await expect(spending).toHaveText(edited, { timeout: 3000 });
  await expect(page.locator('#spending-healthcare')).toHaveValue('80');
  await waitForAutosave(page);
});

async function editBudget(page) {
  await openPanel(page, 'Revenue');
  const rate = page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' }).locator('.percentage-input');
  await rate.fill('23');
  await rate.blur();
  await openPanel(page, 'Spending');
  for (const id of ['healthcare', 'studentLoans']) {
    const slider = page.locator(`#spending-${id}`);
    await slider.press('Home');
    await expect(slider).toHaveValue('0');
  }
  const credit = page.locator('.tax-expenditure-item .percentage-input').first();
  await credit.fill('10');
  await credit.blur();
  await openPanel(page, 'Results');
  await expect(page.locator('.budget-totals .spending')).toHaveText('$418.5B');
  await expect(page.locator('.budget-totals .revenue')).toHaveText('$443.8B');
}

test('Save and reload retain zero main and grouped spending, tax rates and credits', async ({ simulator: page }) => {
  await editBudget(page);
  const totals = page.locator('.budget-totals .total-value');
  const before = await totals.allInnerTexts();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Save Budget' }).click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(totals).toHaveText(before);
  await openPanel(page, 'Revenue');
  await expect(page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' })
    .locator('.percentage-input')).toHaveValue('23');
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-healthcare')).toHaveValue('0');
  await expect(page.locator('#spending-studentLoans')).toHaveValue('0');
  await expect(page.locator('.tax-expenditure-item .percentage-input').first()).toHaveValue('10');
});
