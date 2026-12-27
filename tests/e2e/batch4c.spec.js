const { test, expect, openPanel } = require('./simulator');
const { snapshot, portfolioYear } = require('./fiscal-fixtures');

const current = snapshot(2026);

test('neutral five-year totals stay on official actuals after the portfolio split', async ({ simulator: page }) => {
  for (const year of [2022, 2023, 2024, 2025, 2026]) {
    const expected = snapshot(year);
    const radio = page.getByRole('radio', { name: expected.label, exact: true });
    if (!(await radio.isChecked())) {
      page.once('dialog', dialog => dialog.accept());
      await radio.click();
    }
    await expect(radio).toBeChecked();
    await expect(page.locator('.budget-totals .revenue')).toHaveText(expected.revenue);
    await expect(page.locator('.budget-totals .spending')).toHaveText(expected.spending);
    await expect(page.locator('.budget-totals .deficit')).toHaveText(expected.deficit);
  }
});

test('spending controls distinguish other program expenses from historical portfolio totals', async ({ simulator: page }) => {
  await openPanel(page, 'Spending');
  await expect(page.getByRole('heading', { name: 'Canada Health Transfer' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Canada Social Transfer' })).toBeVisible();
  await expect(page.locator('#spending-healthAndSocialTransfers')).toHaveCount(0);
  await expect(page.locator('#spending-otherDirectProgramExpenses')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'National Defence — other program expenses' })).toBeVisible();
  await expect(page.getByText('They are not the portfolio’s total historical spending.')).toBeVisible();
  await expect(page.locator('#spending-ops_nationalDefence')).toHaveValue('100');
  await expect(page.locator('#spending-ops_remainingNet')).toHaveCount(0);
  await expect(page.getByText('Remaining other program expenses')).toBeVisible();
});

test('a 10% defence operating edit uses other program expenses, not the portfolio total', async ({ simulator: page }) => {
  await openPanel(page, 'Spending');
  const defence = page.locator('#spending-ops_nationalDefence');
  await defence.fill('110');
  await defence.blur();
  const expected = current.spendingBillions + current.defenceOpsBillions * 0.1;
  await expect(page.locator('.budget-totals .spending')).toHaveText(`$${expected.toFixed(1)}B`);
  await expect(page.locator('.subcategory-item').filter({ hasText: 'National Defence — other program expenses' }).locator('.current-rate')).toHaveText('Current: 110%');
  await expect(page.locator('.budget-changes-banner')).toContainText('National Defence — other program expenses');
  await expect(page.locator('.budget-changes-banner')).not.toContainText('ops_nationalDefence');
  const wrong = current.spendingBillions + (portfolioYear(2026).ministries.find(row => row.id === 'nationalDefence').totalExpenses / 1000) * 0.1;
  expect(expected).not.toBeCloseTo(wrong, 3);
});

test('2024-25 keeps the signed Crown-Indigenous Relations line fixed', async ({ simulator: page }) => {
  await page.getByRole('radio', { name: '2024-2025', exact: true }).click();
  await openPanel(page, 'Spending');
  await expect(page.getByRole('heading', { name: 'Crown-Indigenous Relations and Northern Affairs — other program expenses' })).toBeVisible();
  await expect(page.locator('#spending-ops_crownIndigenousRelations')).toHaveCount(0);
  const cir = page.locator('.subcategory-item').filter({ hasText: 'Crown-Indigenous Relations and Northern Affairs — other program expenses' });
  await expect(cir).toContainText('Fixed historical amount');
  await expect(cir).toContainText('$-0.359B');
});

test('historical portfolio explorer does not change simulated totals', async ({ simulator: page }) => {
  await openPanel(page, 'Analysis');
  const explorer = page.locator('.portfolio-explorer');
  await expect(explorer.getByRole('heading', { name: 'Historical portfolio spending' })).toBeVisible();
  await expect(explorer).toContainText('They are not added to the simulated budget.');
  await expect(explorer).toContainText('National Defence');
  await expect(explorer).toContainText('$39.4B');
  await expect(explorer).toContainText('$36.2B');
  await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
  await page.locator('#simulator-language-switch').selectOption('fr');
  await expect(explorer.getByRole('heading', { name: 'Dépenses historiques par portefeuille' })).toBeVisible();
  await expect(explorer).toContainText('Défense nationale');
});

test('schema-2 saves stay stored until the user replaces them', async ({ simulator: page }) => {
  const legacy = {
    version: '2.0',
    timestamp: Date.now(),
    data: {
      schemaVersion: 2,
      dataVintage: '2026-11-06',
      currentYear: 2026,
      spendingCategories: {
        majorTransfersToGovernments: {
          children: { healthAndSocialTransfers: { adjustmentFactor: 0 } },
        },
      },
    },
  };
  await page.evaluate(payload => {
    localStorage.setItem('budget-simulator-state', JSON.stringify(payload));
  }, legacy);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(stored.data.schemaVersion).toBe(2);
  expect(stored.data.spendingCategories.majorTransfersToGovernments.children.healthAndSocialTransfers.adjustmentFactor).toBe(0);
  await page.getByRole('button', { name: 'Replace saved budget' }).click();
  await expect(page.locator('.legacy-replace-consent')).toBeVisible();
  const stillStored = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(stillStored.data.schemaVersion).toBe(2);
  await page.getByRole('checkbox', { name: 'Replace the preserved legacy save' }).check();
  await page.locator('.legacy-replace-consent').getByRole('button', { name: 'Replace saved budget' }).click();
  const replaced = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(replaced.data.schemaVersion).toBe(3);
  expect(replaced.data.portfolioDetailRevision).toBe('2026-12-20');
});

test('schema-3 saves without the current portfolio detail revision stay stored', async ({ simulator: page }) => {
  await openPanel(page, 'Spending');
  await page.locator('#spending-oldAgeSecurity').press('PageDown');
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem('budget-simulator-state'))
      ?.data.spendingCategories.majorTransfersToPersons.children.oldAgeSecurity.adjustmentFactor
  )).toBe(0.8);
  const currentSave = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(currentSave.data.schemaVersion).toBe(3);
  expect(currentSave.data.portfolioDetailRevision).toBe('2026-12-20');

  for (const revision of [undefined, '2026-01-01']) {
    const stale = structuredClone(currentSave);
    if (revision === undefined) delete stale.data.portfolioDetailRevision;
    else stale.data.portfolioDetailRevision = revision;
    await page.evaluate(payload => {
      localStorage.setItem('budget-simulator-state', JSON.stringify(payload));
    }, stale);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.legacy-state-notice')).toBeVisible();
    await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
    expect(stored.data.spendingCategories.majorTransfersToPersons.children.oldAgeSecurity.adjustmentFactor).toBe(0.8);
    expect(stored.data.portfolioDetailRevision).toBe(revision);
  }
});

test('share links missing or mismatching the portfolio detail revision cannot be applied', async ({ simulator: page }) => {
  await page.evaluate(() => {
    localStorage.setItem('budget-simulator-state', JSON.stringify({
      version: '2.0',
      timestamp: Date.now(),
      data: { schemaVersion: 2, dataVintage: '2026-11-06', currentYear: 2026 },
    }));
  });
  const before = await page.evaluate(() => localStorage.getItem('budget-simulator-state'));
  const modal = page.locator('.shared-budget-modal');
  for (const query of [
    'v=3&vintage=2026-11-06&year=2026&s_oldAgeSecurity=0',
    'v=3&vintage=2026-11-06&detail=2026-01-01&year=2026&s_oldAgeSecurity=0',
  ]) {
    await page.goto(`/#/budget-simulator?${query}`, { waitUntil: 'domcontentloaded' });
    await expect(modal.getByRole('alert'), query).toContainText('Your budget has not changed');
    await expect(modal.locator('.apply-button')).toHaveCount(0);
    await modal.getByRole('button', { name: 'Close modal' }).click();
    expect(await page.evaluate(() => localStorage.getItem('budget-simulator-state')), query).toBe(before);
  }
});

test('applying a shared budget over a preserved legacy save requires confirmation', async ({ simulator: page }) => {
  const legacy = {
    version: '2.0',
    timestamp: Date.now(),
    data: {
      schemaVersion: 2,
      dataVintage: '2026-11-06',
      currentYear: 2026,
      spendingCategories: {
        majorTransfersToGovernments: {
          children: { healthAndSocialTransfers: { adjustmentFactor: 0 } },
        },
      },
    },
  };
  await page.evaluate(payload => {
    localStorage.setItem('budget-simulator-state', JSON.stringify(payload));
  }, legacy);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  const before = await page.evaluate(() => localStorage.getItem('budget-simulator-state'));

  await page.goto('/#/budget-simulator?v=3&vintage=2026-11-06&detail=2026-12-20&year=2026&s_oldAgeSecurity=0', { waitUntil: 'domcontentloaded' });
  const modal = page.locator('.shared-budget-modal');
  await expect(modal.getByRole('button', { name: /Apply This Budget/ })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('budget-simulator-state'))).toBe(before);

  page.once('dialog', dialog => dialog.dismiss());
  await modal.getByRole('button', { name: /Apply This Budget/ }).click();
  await expect(modal).toBeVisible();
  await expect(page.locator('.legacy-state-notice')).toBeVisible();
  await expect(page.locator('.budget-totals .spending')).toHaveText(current.spending);
  expect(await page.evaluate(() => localStorage.getItem('budget-simulator-state'))).toBe(before);

  page.once('dialog', dialog => dialog.accept());
  await modal.getByRole('button', { name: /Apply This Budget/ }).click();
  await expect(modal).toBeHidden();
  await expect(page.locator('.legacy-state-notice')).toHaveCount(0);
  const applied = await page.evaluate(() => JSON.parse(localStorage.getItem('budget-simulator-state')));
  expect(applied.data.schemaVersion).toBe(3);
  expect(applied.data.portfolioDetailRevision).toBe('2026-12-20');
  expect(applied.data.spendingCategories.majorTransfersToPersons.children.oldAgeSecurity.adjustmentFactor).toBe(0);
});

test('schema-2 share links are incompatible and do not rewrite storage', async ({ simulator: page }) => {
  await page.evaluate(() => {
    localStorage.setItem('budget-simulator-state', JSON.stringify({
      version: '2.0',
      timestamp: Date.now(),
      data: { schemaVersion: 2, dataVintage: '2026-11-06', currentYear: 2026 },
    }));
  });
  const before = await page.evaluate(() => localStorage.getItem('budget-simulator-state'));
  await page.goto(`/#/budget-simulator?v=2&vintage=2026-11-06&year=2026&s_healthAndSocialTransfers=0`, { waitUntil: 'domcontentloaded' });
  const modal = page.locator('.shared-budget-modal');
  await expect(modal.getByRole('alert')).toContainText('Your budget has not changed');
  await expect(modal.locator('.apply-button')).toHaveCount(0);
  await modal.getByRole('button', { name: 'Close modal' }).click();
  expect(await page.evaluate(() => localStorage.getItem('budget-simulator-state'))).toBe(before);
});

test('zero remains valid for Canada Health Transfer and a portfolio operating line', async ({ simulator: page }) => {
  await openPanel(page, 'Spending');
  await page.locator('#spending-canadaHealthTransfer').press('Home');
  await expect(page.locator('#spending-canadaHealthTransfer')).toHaveValue('0');
  await page.locator('#spending-ops_nationalDefence').press('Home');
  const expected = current.spendingBillions - current.chtBillions - current.defenceOpsBillions;
  await expect(page.locator('.budget-totals .spending')).toHaveText(`$${expected.toFixed(1)}B`);
});
