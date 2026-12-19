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

test('Copied link reproduces the edited Results totals in another browser context', async ({ simulator: page, browser }) => {
  await editBudget(page);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async url => { window.copiedBudget = url; };
  });
  await page.getByRole('button', { name: 'Share Budget' }).click();
  const [revenue, spending, surplus, debt] = await checkPreview(page, 'Surplus');
  await page.getByRole('button', { name: 'Copy link to share' }).click();
  const link = new URL(await page.evaluate(() => window.copiedBudget));
  expect(link.origin).toBe(new URL(page.url()).origin);
  expect(link.hash).toMatch(/^#\/budget-simulator\?/);
  const query = new URLSearchParams(link.hash.split('?')[1]);
  expect(query.get('s_healthcare')).toBe('0');
  expect(query.get('s_studentLoans')).toBe('0');
  expect(Number(query.get('surplus'))).toBeCloseTo(Number(query.get('revenue')) - Number(query.get('spending')), 8);
  const recipient = await browser.newPage();
  try {
    await recipient.goto(link.href, { waitUntil: 'domcontentloaded' });
    const modal = recipient.locator('.shared-budget-modal');
    await expect(modal.locator('.budget-summary .metric-value')).toHaveText([surplus, revenue, spending, debt]);
    await modal.getByRole('button', { name: /Apply This Budget/ }).click();
    await expect(modal).toBeHidden();
    await expect(recipient.locator('.budget-totals .total-value')).toHaveText([revenue, spending, surplus]);
  } finally {
    await recipient.close();
  }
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
