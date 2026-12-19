const { test, expect, openPanel, knownIssue } = require('./simulator');

test('French edits, English switch-back and language preference on reload', async ({ simulator: page }) => {
  const language = page.locator('#simulator-language-switch');
  await language.selectOption('fr');
  await expect(page.locator('h1.main-title')).toContainText('Simulateur budgétaire');
  await expect(page.locator('.kpi-header')).toContainText('Revenus totaux');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(language).toHaveValue('fr');
  // Select by key here so the separate localization check can fail independently.
  await page.locator('[data-panel-key="revenue"]').click();
  const tax = page.locator('.revenue-tile').filter({ hasText: 'Impôt sur le revenu des particuliers' });
  await tax.locator('.percentage-input').fill('22');
  await tax.locator('.percentage-input').blur();
  await expect(tax.locator('.total-amount')).toContainText('$220.0B');
  await page.locator('[data-panel-key="spending"]').click();
  await expect(page.getByRole('heading', { name: 'Santé (TCS)' })).toBeVisible();
  await page.locator('#spending-healthcare').press('ArrowRight');
  await expect(page.locator('.main-category-item').filter({ hasText: 'Santé (TCS)' })
    .locator('.impact-value')).toContainText('$50.9B');
  await page.locator('[data-panel-key="results"]').click();
  await expect(page.locator('.results-card')).toContainText('Résultats budgétaires');
  await expect(page.locator('.results-card')).toContainText('Déficit:');
  await language.selectOption('en');
  await expect(page.locator('h1.main-title')).toContainText('Budget Simulator');
  await openPanel(page, 'Revenue');
  await expect(page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' })
    .getByRole('slider')).toHaveValue('22');
});

test('U1: French navigation and spending controls do not retain English labels', async ({ simulator: page }) => {
  await page.locator('#simulator-language-switch').selectOption('fr');
  await page.locator('[data-panel-key="spending"]').click();
  await expect(page.locator('.main-category-item').first()).toContainText('Santé (TCS)');
  const text = [
    await page.getByRole('tablist').ariaSnapshot(),
    await page.locator('.spending-card .toggle-button').first().innerText(),
    await page.locator('.spending-card .current-rate').first().innerText(),
  ];
  knownIssue('U1');
  expect(text.join(' ')).not.toMatch(/\b(Revenue|Spending|Goals|Results|Collapse|Current)\b/);
});

test('U2: desktop arrow navigation follows the displayed order of pinned tabs', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const tabs = page.getByRole('tab');
  await expect(tabs.nth(1)).toHaveAccessibleName('Spending');
  await tabs.first().press('ArrowRight');
  const selected = await page.getByRole('tab', { selected: true }).getAttribute('aria-label');
  knownIssue('U2');
  expect(selected).toBe('Spending');
});

test('U3: adjustment sliders have accessible names', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const revenue = await page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' })
    .getByRole('slider').ariaSnapshot();
  await openPanel(page, 'Spending');
  const spending = await page.locator('#spending-healthcare').ariaSnapshot();
  knownIssue('U3');
  expect([revenue, spending]).toEqual([
    expect.stringMatching(/slider ".*Personal Income Tax/i),
    expect.stringMatching(/slider ".*Healthcare/i),
  ]);
});

test.describe('Mobile Chromium', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('Tap through spending, expanded navigation and both Results views', async ({ simulator: page }) => {
    await page.getByRole('tab', { name: 'Spending' }).tap();
    const tile = page.locator('.main-category-item').filter({ has: page.locator('#spending-healthcare') });
    const pct = tile.locator('.percentage-input');
    await pct.tap();
    await pct.fill('125');
    await tile.getByRole('heading').tap();
    await expect(tile.locator('.impact-value')).toContainText('$63.0B');
    await expect(page.getByRole('tab', { name: 'Results' })).toHaveCount(0);
    await page.locator('.more-toggle').tap();
    await page.getByRole('tab', { name: 'Results' }).tap();
    const results = page.locator('.results-card');
    const amounts = results.locator('.budget-results');
    await expect(amounts.getByText('Total Revenue:')).toBeVisible();
    await results.getByRole('button', { name: 'Spending', exact: true }).tap();
    await expect(amounts.getByText('$505.5B')).toBeVisible();
    await results.getByRole('button', { name: 'Revenue', exact: true }).tap();
    await expect(amounts.getByText('$505.5B')).toBeHidden();
  });

  test('U4: the compact panel expander exposes its purpose to assistive technology', async ({ simulator: page }) => {
    const toggle = page.locator('.more-toggle');
    await expect(toggle).toBeVisible();
    const button = await toggle.ariaSnapshot();
    knownIssue('U4');
    expect(button).toMatch(/button ".*More/i);
  });
});
