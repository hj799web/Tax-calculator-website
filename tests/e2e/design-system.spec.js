const { test, expect } = require('@playwright/test');

async function openShowcase(page) {
  await page.goto('/#/design-system', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1, name: /Institutional design system/i })).toBeVisible();
}

async function pageOverflow(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const design = document.querySelector('.fi-design');
    const designOverflow = design ? getComputedStyle(design).overflowX : '';
    return {
      scrollWidth: root.scrollWidth,
      clientWidth: root.clientWidth,
      designOverflow,
    };
  });
}

test.describe('D1 institutional design showcase', () => {
  test('loads the development showcase with official tokens, icons, and illustrative labels', async ({ page }) => {
    await openShowcase(page);
    await expect(page.getByText(/Development-only design showcase/i)).toBeVisible();
    await expect(page.getByText(/Illustrative composition/i).first()).toBeVisible();
    await expect(page.getByText('$428B')).toHaveCount(0);
    await expect(page.getByText('100+')).toHaveCount(0);

    const tokens = await page.locator('.fi-design').evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        ivory: style.getPropertyValue('--fi-ivory').trim(),
        midnight: style.getPropertyValue('--fi-midnight').trim(),
        bronze: style.getPropertyValue('--fi-bronze').trim(),
        stone: style.getPropertyValue('--fi-stone').trim(),
        slate: style.getPropertyValue('--fi-slate').trim(),
        bronzeText: style.getPropertyValue('--fi-bronze-text').trim(),
        muted: style.getPropertyValue('--fi-muted-text').trim(),
      };
    });
    expect(tokens).toEqual({
      ivory: '#F5F2EB',
      midnight: '#102331',
      bronze: '#927545',
      stone: '#E5E0D7',
      slate: '#64717C',
      bronzeText: '#765B31',
      muted: '#505D68',
    });

    for (const name of [
      'Food safety', 'Water quality', 'Cybersecurity', 'Diplomacy', 'Immigration',
      'Weather alerts', 'Scientific research', 'Aviation safety', 'Emergency response',
      'Disease surveillance', 'Legal rights', 'National statistics',
    ]) {
      await expect(page.locator('#icons').getByText(name, { exact: true })).toBeVisible();
    }
  });

  test('switches the showcase to French and keeps long labels usable', async ({ page }) => {
    await openShowcase(page);
    await page.getByRole('button', { name: 'FR', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Système de conception institutionnelle/i })).toBeVisible();
    await expect(page.getByText('Calculateur d’impôt').first()).toBeVisible();
    await expect(page.getByText('Explorateur de données probantes').first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-CA');
    await expect(page.locator('.fi-design')).toHaveAttribute('lang', 'fr-CA');
  });

  test('supports keyboard access for dialog, tabs, and a zero slider value', async ({ page }) => {
    await openShowcase(page);
    const slider = page.getByLabel(/Illustrative spending factor/i);
    await expect(slider).toHaveValue('0');
    await slider.focus();
    await expect(slider).toBeFocused();

    await page.getByRole('tab', { name: 'Overview' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Notes' })).toBeFocused();

    await page.getByRole('button', { name: /Open confirmation dialog/i }).click();
    const dialog = page.getByRole('dialog', { name: /Replace the illustrative scenario/i });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('does not change the live calculator or simulator routes', async ({ page }) => {
    await page.goto('/#/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.main-title')).toBeVisible();
    await expect(page.locator('.fi-design')).toHaveCount(0);

    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: /Budget Simulator/i })).toBeVisible();
    await expect(page.locator('.fi-design')).toHaveCount(0);
  });
});

test.describe('D1.1 design system corrections', () => {
  test('traps dialog focus and restores it to the opener', async ({ page }) => {
    await openShowcase(page);
    const opener = page.getByRole('button', { name: /Open confirmation dialog/i });
    await opener.click();
    const dialog = page.getByRole('dialog', { name: /Replace the illustrative scenario/i });
    const confirm = page.getByRole('button', { name: 'Confirm', exact: true });
    const cancel = page.getByRole('button', { name: 'Cancel', exact: true });

    await expect(dialog).toBeVisible();
    await expect(cancel).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(confirm).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(confirm).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test('moves tab focus with arrow, Home, and End keys', async ({ page }) => {
    await openShowcase(page);
    const overview = page.getByRole('tab', { name: 'Overview' });
    const notes = page.getByRole('tab', { name: 'Notes' });

    await overview.focus();
    await page.keyboard.press('ArrowRight');
    await expect(notes).toHaveAttribute('aria-selected', 'true');
    await expect(notes).toBeFocused();

    await page.keyboard.press('Home');
    await expect(overview).toHaveAttribute('aria-selected', 'true');
    await expect(overview).toBeFocused();

    await page.keyboard.press('End');
    await expect(notes).toHaveAttribute('aria-selected', 'true');
    await expect(notes).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(overview).toBeFocused();
  });

  test('keeps internal showcase links on the Vue hash route', async ({ page }) => {
    await openShowcase(page);
    await page.getByRole('navigation', { name: /Institutional design system/i })
      .getByRole('link', { name: 'Official palette' })
      .click();

    await expect(page).toHaveURL(/#\/design-system$/);
    await expect(page.getByRole('heading', { level: 1, name: /Institutional design system/i })).toBeVisible();
    await expect(page.locator('#palette')).toBeFocused();

    await page.locator('.fi-skip').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#\/design-system$/);
    await expect(page.locator('#fi-main')).toBeFocused();
  });

  test('supports dropdown keyboard opening, movement, and Escape', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openShowcase(page);

    const learn = page.getByRole('button', { name: 'Learn' });
    await learn.focus();
    await page.keyboard.press('ArrowDown');

    const campaign = page.getByRole('menuitem', { name: 'Educational campaign' });
    const evidence = page.getByRole('menuitem', { name: 'Evidence Explorer' });
    await expect(campaign).toBeVisible();
    await expect(campaign).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(evidence).toBeFocused();
    await page.keyboard.press('Home');
    await expect(campaign).toBeFocused();
    await page.keyboard.press('End');
    await expect(evidence).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(campaign).toHaveCount(0);
    await expect(learn).toBeFocused();
    await expect(learn).toHaveAttribute('aria-expanded', 'false');
  });

  test('dismisses the tooltip with Escape and opens it from a tap', async ({ page, browser }) => {
    await openShowcase(page);
    const trigger = page.getByRole('button', { name: 'More information' });
    await trigger.focus();
    await expect(page.getByRole('tooltip')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await expect(trigger).toBeFocused();

    const context = await browser.newContext({
      hasTouch: true,
      viewport: { width: 390, height: 844 },
      locale: 'en-CA',
    });
    const touchPage = await context.newPage();
    await touchPage.goto('http://127.0.0.1:3001/#/design-system', { waitUntil: 'domcontentloaded' });
    const touchTrigger = touchPage.getByRole('button', { name: 'More information' });
    await touchTrigger.tap();
    await expect(touchPage.getByRole('tooltip')).toBeVisible();
    await touchPage.keyboard.press('Escape');
    await expect(touchPage.getByRole('tooltip')).toHaveCount(0);
    await context.close();
  });

  test('translates remaining showcase interface labels into French', async ({ page }) => {
    await openShowcase(page);
    await page.getByRole('button', { name: 'FR', exact: true }).click();

    await expect(page.getByText('Impôts / Services publics / Canada').first()).toBeVisible();
    await expect(page.getByText('Ivoire', { exact: true })).toBeVisible();
    await expect(page.getByText('Minuit', { exact: true })).toBeVisible();
    await expect(page.getByText('Pierre', { exact: true })).toBeVisible();
    await expect(page.getByText('Ardoise', { exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Québec' })).toHaveCount(1);
    await expect(page.getByRole('option', { name: 'Terre-Neuve-et-Labrador' })).toHaveCount(1);
    await expect(page.getByText('Ivory', { exact: true })).toHaveCount(0);
    await expect(page.getByText('TAXES / PUBLIC SERVICES / CANADA')).toHaveCount(0);
    await expect(page.getByText('Newfoundland and Labrador')).toHaveCount(0);
    await expect(page.locator('.fi-lang')).toHaveAttribute('aria-label', 'Langue');
  });

  test('rejects non-finite amounts and keeps zero', async ({ page }) => {
    await openShowcase(page);
    const amounts = page.locator('#financial-type .fi-amount');
    await expect(amounts.nth(2)).toHaveAttribute('data-sign', 'zero');
    await expect(amounts.nth(2)).toContainText('0.0');
    await expect(amounts.nth(3)).toHaveAttribute('data-sign', 'unavailable');
    await expect(amounts.nth(4)).toHaveAttribute('data-sign', 'unavailable');
    await expect(amounts.nth(4)).toContainText('Unavailable');
    await expect(amounts.nth(5)).toHaveAttribute('data-sign', 'unavailable');
    await expect(amounts.nth(5)).toContainText('Unavailable');
    await expect(page.locator('#financial-type')).not.toContainText('Infinity');
    await expect(page.locator('#financial-type')).not.toContainText('NaN');

    await page.getByRole('button', { name: 'FR', exact: true }).click();
    await expect(page.locator('#financial-type .fi-amount').nth(2)).toContainText('0,0');
    await expect(page.locator('#financial-type .fi-amount').nth(4)).toContainText('Indisponible');
  });

  test('renders local fonts and keeps layouts usable without overflow clipping', async ({ page }) => {
    const remoteDesignFonts = [];
    const localDesignFonts = [];
    page.on('request', (request) => {
      const url = request.url();
      if (/libre.?baskerville|inter-variable|family=Inter|family=Libre/i.test(url) && /fonts\.(googleapis|gstatic)\.com|fontsource/i.test(url)) {
        remoteDesignFonts.push(url);
      }
      if (/\/fonts\/(libre-baskerville-variable|libre-baskerville-italic-variable|inter-variable)(\.[a-z0-9]+)?\.woff2/.test(url)) {
        localDesignFonts.push(url);
      }
    });

    await openShowcase(page);
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return {
        editorial: getComputedStyle(document.querySelector('.fi-heading')).fontFamily,
        body: getComputedStyle(document.querySelector('.fi-body')).fontFamily,
        baskerville: document.fonts.check('16px "Libre Baskerville"'),
        inter: document.fonts.check('16px Inter'),
      };
    });
    expect(fonts.editorial).toMatch(/Libre Baskerville/);
    expect(fonts.body).toMatch(/Inter/);
    expect(fonts.baskerville).toBe(true);
    expect(fonts.inter).toBe(true);
    expect(remoteDesignFonts).toEqual([]);
    expect(localDesignFonts.length).toBeGreaterThan(0);

    for (const locale of ['en', 'fr']) {
      if (locale === 'fr') {
        await page.getByRole('button', { name: 'FR', exact: true }).click();
        await expect(page.getByRole('heading', { level: 1, name: /Système de conception institutionnelle/i })).toBeVisible();
      }
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await pageOverflow(page);
        expect(overflow.designOverflow, `${locale} ${width}px overflow-x`).not.toMatch(/clip|hidden/);
        expect(overflow.scrollWidth, `${locale} ${width}px page width`).toBeLessThanOrEqual(overflow.clientWidth + 1);
      }
    }

    await page.setViewportSize({ width: 640, height: 900 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    const zoomed = await pageOverflow(page);
    expect(zoomed.designOverflow).not.toMatch(/clip|hidden/);
    expect(zoomed.scrollWidth).toBeLessThanOrEqual(zoomed.clientWidth + 1);
  });
});
