const { test, expect } = require('@playwright/test');

const VIEWPORTS = [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

async function dismissTaxPopup(page) {
  const later = page.getByRole('button', { name: /Maybe later|Plus tard/i });
  await later.waitFor({ state: 'visible', timeout: 1500 }).catch(() => {});
  if (await later.isVisible().catch(() => false)) await later.click();
}

async function expectNoOverflow(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBeFalsy();
}

function money(text) {
  const matches = String(text).split('(')[0].replace(/\u00a0|\u202f/g, ' ').match(/-?\d[\d\s.,]*/g);
  if (!matches) return Number.NaN;
  const raw = matches[matches.length - 1].trim();
  const normalized = raw.includes(',') && raw.includes('.')
    ? raw.replace(/,/g, '')
    : raw.replace(/\s/g, '').replace(',', '.');
  return Number(normalized.replace(/\s/g, ''));
}

async function openCalculatorFromHome(page, language = 'en') {
  await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
  if (language === 'fr') {
    await page.getByRole('button', { name: 'French', exact: true }).click();
  }
  const calculate = language === 'fr' ? 'Calculer mes impôts' : 'Calculate my taxes';
  await page.getByRole('link', { name: calculate }).click();
  await expect(page.locator('#employmentIncome')).toBeVisible();
}

async function enterOntarioIncome(page, amount, language = 'en') {
  const year = language === 'fr' ? /Revenus de 2025/ : /2025 income/i;
  await page.getByRole('button', { name: year }).click();
  await page.locator('.select-region').selectOption({ label: language === 'fr' ? 'Ontario' : 'Ontario' });
  const income = page.locator('#employmentIncome');
  await income.fill(String(amount));
  await income.blur();
}

test.describe('UX1 desktop and mobile usability', () => {
  test('moves from the homepage through income entry to focused results', async ({ page }) => {
    await openCalculatorFromHome(page);
    await enterOntarioIncome(page, '80000');
    await dismissTaxPopup(page);
    await page.getByRole('button', { name: 'View my results' }).click();
    await expect(page.locator('#calculator-results-title')).toBeFocused();
    await expect(page.locator('[data-summary="annualTakeHome"]')).toContainText('$60,047.94');
    const annualAmount = page.locator('[data-summary="annualTakeHome"] dd');
    const annualLines = await annualAmount.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects().length;
    });
    expect(annualLines).toBe(1);
    await expect(page.getByRole('button', { name: 'Edit my income' })).toBeVisible();
    await expect(page.locator('[data-result="takeHome"] dd')).toContainText('$60,047.94');
    await expect(page.locator('#employmentIncome')).toHaveValue(/80,?000/);
  });

  test('edits income and shows the updated result without clearing the form', async ({ page }) => {
    await openCalculatorFromHome(page);
    await enterOntarioIncome(page, '80000');
    await dismissTaxPopup(page);
    await page.getByRole('button', { name: 'View my results' }).click();
    await page.getByRole('button', { name: 'Edit my income' }).click();
    await expect(page.locator('#employmentIncome')).toBeFocused();
    await page.locator('#employmentIncome').fill('90000');
    await page.locator('#employmentIncome').blur();
    await dismissTaxPopup(page);
    await page.getByRole('button', { name: 'View my results' }).click();
    await expect(page.locator('[data-summary="annualTakeHome"]')).not.toContainText('$60,047.94');
    await expect(page.locator('#employmentIncome')).toHaveValue(/90,?000/);
    await expect(page.locator('.select-region')).toHaveValue('Ontario');
  });

  test('opens the public spending breakdown from results and from the homepage', async ({ page }) => {
    await openCalculatorFromHome(page);
    await enterOntarioIncome(page, '80000');
    await dismissTaxPopup(page);
    await page.getByRole('button', { name: 'Explore where my taxes go' }).click();
    await expect(page.locator('.income-section')).toBeVisible();
    await expect(page.locator('.income-section')).toContainText('illustrative estimates');
    await expect(page.getByRole('tab', { name: 'Where your taxes go' })).toHaveAttribute('aria-selected', 'true');

    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Explore where my taxes go' }).click();
    await expect(page).toHaveURL(/tab=breakdown/);
    await expect(page.locator('.income-section')).toBeVisible();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.income-section')).toBeVisible();
  });

  test('opens the simulator from the homepage without a mandatory tour', async ({ page }) => {
    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Simulate a federal budget' }).click();
    await expect(page).toHaveURL(/#\/simulator/);
    await expect(page.getByRole('dialog', { name: 'Pick a Tour' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'Adjust revenue' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Show me how it works' })).toBeVisible();
    await page.getByRole('link', { name: 'Adjust revenue' }).click();
    await expect(page).toHaveURL(/panel=revenue/);
    await page.getByRole('button', { name: 'Show me how it works' }).click();
    const tour = page.getByRole('dialog', { name: 'Pick a Tour' });
    await expect(tour).toBeVisible();
    await tour.getByRole('button', { name: 'Skip for now' }).click();
    await expect(tour).toBeHidden();
  });

  test('navigates between tools and returns home', async ({ page }) => {
    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Tax Calculator' }).click();
    await expect(page.locator('#employmentIncome')).toBeVisible();
    await expect(page.locator('h1')).toBeFocused();
    await page.getByRole('link', { name: 'Budget Simulator' }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Budget Simulator/ })).toBeVisible();
    const simulatorNav = page.locator('.public-navigation__link[aria-current="page"]');
    const simulatorColors = await simulatorNav.evaluate((el) => {
      const style = getComputedStyle(el);
      return { color: style.color, background: style.backgroundColor };
    });
    expect(simulatorColors.color).not.toBe(simulatorColors.background);
    expect(simulatorColors.background).not.toBe('rgba(0, 0, 0, 0)');
    await page.getByRole('link', { name: 'How It Works' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('link', { name: 'Home' }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Invisible Infrastructure of Everyday Life/i })).toBeVisible();
    const activeNav = page.locator('.public-navigation__link[aria-current="page"]');
    const activeColors = await activeNav.evaluate((el) => {
      const style = getComputedStyle(el);
      return { color: style.color, background: style.backgroundColor };
    });
    expect(activeColors.color).not.toBe(activeColors.background);
    await page.goBack();
    await expect(page).toHaveURL(/how-it-works/);
    await page.goForward();
    await expect(page).toHaveURL(/welcome/);
  });

  test('supports the mobile menu with keyboard focus', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    const menu = page.getByRole('button', { name: 'Menu' });
    await expect(menu).toBeVisible();
    await menu.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Tax Calculator' })).toBeVisible();
    const menuLinkHeight = await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Tax Calculator' }).evaluate((el) => el.getBoundingClientRect().height);
    expect(menuLinkHeight).toBeGreaterThanOrEqual(44);
    expect(menuLinkHeight).toBeLessThan(72);
    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toBeFocused();
  });

  test('repeats the main journeys in French', async ({ page }) => {
    await openCalculatorFromHome(page, 'fr');
    await enterOntarioIncome(page, '80000', 'fr');
    await dismissTaxPopup(page);
    await page.getByRole('button', { name: 'Voir mes résultats' }).click();
    await expect(page.locator('#calculator-results-title')).toBeFocused();
    await expect(page.locator('[data-summary="annualTakeHome"]')).toContainText('60');
    await page.getByRole('button', { name: 'Modifier mon revenu' }).click();
    await expect(page.locator('#employmentIncome')).toBeFocused();
    await page.getByRole('button', { name: 'Voir où vont mes impôts' }).click();
    await expect(page.getByRole('tab', { name: 'Où vont vos impôts' })).toBeVisible();

    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Simuler un budget fédéral' }).click();
    await expect(page.getByRole('dialog', { name: 'Choisissez une visite' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'Ajuster les recettes' })).toBeVisible();
    await page.getByRole('link', { name: 'Accueil' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('vie quotidienne');
  });

  test('distinguishes missing, invalid, and zero income', async ({ page }) => {
    await page.goto('/#/calculator', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /2025 income/i }).click();
    await page.locator('.select-region').selectOption({ label: 'Ontario' });
    await page.getByRole('button', { name: 'View my results' }).click();
    await expect(page.locator('#employmentIncome')).toBeFocused();
    await expect(page.locator('.placeholder-text')).toContainText('Enter your income');
    await expect(page.locator('[data-result="takeHome"]')).toHaveCount(0);

    await page.locator('#employmentIncome').fill('abc');
    await page.locator('#employmentIncome').blur();
    await page.getByRole('button', { name: 'View my results' }).click();
    await expect(page.locator('#employmentIncome')).toBeFocused();
    await expect(page.locator('.placeholder-text')).toContainText('Correct the highlighted amounts');
    await expect(page.locator('[data-result="takeHome"]')).toHaveCount(0);

    await page.locator('#employmentIncome').fill('0');
    await page.locator('#employmentIncome').blur();
    await expect(page.locator('[data-summary="annualTakeHome"]')).toContainText('$0.00');
    await expect(page.locator('[data-result="takeHome"] dd')).toContainText('$0.00');
  });

  test('keeps annual results stable when salary frequency changes the pay-period figures', async ({ page }) => {
    await page.goto('/#/calculator', { waitUntil: 'domcontentloaded' });
    await enterOntarioIncome(page, '80000');
    await dismissTaxPopup(page);
    const annual = money(await page.locator('[data-summary="annualTakeHome"]').innerText());
    const monthly = money(await page.locator('[data-summary="monthlyTakeHome"]').innerText());
    expect(annual).toBeCloseTo(60047.94, 2);
    expect(monthly).toBeCloseTo(Math.round((annual / 12) * 100) / 100, 2);

    await page.locator('.salary-option').filter({ hasText: 'Monthly' }).click();
    await dismissTaxPopup(page);
    const monthlyAnnual = money(await page.locator('[data-summary="annualTakeHome"]').innerText());
    const periodTakeHome = money(await page.locator('[data-result="takeHome"] dd').innerText());
    expect(monthlyAnnual).toBeGreaterThan(annual * 2);
    expect(Math.abs(monthlyAnnual - periodTakeHome * 12)).toBeLessThan(0.07);
    expect(money(await page.locator('[data-summary="monthlyTakeHome"]').innerText())).toBeCloseTo(Math.round((monthlyAnnual / 12) * 100) / 100, 2);
  });

  test('keeps calculator tab history and legacy calculator links', async ({ page }) => {
    await page.goto('/#/calculator', { waitUntil: 'domcontentloaded' });
    await page.getByRole('tab', { name: 'Where your taxes go' }).click();
    await expect(page).toHaveURL(/tab=breakdown/);
    await page.goBack();
    await expect(page.locator('#employmentIncome')).toBeVisible();
    await page.goto('/#/?legacy=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#employmentIncome')).toBeVisible();
    await page.goto('/#/calculator?legacy=1', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/legacy=1/);
    await expect(page.locator('#employmentIncome')).toBeVisible();
  });

  for (const viewport of VIEWPORTS) {
    for (const language of ['en', 'fr']) {
      test(`keeps ${language} pages usable at ${viewport.width}px`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.addInitScript((code) => {
          window.localStorage.setItem('locale', code);
        }, language);
        for (const path of ['/#/welcome', '/#/calculator', '/#/simulator', '/#/how-it-works']) {
          await page.goto(path, { waitUntil: 'domcontentloaded' });
          await expect(page.locator('h1').first()).toBeVisible();
          await expectNoOverflow(page);
        }
      });
    }
  }
});
