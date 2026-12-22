const { test, expect, openPanel } = require('./simulator');

test('illustrative plan edits stay separate from the published forecast and persist', async ({ simulator: page }) => {
  await openPanel(page, 'Projections');
  await page.locator('.reference-projections select').nth(1).selectOption('annual');
  await page.locator('.reference-projections input[type="number"]').fill('10');
  await page.getByRole('button', { name: 'Apply change' }).click();
  await expect(page.locator('.reference-projections')).toContainText('Illustrative plan');
  await expect(page.locator('.reference-proj-table tbody tr').first()).toContainText('Deficit $52.3B');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await openPanel(page, 'Projections');
  await expect(page.locator('.reference-proj-table tbody tr').first()).toContainText('Illustrative plan');
  await page.getByRole('button', { name: 'Clear plan' }).click();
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
});
