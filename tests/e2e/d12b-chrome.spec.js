const { test, expect, openPanel } = require('./simulator');

const BEFORE_ONTARIO_80000 = {
  federalTax: '$9,552.31',
  takeHome: '$60,047.94',
};

async function skipTourIfPresent(page) {
  const tour = page.getByRole('dialog', { name: 'Pick a Tour' });
  if (await tour.isVisible().catch(() => false)) {
    await tour.getByRole('button', { name: 'Skip for now' }).click();
    await expect(tour).toBeHidden();
  }
}

test.describe('D1.2B navigation, dialogs, tooltips, and interactive chrome', () => {
  test('standardizes live navigation, language, and calculator tabs without wrapping the page', async ({ page }) => {
    await page.goto('/#/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.fi-design')).toHaveCount(0);
    await expect(page.locator('.calculator-header nav.calculator-nav')).toBeVisible();
    await expect(page.locator('.calculator-nav__link').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'English' })).not.toHaveClass(/fi-button/);
    await expect(page.locator('.language-switcher')).toHaveClass(/fi-lang/);
    await expect(page.locator('.tabs__list')).toHaveClass(/fi-tabs/);

    const nav = page.locator('.calculator-nav__link').filter({ hasText: 'Budget Simulator' });
    const navStyles = await nav.evaluate((el) => {
      const computed = getComputedStyle(el);
      return {
        color: computed.color,
        image: computed.backgroundImage,
        transform: computed.transform,
      };
    });
    expect(navStyles.color).toBe('rgb(16, 35, 49)');
    expect(navStyles.image).toBe('none');
    expect(navStyles.transform === 'none' || navStyles.transform === 'matrix(1, 0, 0, 1, 0, 0)').toBeTruthy();

    const selectedYear = page.locator('.year-button.active');
    const yearStyles = await selectedYear.evaluate((el) => {
      const computed = getComputedStyle(el);
      return {
        background: computed.backgroundColor,
        image: computed.backgroundImage,
        radius: computed.borderRadius,
      };
    });
    expect(yearStyles.background).toBe('rgb(16, 35, 49)');
    expect(yearStyles.image).toBe('none');
    expect(yearStyles.radius).toBe('4px');
  });

  test('keeps the Ontario $80,000 calculator outputs unchanged', async ({ page }) => {
    await page.goto('/#/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /2025 income/i }).click();
    await page.locator('.select-region').selectOption({ label: 'Ontario' });
    const income = page.locator('#employmentIncome');
    await income.fill('80000');
    await income.blur();
    await expect(page.locator('[data-result="federalTax"] dd')).toContainText(BEFORE_ONTARIO_80000.federalTax);
    await expect(page.locator('[data-result="takeHome"] dd')).toContainText(BEFORE_ONTARIO_80000.takeHome);
  });

  test('standardizes simulator navigation, language select, panel tabs, tour dialog, and share chrome', async ({ page }) => {
    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    const tour = page.getByRole('dialog', { name: 'Pick a Tour' });
    await expect(tour).toBeHidden();
    await page.getByRole('button', { name: 'Show me how it works' }).click();
    await expect(tour).toBeVisible();
    await expect(tour).toHaveClass(/fi-dialog/);
    await skipTourIfPresent(page);

    await expect(page.locator('.fi-design')).toHaveCount(0);
    await expect(page.locator('#simulator-language-switch')).toHaveClass(/fi-select/);
    await expect(page.locator('nav.main-navigation')).toHaveClass(/fi-nav/);
    await expect(page.locator('.panel-banner')).toHaveClass(/fi-tabs/);
    await expect(page.locator('[data-panel-key="revenue"]')).toHaveClass(/fi-tab/);

    await page.locator('#simulator-language-switch').selectOption('fr');
    await expect(page.locator('#simulator-language-switch')).toHaveValue('fr');
    await page.locator('#simulator-language-switch').selectOption('en');

    await openPanel(page, 'Results');
    await page.getByRole('button', { name: 'Share Budget' }).click();
    const share = page.locator('.social-share-modal');
    await expect(share).toHaveClass(/fi-dialog/);
    await expect(share.locator('.modal-container')).toHaveClass(/fi-dialog-panel/);
    const panelStyles = await share.locator('.modal-container').evaluate((el) => {
      const computed = getComputedStyle(el);
      return {
        background: computed.backgroundColor,
        radius: computed.borderRadius,
      };
    });
    expect(panelStyles.background).toBe('rgb(245, 242, 235)');
    expect(panelStyles.radius).toBe('4px');
    await share.getByRole('button', { name: 'Close modal' }).click();
    await expect(share).toBeHidden();

    await openPanel(page, 'Spending');
    await page.locator('#spending-oldAgeSecurity').fill('0');
    await openPanel(page, 'Results');
    await page.getByRole('button', { name: 'Reset Budget' }).click();
    await expect(page.locator('.reset-consent')).toHaveClass(/fi-consent/);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.locator('.reset-consent')).toHaveCount(0);
  });

  test('keeps keyboard tab movement, reduced motion, and French navigation labels', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    await skipTourIfPresent(page);

    const banner = page.locator('.panel-banner');
    await banner.focus();
    const current = await page.locator('.panel-banner .tab[aria-selected="true"]').getAttribute('data-panel-key');
    await banner.press('ArrowRight');
    const next = await page.locator('.panel-banner .tab[aria-selected="true"]').getAttribute('data-panel-key');
    expect(next).not.toBe(current);

    await page.locator('#simulator-language-switch').selectOption('fr');
    await expect(page.locator('nav.main-navigation')).toContainText('Comment ça fonctionne');
    await page.locator('.nav-link').first().focus();
    await expect(page.locator('.nav-link').first()).toBeFocused();
    const outline = await page.locator('.nav-link').first().evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');
  });
});
