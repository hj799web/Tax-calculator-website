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
  await expect(page.getByText('25 detailed financial costings')).toBeVisible();
  await expect(page.locator('.electoral-table tbody tr')).toHaveCount(60);
  const pending = page.locator('.electoral-table tbody tr').filter({ hasText: 'PEI guaranteed income' }).first();
  await expect(pending).toContainText('Financial estimate unavailable');
  await expect(pending).toContainText('Unavailable');
  await expect(pending).not.toContainText('+0');
  await expect(page.getByRole('link', { name: 'EL-45-1048493-P' })).toHaveAttribute('href', /pbo-dpb\.ca/);
});

test('party, topic, status, financial and keyword filters work', async ({ page }) => {
  await openExplorer(page);
  await page.getByLabel('Political party').selectOption('Liberal');
  await expect(page.locator('.electoral-table tbody tr')).toHaveCount(13);
  await page.getByLabel('Political party').selectOption('');
  await page.getByLabel('Policy topic').selectOption('defence');
  await expect(page.locator('.electoral-table tbody tr')).toHaveCount(1);
  await page.getByLabel('Policy topic').selectOption('');
  await page.getByLabel('Implementation status').selectOption('legislativelyEnacted');
  await expect(page.locator('.electoral-table tbody tr')).toHaveCount(2);
  await page.getByLabel('Implementation status').selectOption('');
  await page.getByLabel('Financial data').selectOption('pending');
  await expect(page.locator('.electoral-table tbody tr')).toHaveCount(35);
  await page.getByLabel('Financial data').selectOption('');
  await page.getByLabel('Keyword search').fill('defence');
  await expect(page.locator('.electoral-table tbody tr')).toHaveCount(1);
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

  await page.getByLabel('Select a proposal').selectOption('EL-45-1048889-P');
  await expect(page.locator('.electoral-analysis')).toContainText('Accrual');
  await expect(page.locator('.electoral-analysis')).toContainText('+24,900');
  await expect(page.getByRole('heading', { name: 'Cash accounting estimates' })).toBeVisible();
  await expect(page.locator('.electoral-cash')).toContainText('+46,400');

  await page.getByLabel('Budgetary impact').check();
  await expect(page.locator('.electoral-analysis')).toContainText('-24,900');
  await expect(page.locator('.electoral-cash')).toContainText('-46,400');
});

test('each of the 25 detailed costings opens with a published total', async ({ page }) => {
  const catalog = require('../../src/domains/electoral/data/pbo-2025-catalog-expanded.json');
  const costed = catalog.records.filter((record) => record.costing);
  expect(costed).toHaveLength(25);
  await openExplorer(page);
  await page.getByRole('tab', { name: 'Policy analysis' }).click();
  for (const record of costed) {
    await page.getByLabel('Select a proposal').selectOption(record.sourceId);
    await expect(page.locator('.electoral-analysis')).toContainText(record.sourceId);
    await expect(page.locator('.electoral-analysis').getByRole('heading', { name: 'Published cumulative fiscal impact' })).toBeVisible();
    await expect(page.locator('.electoral-analysis')).not.toContainText('Published cumulative fiscal impact: unavailable');
  }
});

test('incomplete analysis identifies unavailable information', async ({ page }) => {
  await openExplorer(page);
  await page.getByRole('tab', { name: 'Policy analysis' }).click();
  await page.getByLabel('Select a proposal').selectOption('EL-45-1048493-P');
  await expect(page.getByRole('heading', { name: 'Incomplete record' })).toBeVisible();
  await expect(page.getByText('Annual fiscal impact: unavailable')).toBeVisible();
  await expect(page.getByText('Implementation status has not yet been researched.')).toBeVisible();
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
  expect(text).toContain('EL-45-1049828-P');
  expect(text.split('\n').filter(Boolean)).toHaveLength(4);
});

test('French interface and mobile layout remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openExplorer(page);
  await page.getByRole('button', { name: 'French' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Explorateur de données électorales' })).toBeVisible();
  await expect(page.getByText('60 propositions indexées')).toBeVisible();
  await expect(page.locator('.electoral-table tbody tr')).toHaveCount(60);
  await page.getByRole('tab', { name: 'Analyse de politique' }).click();
  await expect(page.getByLabel('Choisir une proposition')).toBeVisible();
});

test('explorer does not change calculator or simulator storage', async ({ page }) => {
  await page.goto('/#/simulator', { waitUntil: 'domcontentloaded' });
  const tour = page.getByRole('dialog', { name: 'Pick a Tour' });
  if (await tour.count()) {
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
