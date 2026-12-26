const { test, expect, openPanel, knownIssue } = require('./simulator');
const { snapshot } = require('./fiscal-fixtures');

const current = snapshot(2026);
const incomeTax = page => page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' }).getByRole('slider');

async function expectDisabled(page, panel) {
  await openPanel(page, panel);
  await expect(page.locator('.feature-unavailable')).toContainText('temporarily disabled');
}

// S1, S2, S3 and S7 covered obsolete political presets and sentiment scenario
// labels. Equivalent educational-scenario coverage now lives in
// educational-presets.spec.js. Sentiment scoring remains disabled.

test('legacy political presets stay unavailable and educational scenarios do not change official actuals until confirmed', async ({ simulator: page }) => {
  await openPanel(page, 'Presets');
  await expect(page.locator('.educational-presets')).toContainText('Educational scenarios');
  await expect(page.getByRole('group', { name: 'Budget presets' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Balanced Budget|Green Growth Stimulus|Progressive Expansion/ })).toHaveCount(0);
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
  await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
});

test('sentiment stays disabled and does not change the budget', async ({ simulator: page }) => {
  await expectDisabled(page, 'Sentiment');
  await expect(page.locator('.overall-sentiment .score-value')).toHaveCount(0);
  await expect(page.locator('.sentiment-banner')).toHaveCount(0);
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
});

test('manual tax edits remain available while sentiment is disabled', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  await incomeTax(page).press('Home');
  await expect(incomeTax(page)).toHaveValue('0');
  await expectDisabled(page, 'Sentiment');
  await expect(page.locator('.budget-totals .revenue')).not.toHaveText(current.revenue);
});

test('S4: reducing regional sensitivity moves Ontario closer to neutral', async ({ simulator: page }) => {
  knownIssue('S4');
  await openPanel(page, 'Sentiment');
  const ontario = page.locator('.full-list li').filter({ hasText: 'Ontario' }).locator('.chip');
  await expect(ontario).toHaveText('4.4');
  const slider = page.getByRole('slider', { name: 'Provinces and Territories Multiplier' });
  await expect(slider).toHaveValue('1');
  await slider.press('Home');
  await expect.poll(async () => Math.abs(Number(await ontario.innerText()) - 3), { timeout: 2000 }).toBeLessThan(1.4);
});

test('S5: selecting Demographics below the chart also updates radar entities', async ({ simulator: page }) => {
  knownIssue('S5');
  await openPanel(page, 'Sentiment');
  const demographics = page.locator('.group-tabs').getByRole('button', { name: 'Demographics' });
  await expect(demographics).toBeVisible({ timeout: 2000 });
  await demographics.press('Enter');
  await expect(page.locator('.full-list:visible')).toContainText('Youth');
  await expect(page.locator('.sentiment-details')).toContainText('Youth', { timeout: 2000 });
});

test('resetting an educational scenario restores official actuals', async ({ simulator: page }) => {
  await openPanel(page, 'Presets');
  await page.getByRole('button', { name: 'Balance with revenue only', exact: true }).click();
  await page.getByRole('button', { name: 'Preview scenario' }).click();
  await page.getByRole('button', { name: 'Confirm scenario' }).click();
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.spending);
  await page.getByRole('button', { name: 'Reset to official actuals' }).click();
  await page.getByRole('checkbox', { name: 'Replace the current historical adjustments with this scenario' }).check();
  await page.getByRole('button', { name: 'Confirm scenario' }).click();
  await openPanel(page, 'Revenue');
  await expect(incomeTax(page)).toHaveValue('100');
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('100');
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
});
