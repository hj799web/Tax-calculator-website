const { test, expect, openPanel, knownIssue } = require('./simulator');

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
  knownIssue('R1');
  await expect(spending).toHaveText(baseline, { timeout: 3000 });
});

test('Results: Save confirms the edited budget', async ({ simulator: page }) => {
  await cutHealthcare(page);
  await openPanel(page, 'Results');
  let confirmation;
  page.once('dialog', async dialog => {
    confirmation = dialog.message();
    await dialog.accept();
  });
  await page.getByRole('button', { name: 'Save Budget' }).click();
  knownIssue('R2');
  await expect.poll(() => confirmation, { timeout: 3000 }).toBe('Budget saved successfully!');
});

test('Results: Share opens the budget preview', async ({ simulator: page }) => {
  await openPanel(page, 'Results');
  await page.getByRole('button', { name: 'Share Budget' }).click();
  knownIssue('R3');
  await expect(page.getByRole('heading', { name: 'Share Your Budget', level: 2 })).toBeVisible({ timeout: 3000 });
});

test('Results: Auto-Balance closes the default deficit', async ({ simulator: page }) => {
  await openPanel(page, 'Results');
  const balance = page.locator('.result-item').filter({ hasText: 'Surplus/Deficit' });
  await expect(balance).toContainText(/Deficit:\s*\$[1-9]/);
  await page.getByRole('checkbox', { name: 'Auto-Balance Budget' }).check();
  knownIssue('R4');
  await expect(balance).toContainText(/\$0\.0B$/, { timeout: 3000 });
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
  knownIssue('R5');
  await expect(spending).toHaveText(edited, { timeout: 3000 });
});
