const { test, expect, openPanel } = require('./simulator');
const { snapshot } = require('./fiscal-fixtures');

const current = snapshot(2026);

async function skipTourIfPresent(page) {
  const skip = page.getByRole('button', { name: /Skip for now|Passer pour l’instant|Passer pour l'instant/i });
  await skip.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
  }
}

test.describe('D4 institutional budget simulator', () => {
  test('shows the official reference beside the simulated budget without changing neutral totals', async ({ page }) => {
    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    await skipTourIfPresent(page);
    await expect(page.locator('.simulator-header-bar')).toBeVisible();
    await expect(page.locator('nav.main-navigation')).toBeVisible();
    await expect(page.locator('.overview-balance')).toContainText('Simulated deficit');
    await expect(page.locator('.overview-balance strong')).toContainText('$39.3B');
    await expect(page.locator('.overview .kpi').filter({ hasText: 'Total Revenue' })).toContainText(current.revenue);
    await expect(page.locator('.overview .kpi').filter({ hasText: 'Total Spending' })).toContainText(current.spending);
    await expect(page.locator('.overview-compare')).toContainText('Official reference');
    await expect(page.locator('.overview-compare')).toContainText('$526.4B');
    const expenses = page.locator('.overview-compare tbody tr').filter({ hasText: 'Total Spending' });
    const charges = page.locator('.overview-compare tbody tr').filter({ hasText: 'Public debt charges' });
    await expect(expenses.locator('td')).toHaveText([current.spending, current.spending, '$0.0B']);
    await expect(charges.locator('td')).toHaveText([current.debtCharges, current.debtCharges, '$0.0B']);
    await expect(page.locator('.overview-compare')).toContainText('40.2%');
    await expect(page.locator('.overview-compare')).toContainText('Unavailable');
    await expect(page.locator('.overview-compare')).toContainText('$0.0B');
    await expect(page.locator('.overview-compare')).not.toContainText('+$0.0B');
    await expect(page.locator('.overview-compare')).not.toContainText('-$0.0B');
    await expect(page.locator('.budget-totals .revenue')).toHaveText(current.revenue);
    await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
  });

  test('keeps revenue, zero spending, reset consent, and panel deep links', async ({ page }) => {
    await page.goto('/#/simulator?skipOnboarding=1&panel=revenue', { waitUntil: 'domcontentloaded' });
    await skipTourIfPresent(page);
    await expect(page.getByRole('tab', { name: 'Revenue', exact: true })).toHaveAttribute('aria-selected', 'true');

    const pit = page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' });
    await expect(pit.getByRole('slider')).toBeVisible();
    await expect.poll(async () => pit.getByRole('slider').evaluate((el) => el.getBoundingClientRect().width >= 120)).toBeTruthy();
    await expect.poll(async () => pit.locator('.percentage-input').evaluate((el) => el.clientWidth >= el.scrollWidth)).toBeTruthy();
    await expect.poll(async () => pit.locator('.amount-input').evaluate((el) => {
      const tile = el.closest('.revenue-tile').getBoundingClientRect();
      return el.clientWidth >= el.scrollWidth && el.getBoundingClientRect().right <= tile.right + 1;
    })).toBeTruthy();
    await pit.locator('.percentage-input').fill('110');
    await pit.locator('.percentage-input').blur();
    await expect(pit.locator('.total-amount')).toContainText('$272.5B');

    await openPanel(page, 'Spending');
    const oasAmount = page.locator('.main-category-item').filter({ hasText: 'Old Age Security benefits' }).locator('.amount-input');
    await expect.poll(async () => oasAmount.evaluate((el) => el.clientWidth >= el.scrollWidth)).toBeTruthy();
    await page.locator('#spending-oldAgeSecurity').fill('0');
    await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('0');
    await expect(page.locator('.budget-totals .spending')).not.toHaveText(current.spending);

    await openPanel(page, 'Overview');
    const expenses = page.locator('.overview-compare tbody tr').filter({ hasText: 'Total Spending' });
    const charges = page.locator('.overview-compare tbody tr').filter({ hasText: 'Public debt charges' });
    await expect(expenses.locator('td')).toHaveText([current.spending, '$483.0B', '-$82.7B']);
    await expect(charges.locator('td')).toHaveText([current.debtCharges, current.debtCharges, '$0.0B']);
    await openPanel(page, 'Spending');
    await page.getByRole('button', { name: 'Reset scenario' }).click();
    await expect(page.locator('.reset-consent')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('0');

    await page.getByRole('button', { name: 'Open goals' }).click();
    await expect(page.getByRole('tab', { name: 'Goals', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/panel=goals/);
  });

  test('labels a balanced budget in the overview and mobile dock in both languages', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    await skipTourIfPresent(page);
    await page.getByRole('button', { name: 'Auto-balance scenario' }).click();
    await expect(page.locator('.overview-balance')).toContainText('Balanced');
    await expect(page.locator('.overview-balance strong')).toHaveText('$0.0B');
    await expect(page.locator('.dockbar .fiscal-balance')).toContainText('Balanced $0.0B');
    const balanceRow = page.locator('.overview-compare tbody tr').filter({ hasText: 'Budgetary balance' });
    await expect(balanceRow.locator('td').nth(1)).toHaveText('Balanced $0.0B');
    await page.locator('#simulator-language-switch').selectOption('fr');
    await expect(page.locator('.overview-balance')).toContainText('Équilibré');
    await expect(page.locator('.dockbar .fiscal-balance')).toContainText('Équilibré $0.0B');
  });

  test('keeps the fiscal balance visible on a 320px French mobile dock', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    await skipTourIfPresent(page);
    await page.locator('#simulator-language-switch').selectOption('fr');
    await expect(page.locator('.dockbar .fiscal-balance')).toContainText('Déficit');
    await expect(page.locator('.dockbar')).toContainText('Changements');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow).toBeFalsy();
    await page.locator('.dockbar .pill').click();
    await expect(page.getByRole('dialog', { name: /Changements budgétaires/i })).toBeVisible();
  });

  test('moves calculator skip-link focus to the workspace and shows disclosure state', async ({ page }) => {
    await page.goto('/#/calculator', { waitUntil: 'domcontentloaded' });
    await page.locator('.calculator-skip').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#calculator-workspace')).toBeFocused();
    const summary = page.locator('.calculator-disclosure > summary').first();
    await expect(summary.locator('.calculator-disclosure__state')).toHaveText('Show');
    await summary.click();
    await expect(summary.locator('.calculator-disclosure__state')).toHaveText('Hide');
  });
});
