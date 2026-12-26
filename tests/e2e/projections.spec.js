const { test, expect, openPanel } = require('./simulator');
const { shareQuery } = require('./fiscal-fixtures');

test('illustrative plan edits stay separate from the published forecast and persist', async ({ simulator: page }) => {
  await openPanel(page, 'Projections');
  await page.locator('.reference-projections select').nth(1).selectOption('annual');
  await page.locator('.reference-projections input[type="number"]').fill('10');
  await page.getByRole('button', { name: 'Apply change' }).click();
  await expect(page.locator('.reference-proj-table tbody tr').first()).toContainText('Published forecast');
  await expect(page.locator('.reference-proj-table tbody tr').first()).toContainText('Deficit $62.3B');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Illustrative plan');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');
  await expect(page.locator('.plan-proj-table tbody tr').nth(1)).toContainText('Illustrative plan');
  await expect(page.locator('.plan-proj-table tbody tr').nth(1)).toContainText('$1419.0B');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await openPanel(page, 'Projections');
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Illustrative plan');
  await page.getByRole('button', { name: 'Clear plan' }).click();
  await expect(page.locator('.plan-proj-table')).toHaveCount(0);
  await expect(page.locator('.reference-proj-table tbody tr').first()).toContainText('Published forecast');
  await expect(page.locator('.reference-proj-table tbody tr').first()).toContainText('Deficit $62.3B');
});

test('overview distinguishes historical actuals from the published forecast', async ({ simulator: page }) => {
  await openPanel(page, 'Overview');
  await expect(page.locator('.mini-projections')).toContainText('Historical actual');
  await expect(page.locator('.mini-projections')).toContainText('Published forecast');
  await expect(page.locator('.mini-projections')).toContainText('Deficit $62.3B');
  await expect(page.locator('.mini-projections')).toContainText('40.1%');
});

test('French projections keep published and historical labels distinct', async ({ simulator: page }) => {
  await page.locator('#simulator-language-switch').selectOption('fr');
  await page.locator('[data-panel-key="projections"]').click();
  await expect(page.locator('.reference-projections')).toContainText('Prévision publiée');
  await expect(page.locator('.reference-projections')).toContainText('Montant réel historique');
  await expect(page.locator('.statcan-gdp-table')).toContainText('PIB révisé');
});

test('carry-forward shows mapped dollar changes before confirmation', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const pit = page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' });
  await pit.locator('.percentage-input').fill('110');
  await pit.locator('.percentage-input').blur();
  await openPanel(page, 'Projections');
  await page.getByRole('button', { name: 'Preview and carry 2025-26 edits' }).click();
  await expect(page.locator('.carry-preview')).toContainText('Carry-forward preview');
  await expect(page.locator('.carry-preview')).toContainText('Personal income tax');
  await expect(page.locator('.carry-preview')).toContainText('Official opening debt stays');
  await expect(page.locator('.plan-proj-table')).toHaveCount(0);
  await page.getByRole('button', { name: 'Confirm carry-forward' }).click();
  await expect(page.locator('.plan-proj-table')).toBeVisible();
  await expect(page.locator('.reference-proj-table tbody tr').first()).toContainText('Published forecast');
});

test('shared projection outcomes are visible before apply', async ({ page, baseURL }) => {
  if (new URL(baseURL).hostname !== '127.0.0.1') {
    throw new Error('Simulator regression tests require the local Vue server');
  }
  const query = `${shareQuery({ year: '2026' })}&pv=1&fv=2026-11-05&mr=2026-12-22&pi=referenceOnly&pa_2027_r_personalIncomeTax=10`;
  await page.goto(`/#/budget-simulator?${query}`, { waitUntil: 'domcontentloaded' });
  const modal = page.locator('.shared-budget-modal');
  await expect(modal).toBeVisible();
  await expect(modal.locator('.shared-projection-table')).toContainText('Illustrative plan');
  await expect(modal.locator('.shared-projection-table tbody tr').first()).toContainText('Deficit $52.3B');
  await expect(modal.locator('.shared-projection-table tbody tr').nth(1)).toContainText('$1419.0B');
  await modal.getByRole('button', { name: 'Create My Own Budget' }).click();
});

test('optional incremental interest proxy stays off until selected', async ({ simulator: page }) => {
  await openPanel(page, 'Projections');
  const proxy = page.getByRole('checkbox', { name: 'Include the optional incremental interest proxy' });
  await expect(proxy).not.toBeChecked();
  await expect(page.locator('.reference-projections')).toContainText('maturity structure is omitted');
  await page.locator('.reference-projections select').first().selectOption('program:otherDirectProgramExpenses');
  await page.locator('.reference-projections select').nth(1).selectOption('annual');
  await page.locator('.reference-projections input[type="number"]').fill('10');
  await page.getByRole('button', { name: 'Apply change' }).click();
  await proxy.check();
  await expect(page.locator('.plan-proj-table')).toContainText('Incremental interest');
  await expect(page.locator('.plan-proj-table tbody tr').nth(1)).toContainText('$0.4B');
});

test('stale carry-forward previews are invalidated before confirmation', async ({ simulator: page }) => {
  await openPanel(page, 'Revenue');
  const pit = page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' });
  await pit.locator('.percentage-input').fill('110');
  await pit.locator('.percentage-input').blur();
  await openPanel(page, 'Projections');
  await page.getByRole('button', { name: 'Preview and carry 2025-26 edits' }).click();
  await expect(page.locator('.carry-preview')).toContainText('+$24.774B');
  await openPanel(page, 'Revenue');
  await pit.locator('.percentage-input').fill('120');
  await pit.locator('.percentage-input').blur();
  await openPanel(page, 'Projections');
  await expect(page.locator('.carry-preview')).toHaveCount(0);
  await expect(page.locator('.reference-projections')).toContainText('Historical edits changed after the preview');
  await expect(page.locator('.plan-proj-table')).toHaveCount(0);
  await page.getByRole('button', { name: 'Preview and carry 2025-26 edits' }).click();
  await expect(page.locator('.carry-preview')).toContainText('+$49.547B');
});

test('carry-forward warns before replacing an existing plan', async ({ simulator: page }) => {
  await openPanel(page, 'Projections');
  await page.locator('.reference-projections input[type="number"]').fill('5');
  await page.getByRole('button', { name: 'Apply change' }).click();
  await expect(page.locator('.plan-proj-table')).toBeVisible();
  await openPanel(page, 'Revenue');
  const pit = page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' });
  await pit.locator('.percentage-input').fill('110');
  await pit.locator('.percentage-input').blur();
  await openPanel(page, 'Projections');
  await page.getByRole('button', { name: 'Preview and carry 2025-26 edits' }).click();
  await expect(page.locator('.carry-preview')).toContainText('replace the current illustrative plan');
  await expect(page.getByRole('button', { name: 'Confirm carry-forward' })).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Replace the current illustrative plan with this carry-forward' }).check();
  await page.getByRole('button', { name: 'Confirm carry-forward' }).click();
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $37.5B');
});

test('revised StatCan GDP stays separate from official FRT ratios', async ({ simulator: page }) => {
  await openPanel(page, 'Projections');
  await expect(page.locator('.statcan-gdp-table')).toContainText('41.7%');
  await expect(page.locator('.statcan-gdp-table')).toContainText('41.7538% (41.8%)');
  await expect(page.locator('.reference-projections')).toContainText('Published debt-to-GDP');
  await expect(page.locator('.reference-projections')).toContainText('40.2%');
});
