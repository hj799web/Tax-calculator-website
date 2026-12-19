const { test, expect, openPanel, knownIssue } = require('./simulator');

const incomeTax = page => page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' }).getByRole('slider');
const overall = page => page.locator('.overall-sentiment .score-value');
const totals = page => page.locator('.budget-totals .total-value');

async function applyPreset(page, name) {
  await openPanel(page, 'Presets');
  const button = page.getByRole('group', { name: 'Budget presets' }).getByRole('button', { name: new RegExp(name) });
  await button.press('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.active-preset-label')).toContainText(name);
}

test('switching political presets replaces tax rates, healthcare and fiscal balance', async ({ simulator: page }) => {
  await applyPreset(page, 'Austerity Plan');
  await expect(page.locator('.budget-totals .surplus')).toBeVisible();
  await openPanel(page, 'Revenue');
  await expect(incomeTax(page)).toHaveValue('20.5');
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-healthcare')).toHaveValue('91');

  await applyPreset(page, 'Progressive Expansion');
  await expect(page.getByRole('button', { name: /Austerity Plan/ })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.budget-totals .deficit')).toBeVisible();
  await openPanel(page, 'Revenue');
  await expect(incomeTax(page)).toHaveValue('24.5');
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-healthcare')).toHaveValue('125');
});

test('Austerity changes sentiment; base reactions toggle reversibly without changing the budget', async ({ simulator: page }) => {
  await openPanel(page, 'Sentiment');
  await expect(overall(page)).toHaveText('2.9');
  await applyPreset(page, 'Austerity Plan');
  await openPanel(page, 'Sentiment');
  await expect(overall(page)).toHaveText('2.8');
  await expect(page.locator('.sentiment-banner .score')).toHaveText('2.8');
  const budget = await totals(page).allInnerTexts();
  const toggle = page.locator('.view-toggle').getByRole('checkbox');
  await toggle.press('Space');
  await expect(overall(page)).toHaveText('2.9');
  await toggle.press('Space');
  await expect(overall(page)).toHaveText('2.8');
  await expect(totals(page)).toHaveText(budget);
});

test('manual tax cut updates public sentiment, regional scores and banner', async ({ simulator: page }) => {
  await openPanel(page, 'Sentiment');
  const ontario = page.locator('.full-list li').filter({ hasText: 'Ontario' }).locator('.chip');
  await expect(ontario).toHaveText('4.4');
  await openPanel(page, 'Revenue');
  await incomeTax(page).press('Home');
  await expect(incomeTax(page)).toHaveValue('0');
  await openPanel(page, 'Sentiment');
  await expect(overall(page)).toHaveText('1.5');
  await expect(ontario).toHaveText('1.5');
  await expect(page.locator('.sentiment-banner .score')).toHaveText('1.5');
});

test('S1: Balanced Budget balances revenue and spending', async ({ simulator: page }) => {
  await applyPreset(page, 'Balanced Budget');
  await openPanel(page, 'Revenue');
  await expect(incomeTax(page)).toHaveValue('21.5');
  const revenue = await page.locator('.budget-totals .revenue').innerText();
  knownIssue('S1');
  await expect(page.locator('.budget-totals .spending')).toHaveText(revenue, { timeout: 2000 });
});

for (const [id, name] of [['S2', 'Green Growth Stimulus'], ['S3', 'Progressive Expansion']]) {
  test(`${id}: Sentiment shows the selected ${name} scenario`, async ({ simulator: page }) => {
    await applyPreset(page, name);
    await openPanel(page, 'Sentiment');
    const scenario = page.locator('.scenario-label');
    await expect(scenario).toBeVisible();
    knownIssue(id);
    await expect(scenario).toContainText(name, { timeout: 2000 });
  });
}

test('S4: reducing regional sensitivity moves Ontario closer to neutral', async ({ simulator: page }) => {
  await openPanel(page, 'Sentiment');
  const ontario = page.locator('.full-list li').filter({ hasText: 'Ontario' }).locator('.chip');
  await expect(ontario).toHaveText('4.4');
  const slider = page.getByRole('slider', { name: 'Provinces and Territories Multiplier' });
  await expect(slider).toHaveValue('1');
  await slider.press('Home');
  knownIssue('S4');
  await expect.poll(async () => Math.abs(Number(await ontario.innerText()) - 3), { timeout: 2000 }).toBeLessThan(1.4);
});

test('S5: selecting Demographics below the chart also updates radar entities', async ({ simulator: page }) => {
  await openPanel(page, 'Sentiment');
  await page.locator('.group-tabs').getByRole('button', { name: 'Demographics' }).press('Enter');
  await expect(page.locator('.full-list:visible')).toContainText('Youth');
  knownIssue('S5');
  await expect(page.locator('.sentiment-details')).toContainText('Youth', { timeout: 2000 });
});

test('S6: resetting Austerity restores controls and initial revenue', async ({ simulator: page }) => {
  await openPanel(page, 'Presets');
  const revenue = page.locator('.budget-totals .revenue');
  const initial = await revenue.innerText();
  await applyPreset(page, 'Austerity Plan');
  await expect(revenue).not.toHaveText(initial);
  await page.getByRole('button', { name: 'Reset active preset' }).press('Enter');
  await expect(page.locator('.active-preset-label')).toBeHidden();
  await openPanel(page, 'Revenue');
  await expect(incomeTax(page)).toHaveValue('21');
  await openPanel(page, 'Spending');
  await expect(page.locator('#spending-healthcare')).toHaveValue('100');
  knownIssue('S6');
  await expect(revenue).toHaveText(initial, { timeout: 2000 });
});

test('S7: Green Growth Stimulus stays below its advertised $50B deficit cap', async ({ simulator: page }) => {
  await applyPreset(page, 'Green Growth Stimulus');
  const deficit = page.locator('.budget-totals .deficit');
  await expect(deficit).toHaveText(/\$\d+\.\dB/);
  knownIssue('S7');
  await expect.poll(async () => Number((await deficit.innerText()).trim().slice(1, -1)), { timeout: 2000 }).toBeLessThan(50);
});
