const { test, expect, openPanel, knownIssue } = require('./simulator');
const { snapshot } = require('./fiscal-fixtures');

const current = snapshot(2026);
const incomeTax = page => page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' }).getByRole('slider');

async function expectDisabled(page, panel) {
  await openPanel(page, panel);
  await expect(page.locator('.feature-unavailable')).toContainText('temporarily disabled');
}

test('presets stay disabled and do not change official actuals', async ({ simulator: page }) => {
  await expectDisabled(page, 'Presets');
  await expect(page.getByRole('group', { name: 'Budget presets' })).toHaveCount(0);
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

test('S1: Balanced Budget balances revenue and spending', async ({ simulator: page }) => {
  knownIssue('S1');
  await openPanel(page, 'Presets');
  const button = page.getByRole('group', { name: 'Budget presets' }).getByRole('button', { name: /Balanced Budget/ });
  await expect(button).toBeVisible({ timeout: 2000 });
  await button.press('Enter');
  await openPanel(page, 'Revenue');
  await expect(incomeTax(page)).toHaveValue('21.5');
  const revenue = await page.locator('.budget-totals .revenue').innerText();
  await expect(page.locator('.budget-totals .spending')).toHaveText(revenue, { timeout: 2000 });
});

for (const [id, name] of [['S2', 'Green Growth Stimulus'], ['S3', 'Progressive Expansion']]) {
  test(`${id}: Sentiment shows the selected ${name} scenario`, async ({ simulator: page }) => {
    knownIssue(id);
    await openPanel(page, 'Presets');
    const button = page.getByRole('group', { name: 'Budget presets' }).getByRole('button', { name: new RegExp(name) });
    await expect(button).toBeVisible({ timeout: 2000 });
    await button.press('Enter');
    await openPanel(page, 'Sentiment');
    const scenario = page.locator('.scenario-label');
    await expect(scenario).toBeVisible();
    await expect(scenario).toContainText(name, { timeout: 2000 });
  });
}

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

test('S6: resetting a disabled preset panel leaves official actuals unchanged', async ({ simulator: page }) => {
  await expectDisabled(page, 'Presets');
  await expect(page.getByRole('button', { name: 'Reset active preset' })).toHaveCount(0);
  await openPanel(page, 'Revenue');
  await expect(incomeTax(page)).toHaveValue('100');
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('100');
  await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
});

test('S7: Green Growth Stimulus stays below its advertised $50B deficit cap', async ({ simulator: page }) => {
  knownIssue('S7');
  await openPanel(page, 'Presets');
  const button = page.getByRole('group', { name: 'Budget presets' }).getByRole('button', { name: /Green Growth Stimulus/ });
  await expect(button).toBeVisible({ timeout: 2000 });
  await button.press('Enter');
  const deficit = page.locator('.budget-totals .deficit');
  await expect(deficit).toHaveText(/\$\d+\.\dB/);
  await expect.poll(async () => Number((await deficit.innerText()).trim().slice(1, -1)), { timeout: 2000 }).toBeLessThan(50);
});
