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
    const welcome = await renderedFonts(page);
    expect(welcome.poppinsLoaded).toBeFalsy();
    expect(welcome.interLoaded).toBeTruthy();
    expect(welcome.body.family).toMatch(/Inter/i);
    expect(welcome.heading.family).toMatch(/Libre Baskerville/i);
    expect(welcome.icon.family).toMatch(/Material Icons/i);

    await page.goto('/how-it-works.html', { waitUntil: 'domcontentloaded' });
    const how = await renderedFonts(page);
    expect(how.body.family).toMatch(/Inter/i);
    expect(how.heading.family).toMatch(/Libre Baskerville/i);
    expect(remote).toEqual([]);
  });
});
