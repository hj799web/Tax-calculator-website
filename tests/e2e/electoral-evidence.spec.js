const { test, expect } = require('@playwright/test');

const preview = '/#/electoral-evidence?preview=electoral';

async function openExplorer(page, path = preview) {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1, name: /Electoral Evidence Explorer|Explorateur de données électorales/ })).toBeVisible();
}

test('electoral explorer stays hidden when the feature flag is off', async ({ page }) => {
  await page.goto('/#/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('link', { name: 'Electoral Evidence' })).toHaveCount(0);
  await page.goto('/#/electoral-evidence', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(/#\/(?:\?|$)/);
  await expect(page.getByRole('heading', { name: 'Electoral Evidence Explorer' })).toHaveCount(0);
});

test('archive lists all 60 proposals and keeps missing estimates unavailable', async ({ page }) => {
  await openExplorer(page);
  await expect(page.getByText('60 indexed proposals')).toBeVisible();
  await expect(page.getByText('60 detailed financial costings')).toBeVisible();
  await expect(page.getByText('60 proposals shown')).toBeVisible();
  await expect(page.getByRole('table', { name: 'Indexed electoral proposals' }).locator('tbody tr')).toHaveCount(20);
  await expect(page.getByText('Page 1 of 3')).toBeVisible();
  await page.getByLabel('Keyword search').fill('EL-45-1048493-P');
  const pei = page.locator('.electoral-table tbody tr').filter({ hasText: 'PEI guaranteed income' }).first();
  await expect(pei).toContainText('+1,119');
  await expect(pei).not.toContainText('Financial estimate unavailable');
  await expect(pei).not.toContainText('+0');
  await expect(page.getByRole('link', { name: 'EL-45-1048493-P' })).toHaveAttribute('href', /pbo-dpb\.ca/);
});

test('party, topic, status, financial and keyword filters work', async ({ page }) => {
  await openExplorer(page);
  const archiveRows = page.getByRole('table', { name: 'Indexed electoral proposals' }).locator('tbody tr');
  await page.getByLabel('Political party').selectOption('Liberal');
  await expect(archiveRows).toHaveCount(13);
  await page.getByLabel('Political party').selectOption('');
  await page.getByLabel('Policy topic').selectOption('defence');
  await expect(archiveRows).toHaveCount(1);
  await page.getByLabel('Policy topic').selectOption('');
  await page.getByLabel('Implementation status').selectOption('legislativelyEnacted');
  await expect(archiveRows).toHaveCount(2);
  await page.getByLabel('Implementation status').selectOption('');
  await page.getByLabel('Financial data').selectOption('pending');
  await expect(archiveRows).toHaveCount(0);
  await page.getByLabel('Financial data').selectOption('available');
  await expect(page.getByText('60 proposals shown')).toBeVisible();
  await page.getByLabel('Financial data').selectOption('');
  await page.getByLabel('Keyword search').fill('defence');
  await expect(archiveRows).toHaveCount(1);
});

test('completed analysis preserves published totals, rounding, cash and accrual', async ({ page }) => {
  await openExplorer(page);
  await page.getByRole('tab', { name: 'Policy analysis' }).click();
  await page.getByLabel('Select a proposal').selectOption('EL-45-1078606-P');
  await expect(page.getByRole('heading', { name: 'Funding PEI guaranteed income' })).toBeVisible();
  await expect(page.locator('.electoral-analysis').getByRole('heading', { name: 'Published cumulative fiscal impact' })).toBeVisible();
  await expect(page.locator('.electoral-analysis')).toContainText('-208');
  await expect(page.locator('.electoral-analysis')).toContainText('Published rounding difference');
  await expect(page.getByRole('table', { name: 'Annual fiscal impact table' })).toBeVisible();
  await page.locator('.electoral-component summary').first().click();
  await expect(page.getByRole('table', { name: /Annual estimates for/ })).toBeVisible();

  await page.getByLabel('Select a proposal').selectOption('EL-45-1048889-P');
  await expect(page.locator('.electoral-analysis')).toContainText('Accrual');
  await expect(page.locator('.electoral-analysis')).toContainText('+24,900');
  await expect(page.getByRole('heading', { name: 'Cash accounting estimates' })).toBeVisible();
  await expect(page.locator('.electoral-cash')).toContainText('+46,400');

  await page.getByLabel('Budgetary impact').check();
  await expect(page.locator('.electoral-analysis')).toContainText('-24,900');
  await expect(page.locator('.electoral-cash')).toContainText('-46,400');
});

test('each of the 60 detailed costings opens with a published total', async ({ page }) => {
  const catalog = require('../../src/domains/electoral/data/pbo-2025-catalog-complete-research.json');
  const costed = catalog.records.filter((record) => record.costing);
  expect(costed).toHaveLength(60);
  await openExplorer(page);
  await page.getByRole('tab', { name: 'Policy analysis' }).click();
  for (const record of costed) {
    await page.getByLabel('Select a proposal').selectOption(record.sourceId);
    await expect(page.locator('.electoral-analysis')).toContainText(record.sourceId);
    await expect(page.locator('.electoral-analysis').getByRole('heading', { name: 'Published cumulative fiscal impact' })).toBeVisible();
    await expect(page.locator('.electoral-analysis')).not.toContainText('Published cumulative fiscal impact: unavailable');
  }
});

test('incomplete annual cells stay blank or dashed and are not shown as zero', async ({ page }) => {
  await openExplorer(page);
  await page.getByRole('tab', { name: 'Policy analysis' }).click();
  await page.getByLabel('Select a proposal').selectOption('EL-45-1027837-P');
  await expect(page.locator('.electoral-analysis')).toContainText('-8,696');
  await expect(page.getByRole('table', { name: 'Annual fiscal impact table' })).toContainText('Source blank');
  await expect(page.getByRole('table', { name: 'Annual fiscal impact table' })).not.toContainText('+0');
  await expect(page.locator('.electoral-analysis')).toContainText('The annual series is incomplete');

  await page.getByLabel('Select a proposal').selectOption('EL-45-1022744-P');
  await expect(page.getByRole('table', { name: 'Annual fiscal impact table' })).toContainText('Printed dash');
  await expect(page.locator('.electoral-analysis')).toContainText('-1,019');
});

test('documented outcomes keep source evidence and do not claim fiscal realization', async ({ page }) => {
  await openExplorer(page);
  await page.getByRole('tab', { name: 'Policy analysis' }).click();
  await page.getByLabel('Select a proposal').selectOption('EL-45-1024567-P');
  await expect(page.locator('.electoral-analysis')).toContainText('Legislatively enacted');
  await expect(page.locator('.electoral-analysis')).toContainText('Bill C-4');
  await expect(page.locator('.electoral-analysis')).toContainText('Legislative enactment is distinct from operational implementation');
  await page.getByLabel('Select a proposal').selectOption('EL-45-1034632-P');
  await expect(page.locator('.electoral-analysis')).toContainText('Matching policy outcome predating the election');
});

test('side-by-side comparison supports related proposals without implying equivalence', async ({ page }) => {
  await openExplorer(page);
  await page.getByRole('tab', { name: 'Side-by-side comparison' }).click();
  await expect(page.getByText('A shared topic does not mean the proposals are equivalent.')).toBeVisible();
  await page.getByRole('button', { name: 'Liberal and Conservative income tax reductions' }).click();
  await expect(page.locator('.electoral-compare-card')).toHaveCount(2);
  await expect(page.locator('.electoral-compare-card').nth(0)).toContainText('Lowest federal PIT bracket at 14%');
  await expect(page.locator('.electoral-compare-card').nth(1)).toContainText('Lowest federal PIT bracket at 12.75%');
  await page.getByRole('button', { name: 'Liberal and Conservative housing GST rebates' }).click();
  await expect(page.locator('.electoral-compare-card').nth(0)).toContainText('First-time buyer GST/HST new housing rebate');
  await page.getByRole('button', { name: 'Green and NDP disability benefit expansions' }).click();
  await expect(page.locator('.electoral-compare-card').nth(0)).toContainText('Canada Disability Benefit increase');
  await page.getByRole('button', { name: 'Bloc and Green oil and gas deduction reforms' }).click();
  await expect(page.locator('.electoral-compare-card').nth(0)).toContainText('Remove oil and gas resource deductions');
  await expect(page.getByRole('table', { name: 'Annual comparison table' })).toBeVisible();
});

test('CSV export includes filtered records, units and sign convention', async ({ page }) => {
  await openExplorer(page);
  await page.getByLabel('Political party').selectOption('Bloc');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export filtered CSV' }).click();
  const download = await downloadPromise;
  const path = await download.path();
  const text = require('node:fs').readFileSync(path, 'utf8');
  expect(text).toContain('signConvention');
  expect(text).toContain('nominal CAD millions');
  expect(text).toContain('year2026Status');
  expect(text).toContain('EL-45-1049828-P');
  expect(text.split('\n').filter(Boolean)).toHaveLength(4);
});

test('French interface and mobile layout remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openExplorer(page);
  await page.getByRole('button', { name: 'French' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Explorateur de données électorales' })).toBeVisible();
  await expect(page.getByText('60 propositions indexées')).toBeVisible();
  await expect(page.getByRole('table', { name: 'Propositions électorales indexées' }).locator('tbody tr')).toHaveCount(20);
  await expect(page.getByRole('button', { name: 'Page suivante' })).toBeVisible();
  await page.getByRole('tab', { name: 'Analyse de politique' }).click();
  await expect(page.getByLabel('Choisir une proposition')).toBeVisible();
});

test('French keyword search is accent-insensitive and keeps English and document-ID search', async ({ page }) => {
  await openExplorer(page);
  await page.getByRole('button', { name: 'French' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Explorateur de données électorales' })).toBeVisible();
  const archiveRows = page.getByRole('table', { name: 'Propositions électorales indexées' }).locator('tbody tr');
  await page.getByLabel('Recherche par mot-clé').fill('ile-du-prince-edouard');
  await expect(archiveRows).toHaveCount(2);
  await page.getByLabel('Recherche par mot-clé').fill('défense');
  await expect(archiveRows).toHaveCount(1);
  await page.getByLabel('Recherche par mot-clé').fill('defence');
  await expect(archiveRows).toHaveCount(1);
  await page.getByLabel('Recherche par mot-clé').fill('EL-45-1048889-P');
  await expect(archiveRows).toHaveCount(1);
});

test('analysis separates units, baseline, costing period and missing PDF links', async ({ page }) => {
  await openExplorer(page);
  await page.getByRole('tab', { name: 'Policy analysis' }).click();
  await page.getByLabel('Select a proposal').selectOption('EL-45-1049828-P');
  await expect(page.locator('.electoral-analysis')).toContainText('Monetary units');
  await expect(page.locator('.electoral-analysis')).toContainText('nominal CAD millions');
  await expect(page.locator('.electoral-analysis')).toContainText('Original costing baseline');
  await expect(page.locator('.electoral-analysis')).toContainText('Original 2025 EPC baseline for transcribed estimates');
  await expect(page.locator('.electoral-analysis')).toContainText('Costing period');
  await expect(page.locator('.electoral-analysis')).toContainText('Missing dates are not inferred');
  await expect(page.locator('.electoral-analysis')).toContainText('Accounting basis not recorded in the extracted record');
  await expect(page.getByRole('link', { name: 'Original costing PDF' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Original PBO document page' })).toHaveAttribute('href', /EL-45-1049828-P/);
  await expect(page.locator('.electoral-analysis')).toContainText('PDF text checked; screenshot unavailable');

  await page.getByRole('button', { name: 'French' }).click();
  await expect(page.locator('.electoral-analysis')).toContainText('Résumé de recherche traduit');
  await expect(page.locator('.electoral-analysis')).toContainText('Texte du PDF vérifié; capture d’écran non disponible');
  await expect(page.locator('.electoral-analysis')).toContainText('Scénario de référence original de la PCE 2025');
});

test('comparison handles self-selection, missing annual cells and accounting basis', async ({ page }) => {
  await openExplorer(page);
  await page.getByRole('tab', { name: 'Side-by-side comparison' }).click();
  await page.getByLabel('First proposal').selectOption('EL-45-1048493-P');
  await page.getByLabel('Second proposal').selectOption('EL-45-1048493-P');
  await expect(page.getByText('The same proposal is selected on both sides.')).toBeVisible();
  await expect(page.locator('.electoral-compare-card')).toHaveCount(2);
  await expect(page.getByRole('table', { name: 'Annual comparison table' })).toBeVisible();

  await page.getByLabel('First proposal').selectOption('EL-45-1027837-P');
  await page.getByLabel('Second proposal').selectOption('EL-45-1022744-P');
  await expect(page.getByRole('table', { name: 'Annual comparison table' })).toContainText('Source blank');
  await expect(page.getByRole('table', { name: 'Annual comparison table' })).toContainText('Printed dash');
  await expect(page.getByText('do not share a recorded estimation methodology')).toBeVisible();

  await page.getByRole('button', { name: 'Liberal and Conservative income tax reductions' }).click();
  await expect(page.locator('.electoral-compare-card').nth(0)).toContainText('Accounting basis');
  await expect(page.locator('.electoral-compare-card').nth(1)).toContainText('Accounting basis');
  await expect(page.getByText('Separately reported cash estimates are not mixed with accrual estimates.')).toHaveCount(0);

  await page.getByLabel('First proposal').selectOption('EL-45-1048889-P');
  await page.getByLabel('Second proposal').selectOption('EL-45-1024567-P');
  await expect(page.getByText('do not share a recorded accounting basis')).toBeVisible();
  await expect(page.getByText('Separately reported cash estimates are not mixed with accrual estimates.')).toBeVisible();

  await page.getByRole('button', { name: 'French' }).click();
  await expect(page.locator('.electoral-compare-card').first()).toContainText('Résumé de recherche traduit');
});

test('CSV budgetary-impact export keeps rounding identity', async ({ page }) => {
  await openExplorer(page);
  await page.getByLabel('Budgetary impact').check();
  await page.getByLabel('Keyword search').fill('EL-45-1078606-P');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export filtered CSV' }).click();
  const download = await downloadPromise;
  const text = require('node:fs').readFileSync(await download.path(), 'utf8');
  const row = text.split('\n').find((line) => line.includes('EL-45-1078606-P'));
  expect(row).toContain('budgetaryImpact');
  const cells = row.split(',');
  const yearStart = cells.indexOf('budgetaryImpact') + 2;
  const annual = cells.slice(yearStart, yearStart + 5).map(Number);
  const published = Number(cells[yearStart + 5]);
  const rounding = Number(cells[yearStart + 6]);
  expect(published - annual.reduce((total, value) => total + value, 0)).toBe(rounding);
  expect(rounding).toBe(-1);
});

test('keyboard navigation reaches archive controls and pagination', async ({ page }) => {
  await openExplorer(page);
  await page.getByLabel('Keyword search').focus();
  await expect(page.getByLabel('Keyword search')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.getByRole('button', { name: 'Next page' }).focus();
  await expect(page.getByRole('button', { name: 'Next page' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Page 2 of 3')).toBeVisible();
});

test('explorer does not change calculator or simulator storage', async ({ page }) => {
  await page.goto('/#/simulator', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1, name: /Budget Simulator/ })).toBeVisible();
  const tour = page.getByRole('dialog', { name: 'Pick a Tour' });
  await tour.waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
  if (await tour.isVisible().catch(() => false)) {
    await tour.getByRole('button', { name: 'Skip for now' }).click();
  }
  const before = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  await openExplorer(page);
  await page.getByLabel('Keyword search').fill('wealth');
  const after = await page.evaluate(() => {
    const copy = { ...localStorage };
    delete copy.locale;
    return copy;
  });
  const beforeParsed = JSON.parse(before);
  delete beforeParsed.locale;
  expect(after['budget-simulator-state'] || null).toBe(beforeParsed['budget-simulator-state'] || null);
});

test('evidence hub can open the electoral collection in research preview', async ({ page }) => {
  await page.goto('/#/evidence?preview=research', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1, name: 'Historical Evidence Explorer' })).toBeVisible();
  await page.getByRole('button', { name: 'Electoral commitments' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Electoral Evidence Explorer' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Public opinion research/ })).toBeDisabled();
});
