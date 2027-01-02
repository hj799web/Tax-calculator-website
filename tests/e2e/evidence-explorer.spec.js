const { test, expect } = require('@playwright/test');

async function openExplorer(page) {
  await page.goto('/#/evidence?preview=research', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1, name: 'Historical Evidence Explorer' })).toBeVisible();
}

test('public explorer stays behind the disabled release flag', async ({ page }) => {
  await page.goto('/#/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Evidence Explorer' })).toHaveCount(0);
  await page.goto('/#/evidence', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1, name: 'Historical explorer not released' })).toBeVisible();
  await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
  const tourSkip = page.getByRole('dialog', { name: 'Pick a Tour' }).getByRole('button', { name: 'Skip for now' });
  if (await tourSkip.isVisible().catch(() => false)) await tourSkip.click();
  await expect(page.getByRole('link', { name: 'View historical federal finances' })).toHaveCount(0);
});

test('research preview covers years, measures, breaks, comparison, export, and independence', async ({ page }) => {
  await page.goto('/#/', { waitUntil: 'domcontentloaded' });
  const taxBefore = await page.evaluate(() => localStorage.getItem('fiscalInsights.incomeYear'));
  await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
  const tourSkip = page.getByRole('dialog', { name: 'Pick a Tour' }).getByRole('button', { name: 'Skip for now' });
  if (await tourSkip.isVisible().catch(() => false)) await tourSkip.click();
  const budgetBefore = await page.evaluate(() => localStorage.getItem('budget-simulator-state'));
  const projectionBefore = await page.evaluate(() => localStorage.getItem('budget-projection-plan'));

  await openExplorer(page);
  await expect(page.getByRole('link', { name: 'View historical federal finances' })).toHaveCount(0);
  await expect(page.locator('[data-testid="start-year"]')).toHaveValue('1984');
  await expect(page.locator('[data-testid="end-year"]')).toHaveValue('2026');
  await expect(page.locator('[data-testid="series-table"] tbody tr')).toHaveCount(43);
  await expect(page.getByText('Stock at March 31')).toBeVisible();
  await expect(page.getByText('Annual flow').first()).toBeVisible();

  await page.locator('[data-testid="inspect-year"]').selectOption('1984');
  await expect(page.locator('.inspect-readout')).toContainText('1983–84');
  await page.locator('[data-testid="inspect-year"]').selectOption('2026');
  await expect(page.locator('.inspect-readout')).toContainText('2025–26');

  await page.locator('[data-testid="series-select"]').selectOption('revenue.gst');
  await expect(page.locator('[data-testid="series-table"]')).toContainText('Not reported');
  await expect(page.getByText('The GST and the former federal sales tax are distinct series.')).toBeVisible();
  await expect(page.getByText('They are not historically equivalent')).toBeVisible();

  await page.locator('[data-testid="series-select"]').selectOption('expense.netActuarialLosses');
  await expect(page.getByText('Net actuarial losses are reported separately from 2008–09.')).toBeVisible();
  await expect(page.locator('.break-list')).toContainText('not a continuation of a previously published actuarial series');

  await page.locator('[data-testid="series-select"]').selectOption('transfer.governments.quebecAbatement');
  await expect(page.locator('[data-testid="series-table"]')).toContainText('-$0.417B');

  await page.locator('[data-testid="measure-select"]').selectOption('pctGdp');
  await page.locator('[data-testid="series-select"]').selectOption('headline.revenue');
  await expect(page.getByRole('heading', { name: 'Percentage-point change' })).toBeVisible();

  await page.locator('[data-testid="measure-select"]').selectOption('shareOfTotal');
  await page.locator('[data-testid="series-select"]').selectOption('headline.signedBalance');
  await expect(page.locator('.mode-notice')).toContainText('This series is not a share of a revenue or expenditure total.');
  await expect(page.locator('[data-testid="series-source"]')).toContainText('Unavailable observation');
  await expect(page.locator('.headline-card').filter({ hasText: 'Budgetary balance' })).toContainText('Not reported');
  await expect(page.locator('.headline-card').filter({ hasText: 'Closing accumulated deficit' })).toContainText('Not reported');
  await expect(page.locator('[data-testid="series-table"] tbody tr').first()).toContainText('Not reported');
  await expect(page.locator('[data-testid="series-table"] tbody tr').first().locator('td').nth(1)).toHaveText('Not reported');

  await page.locator('[data-testid="measure-select"]').selectOption('pctGdp');
  await page.locator('[data-testid="series-select"]').selectOption('revenue.gst');
  await expect(page.locator('.mode-notice')).toContainText('No published GDP ratio is available for this series.');
  await expect(page.locator('[data-testid="series-table"]')).toContainText('Not reported');
  await expect(page.locator('[data-testid="series-source"]')).toContainText('6');
  await expect(page.locator('[data-testid="series-source"]')).toContainText('Unavailable observation');
  await expect(page.locator('[data-testid="series-methodology"]')).toContainText('No published GDP ratio is available for this series');
  await expect(page.locator('[data-testid="series-source"] a[href*="part-2.html#tbl6"]')).toBeVisible();

  await page.locator('[data-testid="series-select"]').selectOption('headline.signedBalance');
  await page.locator('[data-testid="measure-select"]').selectOption('nominal');
  await page.locator('[data-testid="start-year"]').selectOption('1997');
  await page.locator('[data-testid="end-year"]').selectOption('1998');
  await expect(page.locator('[data-testid="signed-change-note"]')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Absolute change' })).toBeVisible();

  await page.locator('[data-testid="series-select"]').selectOption('headline.closingAccumulatedDeficit');
  await expect(page.getByText('This comparison is for a March 31 stock.')).toBeVisible();

  await page.locator('[data-testid="measure-select"]').selectOption('constant2025');
  await expect(page.locator('[data-testid="proxy-notice"]')).toContainText('research approximation');

  await page.locator('[data-testid="measure-select"]').selectOption('nominalPerResident');
  await expect(page.locator('[data-testid="proxy-notice"]')).toBeVisible();
  await page.locator('[data-testid="measure-select"]').selectOption('constant2025PerResident');
  await expect(page.locator('[data-testid="proxy-notice"]')).toBeVisible();

  await page.locator('[data-testid="measure-select"]').selectOption('nominal');
  await page.locator('[data-testid="series-select"]').selectOption('headline.revenue');
  await page.locator('[data-testid="start-year"]').selectOption('2026');
  await page.locator('[data-testid="end-year"]').selectOption('1984');
  await expect(page.getByRole('alert')).toContainText('comparison period is not valid');

  await page.locator('[data-testid="reset-filters"]').click();
  await expect(page.locator('[data-testid="start-year"]')).toHaveValue('1984');
  await expect(page.locator('[data-testid="end-year"]')).toHaveValue('2026');

  const downloadPromise = page.waitForEvent('download');
  await page.locator('[data-testid="csv-export"]').click();
  const download = await downloadPromise;
  const csvPath = await download.path();
  const fs = require('node:fs');
  const csv = fs.readFileSync(csvPath, 'utf8');
  expect(csv).toContain('source_vintage: 2026-11-06');
  expect(csv).toContain('units: CAD millions, nominal');
  expect(csv).toContain('Blank cells are unavailable observations');
  expect(csv).toContain('source_institution: Finance Canada');
  expect(csv).toContain('source_publication: Finance Canada Fiscal Reference Tables');
  expect(csv).toContain('source_tables: 1');
  expect(csv).toContain('source_url: https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-1.html#tbl1');
  expect(csv).toContain('verification_status: arithmetic-reconciliation-passed; independent-source-review-pending');
  expect(csv).toContain('series_kind: flow');

  await page.locator('[data-testid="measure-select"]').selectOption('constant2025');
  const proxyDownloadPromise = page.waitForEvent('download');
  await page.locator('[data-testid="csv-export"]').click();
  const proxyDownload = await proxyDownloadPromise;
  const proxyCsv = fs.readFileSync(await proxyDownload.path(), 'utf8');
  expect(proxyCsv).toContain('statcan_urls: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000501');
  expect(proxyCsv).toContain('18-10-0005-01');
  await page.locator('[data-testid="measure-select"]').selectOption('nominal');

  await expect(page.getByRole('heading', { name: 'Revenue composition' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Spending composition' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Historical category breakdown' })).toBeVisible();
  await page.getByRole('button', { name: '+' }).first().click();
  await expect(page.locator('.breakdown-tree').getByText('Personal income tax')).toBeVisible();

  await expect(page.getByRole('heading', { name: 'Sources and methodology' })).toBeVisible();
  await expect(page.locator('[data-testid="series-source"]')).toContainText('Finance Canada');
  await expect(page.locator('[data-testid="series-source"]')).toContainText('Finance Canada Fiscal Reference Tables');
  await expect(page.locator('[data-testid="series-source"]')).toContainText('2026-11-06');
  await expect(page.locator('[data-testid="series-source"]')).toContainText('Published official figure');
  await expect(page.locator('[data-testid="series-source"]')).toContainText('1');
  await expect(page.locator('[data-testid="series-source"] a[href*="part-1.html#tbl1"]')).toBeVisible();
  await expect(page.locator('[data-testid="series-methodology"]')).toContainText('Published federal budgetary revenue');
  await expect(page.getByText('July 1 population remains the calendar-year measure')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Fiscal Reference Tables November 2026, table of contents' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Fiscal Reference Tables 2026, part 1' })).toBeVisible();

  await page.getByRole('button', { name: 'French' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Explorateur de données historiques' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sources et méthodologie' })).toBeVisible();
  await expect(page.locator('[data-testid="series-source"]')).toContainText('Chiffre officiel publié');
  await expect(page.locator('[data-testid="series-source"]')).toContainText('Publication de Finances Canada');
  await expect(page.locator('[data-testid="series-source"] a[href*="part-1.html#tbl1"]')).toBeVisible();
  await expect(page.locator('[data-testid="series-methodology"]')).toContainText('Revenus budgétaires fédéraux publiés');
  await expect(page.getByText('La population au 1er juillet demeure la mesure civile')).toBeVisible();
  await page.locator('[data-testid="series-select"]').selectOption('revenue.gst');
  await page.locator('[data-testid="measure-select"]').selectOption('pctGdp');
  await expect(page.locator('[data-testid="series-source"]')).toContainText('Observation non disponible');
  await expect(page.locator('[data-testid="series-methodology"]')).toContainText('Aucun ratio du PIB publié');

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('[data-testid="series-select"]')).toBeVisible();
  await expect(page.locator('[data-testid="measure-select"]')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tendance historique' })).toBeVisible();
  await page.locator('[data-testid="series-select"]').focus();
  await expect(page.locator('[data-testid="series-select"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-testid="measure-select"]')).toBeFocused();
  await expect(page.locator('[data-testid="series-table"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exporter le CSV' })).toBeVisible();

  const taxAfter = await page.evaluate(() => localStorage.getItem('fiscalInsights.incomeYear'));
  const budgetAfter = await page.evaluate(() => localStorage.getItem('budget-simulator-state'));
  const projectionAfter = await page.evaluate(() => localStorage.getItem('budget-projection-plan'));
  expect(taxAfter).toBe(taxBefore);
  expect(budgetAfter).toBe(budgetBefore);
  expect(projectionAfter).toBe(projectionBefore);
});

test('research preview cannot modify edited simulator inputs or projection plans', async ({ page }) => {
  await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
  const tourSkip = page.getByRole('dialog', { name: 'Pick a Tour' }).getByRole('button', { name: 'Skip for now' });
  if (await tourSkip.isVisible().catch(() => false)) await tourSkip.click();

  await page.getByRole('tab', { name: 'Spending', exact: true }).click();
  const slider = page.locator('#spending-oldAgeSecurity');
  await expect(slider).toHaveValue('100');
  await slider.press('PageDown');
  await expect(slider).toHaveValue('80');
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem('budget-simulator-state'))
      ?.data.spendingCategories.majorTransfersToPersons.children.oldAgeSecurity.adjustmentFactor
  )).toBe(0.8);

  await page.getByRole('tab', { name: 'Projections', exact: true }).click();
  await page.locator('.reference-projections select').nth(1).selectOption('annual');
  await page.locator('.reference-projections input[type="number"]').fill('10');
  await page.getByRole('button', { name: 'Apply change' }).click();
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');

  const budgetBefore = await page.evaluate(() => localStorage.getItem('budget-simulator-state'));
  const projectionBefore = await page.evaluate(() => localStorage.getItem('budget-projection-plan'));

  await openExplorer(page);
  await page.locator('[data-testid="series-select"]').selectOption('headline.signedBalance');
  await page.locator('[data-testid="measure-select"]').selectOption('pctGdp');
  await page.locator('[data-testid="start-year"]').selectOption('1997');
  await page.locator('[data-testid="end-year"]').selectOption('1998');
  await page.locator('[data-testid="csv-export"]').click();

  expect(await page.evaluate(() => localStorage.getItem('budget-simulator-state'))).toBe(budgetBefore);
  expect(await page.evaluate(() => localStorage.getItem('budget-projection-plan'))).toBe(projectionBefore);

  await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
  const tourSkipAgain = page.getByRole('dialog', { name: 'Pick a Tour' }).getByRole('button', { name: 'Skip for now' });
  if (await tourSkipAgain.isVisible().catch(() => false)) await tourSkipAgain.click();
  await page.getByRole('tab', { name: 'Spending', exact: true }).click();
  await expect(page.locator('#spending-oldAgeSecurity')).toHaveValue('80');
  await page.getByRole('tab', { name: 'Projections', exact: true }).click();
  await expect(page.locator('.plan-proj-table tbody tr').first()).toContainText('Deficit $52.3B');
  expect(await page.evaluate(() => localStorage.getItem('budget-simulator-state'))).toBe(budgetBefore);
  expect(await page.evaluate(() => localStorage.getItem('budget-projection-plan'))).toBe(projectionBefore);
});
