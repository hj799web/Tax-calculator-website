const { test, expect } = require('@playwright/test');

const VIEWPORTS = [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

async function captureCanvasFonts(page) {
  await page.addInitScript(() => {
    window.__fiDrawnFonts = [];
    const original = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function fillText(text, x, y, maxWidth) {
      window.__fiDrawnFonts.push(this.font);
      return original.call(this, text, x, y, maxWidth);
    };
  });
}

async function drawnChartFonts(page) {
  return page.evaluate(() => window.__fiDrawnFonts || []);
}

async function openAnalysisPanel(page, language) {
  const tabName = language === 'fr' ? 'Analyse' : 'Analysis';
  const tab = page.getByRole('tab', { name: tabName, exact: true });
  if (!(await tab.isVisible().catch(() => false))) {
    const more = page.getByRole('button', { name: /^(More|Plus)$/ });
    await more.click();
  }
  await tab.click();
}

async function skipTourIfPresent(page) {
  const skip = page.getByRole('button', { name: /Skip for now|Passer pour l’instant|Passer pour l'instant/i });
  await skip.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
    await expect(page.getByRole('dialog', { name: /Pick a Tour|Choisissez une visite/i })).toBeHidden();
  }
}

async function collectRemoteTextFonts(page) {
  const remote = [];
  page.on('request', (request) => {
    const url = request.url();
    if (/fonts\.(googleapis|gstatic)\.com/i.test(url) && /Poppins|Montserrat|family=Inter|Libre/i.test(url)) {
      remote.push(url);
    }
  });
  return remote;
}

async function renderedFonts(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const families = [...document.fonts].map((face) => face.family.replace(/["']/g, ''));
    const sample = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const style = getComputedStyle(el);
      return {
        family: style.fontFamily,
        weight: style.fontWeight,
        variant: style.fontVariantNumeric,
      };
    };
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.font = '16px Inter';
    const interWidth = ctx.measureText('Fiscal Insights 0123456789').width;
    ctx.font = '16px sans-serif';
    const fallbackWidth = ctx.measureText('Fiscal Insights 0123456789').width;
    ctx.font = '16px Inter';
    ctx.fontVariantNumeric = 'tabular-nums';
    const tabularOnes = ctx.measureText('1111').width;
    const tabularZeros = ctx.measureText('0000').width;
    return {
      families,
      poppinsLoaded: families.some((family) => /poppins/i.test(family)),
      loadedFamilies: families,
      interLoaded: document.fonts.check('16px Inter'),
      baskervilleLoaded: document.fonts.check('16px "Libre Baskerville"'),
      body: sample('body'),
      heading: sample('h1, .main-title, .title'),
      button: sample('button, .nav-link, .fi-button, .cta-button'),
      input: sample('input, select, textarea'),
      table: sample('table, .fi-table'),
      figure: sample('.fi-number, .fi-amount, [data-result] dd, .fi-metric__value'),
      icon: sample('.material-icons'),
      dialog: sample('[role="dialog"], .fi-dialog, dialog'),
      interWidth,
      fallbackWidth,
      tabularDelta: Math.abs(tabularOnes - tabularZeros),
    };
  });
}

async function expectNoPageOverflow(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBeFalsy();
}

async function openCalculator(page, language) {
  await page.goto('/#/', { waitUntil: 'domcontentloaded' });
  if (language === 'fr') {
    await page.getByRole('button', { name: /French|Français/i }).click();
  }
  await page.getByRole('button', { name: /2025 income|revenus de 2025/i }).click();
  await page.locator('.select-region').selectOption({ label: language === 'fr' ? 'Ontario' : 'Ontario' });
  const income = page.locator('#employmentIncome');
  await income.fill('80000');
  await income.blur();
  await expect(page.locator('[data-result="takeHome"]')).toBeVisible();
  const later = page.getByRole('button', { name: /Maybe later|Plus tard/i });
  await later.waitFor({ state: 'visible', timeout: 1500 }).catch(() => {});
  if (await later.isVisible().catch(() => false)) {
    await later.click();
  }
}

test.describe('D1.2D.1 institutional typography', () => {
  test('loads local Inter and Libre Baskerville and does not load Poppins', async ({ page }) => {
    const remote = await collectRemoteTextFonts(page);
    await captureCanvasFonts(page);
    await page.goto('/#/', { waitUntil: 'domcontentloaded' });
    const fonts = await renderedFonts(page);
    expect(remote).toEqual([]);
    expect(fonts.poppinsLoaded).toBeFalsy();
    expect(fonts.interLoaded).toBeTruthy();
    expect(fonts.baskervilleLoaded).toBeTruthy();
    expect(fonts.body.family).toMatch(/Inter/i);
    expect(fonts.heading.family).toMatch(/Libre Baskerville/i);
    expect(fonts.button.family).toMatch(/Inter/i);
    if (fonts.icon) {
      expect(fonts.icon.family).toMatch(/Material Icons/i);
    }
    expect(fonts.interWidth).not.toBe(fonts.fallbackWidth);
  });

  for (const language of ['en', 'fr']) {
    for (const viewport of VIEWPORTS) {
      test(`renders institutional fonts on live pages in ${language} at ${viewport.width}px`, async ({ page }) => {
        test.setTimeout(60000);
        await captureCanvasFonts(page);
        await page.setViewportSize(viewport);
        await openCalculator(page, language);
        await expect(page.locator('canvas').first()).toBeVisible();
        const calculatorChartFonts = await drawnChartFonts(page);
        expect(calculatorChartFonts.some((font) => /Poppins/i.test(font))).toBeFalsy();
        const calculatorLegend = await page.locator('.tax-legend, .fi-legend, .fi-legend-item').first().evaluate((el) => getComputedStyle(el).fontFamily);
        expect(calculatorLegend).toMatch(/Inter/i);
        const calculator = await renderedFonts(page);
        expect(calculator.poppinsLoaded).toBeFalsy();
        expect(calculator.body.family).toMatch(/Inter/i);
        expect(calculator.heading.family).toMatch(/Libre Baskerville/i);
        expect(calculator.input.family).toMatch(/Inter/i);
        expect(calculator.figure.family).toMatch(/Inter/i);
        expect(calculator.figure.variant).toMatch(/tabular-nums/);
        if (calculator.icon) {
          expect(calculator.icon.family).toMatch(/Material Icons/i);
        }
        await expectNoPageOverflow(page);

        await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
        await skipTourIfPresent(page);
        await page.locator('#simulator-language-switch').selectOption(language === 'fr' ? 'fr' : 'en');
        await expect(page.locator('.finance-minister-simulator .main-title')).toBeVisible();
        await openAnalysisPanel(page, language);
        await expect(page.locator('.spending-pie-chart canvas')).toBeVisible({ timeout: 20000 });
        await page.waitForTimeout(400);
        const simulatorChartFonts = await drawnChartFonts(page);
        expect(simulatorChartFonts.some((font) => /Inter/i.test(font))).toBeTruthy();
        expect(simulatorChartFonts.some((font) => /Poppins/i.test(font))).toBeFalsy();
        const simulator = await renderedFonts(page);
        expect(simulator.body.family).toMatch(/Inter/i);
        expect(simulator.heading.family).toMatch(/Libre Baskerville/i);
        expect(simulator.button.family).toMatch(/Inter/i);
        const table = page.locator('table').first();
        if (await table.count()) {
          expect(simulator.table.family).toMatch(/Inter/i);
        }
        await expectNoPageOverflow(page);

        await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('.welcome-page')).toBeVisible();
        const welcome = await renderedFonts(page);
        expect(welcome.body.family).toMatch(/Inter/i);
        expect(welcome.heading.family).toMatch(/Libre Baskerville/i);
        await expectNoPageOverflow(page);
      });
    }
  }

  test('static welcome and how-it-works pages use the local text fonts', async ({ page }) => {
    const remote = await collectRemoteTextFonts(page);
    await page.goto('/welcome.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.welcome-page h1')).toBeVisible();
    const welcome = await renderedFonts(page);
    expect(welcome.poppinsLoaded).toBeFalsy();
    expect(welcome.interLoaded).toBeTruthy();
    expect(welcome.body.family).toMatch(/Inter/i);
    expect(welcome.heading.family).toMatch(/Libre Baskerville/i);
    await expect(page.locator('.homepage-subject .fi-icon').first()).toBeVisible();

    await page.goto('/how-it-works.html', { waitUntil: 'domcontentloaded' });
    const how = await renderedFonts(page);
    expect(how.body.family).toMatch(/Inter/i);
    expect(how.heading.family).toMatch(/Libre Baskerville/i);
    expect(remote).toEqual([]);
  });

  test('keeps primary actions midnight and standardizes heading roles', async ({ page }) => {
    test.setTimeout(60000);
    const isGreen = (color) => {
      const match = String(color).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!match) return false;
      const red = Number(match[1]);
      const green = Number(match[2]);
      const blue = Number(match[3]);
      return green > 120 && green > red + 30 && green > blue + 20;
    };

    const collectGreenControls = async () => page.evaluate(() => {
      const isGreenColor = (color) => {
        const match = String(color).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!match) return false;
        const red = Number(match[1]);
        const green = Number(match[2]);
        const blue = Number(match[3]);
        return green > 120 && green > red + 30 && green > blue + 20;
      };
      return [...document.querySelectorAll('button, a.fi-button, a.back-link, a.cta-button, [role="button"], .year-button, .salary-option')]
        .filter((el) => {
          const style = getComputedStyle(el);
          return isGreenColor(style.backgroundColor) || isGreenColor(style.borderTopColor);
        })
        .map((el) => ({
          text: (el.textContent || '').trim().slice(0, 80),
          background: getComputedStyle(el).backgroundColor,
        }));
    });

    const headingSample = async (selector) => page.locator(selector).first().evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        family: style.fontFamily,
        weight: style.fontWeight,
        size: style.fontSize,
      };
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await openCalculator(page, 'en');
    expect(await collectGreenControls()).toEqual([]);

    const yearTitle = await headingSample('.year-selector-title');
    const salaryTitle = await headingSample('.salary-selector-section .section-title');
    const additionalTitle = await headingSample('.calculator-container .section-title');
    const calculatorTitle = await headingSample('.calculator-container .title');
    const resultTitle = await headingSample('.result-title');
    expect(yearTitle.family).toMatch(/Libre Baskerville/i);
    expect(salaryTitle.family).toMatch(/Libre Baskerville/i);
    expect(additionalTitle.family).toMatch(/Libre Baskerville/i);
    expect(calculatorTitle.family).toMatch(/Libre Baskerville/i);
    expect(resultTitle.family).toMatch(/Libre Baskerville/i);
    expect(yearTitle.weight).toBe('400');
    expect(salaryTitle.weight).toBe('400');
    expect(yearTitle.size).toBe(salaryTitle.size);
    expect(yearTitle.size).toBe(additionalTitle.size);
    expect(calculatorTitle.size).toBe(yearTitle.size);
    expect(calculatorTitle.weight).toBe('400');

    await page.getByRole('tab', { name: 'Budget Breakdown', exact: true }).click();
    const breakdownLater = page.getByRole('button', { name: /Maybe later|Plus tard/i });
    await breakdownLater.waitFor({ state: 'visible', timeout: 1500 }).catch(() => {});
    if (await breakdownLater.isVisible().catch(() => false)) {
      await breakdownLater.click();
    }
    await expect(page.locator('.federal-budget-section .section-title').first()).toBeVisible();
    const breakdownTitle = await headingSample('.federal-budget-section .section-title');
    expect(breakdownTitle.family).toMatch(/Libre Baskerville/i);
    expect(breakdownTitle.weight).toBe('400');
    expect(breakdownTitle.size).toBe(yearTitle.size);
    expect(await collectGreenControls()).toEqual([]);

    await page.getByRole('tab', { name: 'Categories', exact: true }).click();
    const allocationLater = page.getByRole('button', { name: /Maybe later|Plus tard/i });
    if (await allocationLater.isVisible().catch(() => false)) {
      await allocationLater.click();
    }
    await expect(page.locator('.toggle-description-button').first()).toBeVisible();
    const categoryButtons = await page.locator('.toggle-description-button, .toggle-all-button').evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor));
    expect(categoryButtons.every((color) => !isGreen(color))).toBeTruthy();
    expect(await collectGreenControls()).toEqual([]);

    await page.getByRole('tab', { name: 'FAQs', exact: true }).click();
    await expect(page.locator('.faq-question').first()).toBeVisible();
    const faqQuestion = await headingSample('.faq-question');
    expect(faqQuestion.family).toMatch(/Inter/i);
    expect(faqQuestion.weight).toBe('600');
    expect(await collectGreenControls()).toEqual([]);

    await page.goto('/#/terms-of-service', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.terms-of-service h1')).toBeVisible();
    const termsTitle = await headingSample('.terms-of-service h1');
    const termsSection = await headingSample('.terms-of-service h2');
    expect(termsTitle.family).toMatch(/Libre Baskerville/i);
    expect(termsSection.family).toMatch(/Libre Baskerville/i);
    expect(termsSection.weight).toBe('400');
    expect(await collectGreenControls()).toEqual([]);

    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.welcome-page h1')).toBeVisible();
    const welcomeTitle = await headingSample('.welcome-page h1');
    const welcomeSection = await headingSample('.welcome-page h2');
    const welcomeCard = await headingSample('.welcome-page .feature-title');
    expect(welcomeTitle.family).toMatch(/Libre Baskerville/i);
    expect(welcomeSection.family).toMatch(/Libre Baskerville/i);
    expect(welcomeCard.family).toMatch(/Inter/i);
    expect(welcomeSection.weight).toBe('400');
    expect(welcomeSection.size).toBe(termsSection.size);
    expect(await collectGreenControls()).toEqual([]);

    await page.goto('/how-it-works.html', { waitUntil: 'domcontentloaded' });
    const staticBack = page.locator('.back-link').first();
    await expect(staticBack).toBeVisible();
    const backBackground = await staticBack.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(isGreen(backBackground)).toBeFalsy();
    expect(backBackground).toBe('rgb(16, 35, 49)');
    const staticTitle = await headingSample('h1');
    const staticSection = await headingSample('h2');
    expect(staticTitle.family).toMatch(/Libre Baskerville/i);
    expect(staticSection.family).toMatch(/Libre Baskerville/i);
    expect(await collectGreenControls()).toEqual([]);

    await page.goto('/#/how-it-works', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.how-it-works-container h1')).toBeVisible();
    const howTitle = await headingSample('.how-it-works-container h1');
    const howSection = await headingSample('.how-it-works-container h2');
    expect(howTitle.family).toMatch(/Libre Baskerville/i);
    expect(howSection.family).toMatch(/Libre Baskerville/i);
    expect(await collectGreenControls()).toEqual([]);

    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    await skipTourIfPresent(page);
    await expect(page.locator('.finance-minister-simulator .main-title')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Results', exact: true })).toBeVisible({ timeout: 20000 });
    await page.getByRole('tab', { name: 'Results', exact: true }).click();
    await expect(page.locator('.results-card .card-title')).toBeVisible({ timeout: 20000 });
    const simulatorTitle = await headingSample('.finance-minister-simulator .main-title');
    const simulatorSection = await headingSample('.results-card .card-title');
    expect(simulatorTitle.family).toMatch(/Libre Baskerville/i);
    expect(simulatorSection.family).toMatch(/Libre Baskerville/i);
    expect(simulatorSection.weight).toBe('400');
    expect(simulatorSection.size).toBe(yearTitle.size);
    await openAnalysisPanel(page, 'en');
    await expect(page.locator('.charts-panel .section-title').first()).toBeVisible({ timeout: 20000 });
    const analysisTitle = await headingSample('.charts-panel .section-title');
    expect(analysisTitle.family).toMatch(/Libre Baskerville/i);
    expect(analysisTitle.weight).toBe('400');
    expect(analysisTitle.size).toBe(yearTitle.size);
    await page.getByRole('tab', { name: 'Presets', exact: true }).click();
    await expect(page.locator('.educational-presets h3')).toBeVisible({ timeout: 20000 });
    const presetsHeading = await headingSample('.educational-presets h3');
    expect(presetsHeading.family).toMatch(/Inter/i);
    expect(presetsHeading.weight).toBe('600');
    expect(presetsHeading.size).toBe('18px');
    await page.getByRole('tab', { name: 'Goals', exact: true }).click();
    await expect(page.locator('.goal-tracker h3')).toBeVisible({ timeout: 20000 });
    const goalsHeading = await headingSample('.goal-tracker h3');
    expect(goalsHeading.family).toMatch(/Inter/i);
    expect(goalsHeading.weight).toBe('600');
    expect(await collectGreenControls()).toEqual([]);
  });
});
