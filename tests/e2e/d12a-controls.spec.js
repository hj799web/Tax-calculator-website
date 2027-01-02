const { test, expect, openPanel } = require('./simulator');

const BEFORE_ONTARIO_80000 = {
  grossCash: '$80,000.00',
  federalTax: '$9,552.31',
  provincialTax: '$4,940.17',
  incomeTax: '$14,492.48',
  cpp: '$4,382.10',
  ei: '$1,077.48',
  totalContributions: '$5,459.58',
  totalDeductions: '$19,952.06',
  takeHome: '$60,047.94',
};

async function skipTourIfPresent(page) {
  const tour = page.getByRole('dialog', { name: 'Pick a Tour' });
  if (await tour.isVisible().catch(() => false)) {
    await tour.getByRole('button', { name: 'Skip for now' }).click();
    await expect(tour).toBeHidden();
  }
}

async function fillOntarioEmployment(page, amount) {
  await page.goto('/#/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /2025 income/i }).click();
  await page.locator('.select-region').selectOption({ label: 'Ontario' });
  const income = page.locator('#employmentIncome');
  await income.fill(String(amount));
  await income.blur();
  await expect(page.locator('[data-result="grossCash"]')).toBeVisible();
}

test.describe('D1.2A live buttons, links, and form controls', () => {
  test('opts live calculator controls into institutional classes without wrapping the page', async ({ page }) => {
    await fillOntarioEmployment(page, 80000);

    await expect(page.locator('.fi-design')).toHaveCount(0);
    await expect(page.locator('#employmentIncome')).toHaveClass(/fi-input/);
    await expect(page.locator('.select-region')).toHaveClass(/fi-select/);
    await expect(page.locator('.export-button')).toHaveClass(/fi-button/);
    await expect(page.getByRole('button', { name: 'English' })).not.toHaveClass(/fi-button/);

    const exportButton = page.locator('.export-button');
    const box = await exportButton.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);

    const styles = await exportButton.evaluate((el) => {
      const computed = getComputedStyle(el);
      return {
        background: computed.backgroundColor,
        radius: computed.borderRadius,
        font: computed.fontFamily,
      };
    });
    expect(styles.background).toBe('rgb(16, 35, 49)');
    expect(styles.radius).toBe('4px');
    expect(styles.font).toMatch(/Inter/i);

    const selectedYear = page.locator('.year-button.active');
    await expect(selectedYear).toHaveClass(/fi-button/);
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

  test('keeps the Ontario $80,000 2025 calculator outputs unchanged', async ({ page }) => {
    await fillOntarioEmployment(page, 80000);

    await expect(page.locator('[data-result="grossCash"] dd')).toContainText(BEFORE_ONTARIO_80000.grossCash);
    await expect(page.locator('[data-result="federalTax"] dd')).toContainText(BEFORE_ONTARIO_80000.federalTax);
    await expect(page.locator('[data-result="provincialTax"] dd')).toContainText(BEFORE_ONTARIO_80000.provincialTax);
    await expect(page.locator('[data-result="incomeTax"] dd')).toContainText(BEFORE_ONTARIO_80000.incomeTax);
    await expect(page.locator('[data-result="cppContribution"] dd')).toContainText(BEFORE_ONTARIO_80000.cpp);
    await expect(page.locator('[data-result="eiPremium"] dd')).toContainText(BEFORE_ONTARIO_80000.ei);
    await expect(page.locator('[data-result="totalContributions"] dd')).toContainText(BEFORE_ONTARIO_80000.totalContributions);
    await expect(page.locator('[data-result="totalDeductions"] dd')).toContainText(BEFORE_ONTARIO_80000.totalDeductions);
    await expect(page.locator('[data-result="takeHome"] dd')).toContainText(BEFORE_ONTARIO_80000.takeHome);

    const body = await page.locator('.result-box').innerText();
    expect(body).toContain(BEFORE_ONTARIO_80000.cpp);
    expect(body).toContain(BEFORE_ONTARIO_80000.ei);
    expect(body).toContain(BEFORE_ONTARIO_80000.totalContributions);
  });

  test('treats a zero calculator income as a valid value', async ({ page }) => {
    await fillOntarioEmployment(page, 0);
    await expect(page.locator('#employmentIncome')).toHaveValue(/0/);
    await expect(page.locator('[data-result="grossCash"] dd')).toContainText('$0.00');
    await expect(page.locator('[data-result="takeHome"] dd')).toContainText('$0.00');
  });

  test('keeps simulator sliders, zero spending, and consent controls usable', async ({ page }) => {
    await page.goto('/#/simulator?skipOnboarding=1', { waitUntil: 'domcontentloaded' });
    await skipTourIfPresent(page);
    await expect(page.locator('.fi-design')).toHaveCount(0);

    await openPanel(page, 'Spending');
    const slider = page.locator('#spending-oldAgeSecurity');
    await expect(slider).toHaveClass(/fi-slider/);
    await slider.fill('0');
    await expect(slider).toHaveValue('0');

    await openPanel(page, 'Results');
    await expect(page.getByRole('button', { name: 'Reset Budget' })).toHaveClass(/fi-button/);
    await expect(page.getByRole('checkbox', { name: 'Auto-Balance Budget' })).toBeVisible();

    const selectedYear = page.locator('.year-button.active');
    const yearStyles = await selectedYear.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(yearStyles).toBe('rgb(16, 35, 49)');

    await page.getByRole('button', { name: 'Share Budget' }).click();
    const copyLink = page.getByRole('button', { name: 'Copy link to share' });
    await expect(copyLink).toBeVisible();
    const copyStyles = await copyLink.evaluate((el) => {
      const computed = getComputedStyle(el);
      return { color: computed.color, background: computed.backgroundColor };
    });
    expect(copyStyles.color).toBe('rgb(16, 35, 49)');
    expect(copyStyles.background).toBe('rgb(245, 242, 235)');
    await page.getByRole('button', { name: 'Close modal' }).click();

    await page.getByRole('button', { name: 'Reset Budget' }).click();
    await expect(page.getByRole('checkbox', { name: /Replace the current historical adjustments/i })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('supports keyboard focus, French labels, reduced motion, and 200% zoom', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fillOntarioEmployment(page, 80000);

    await page.locator('#employmentIncome').focus();
    await expect(page.locator('#employmentIncome')).toBeFocused();
    const outline = await page.locator('#employmentIncome').evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');

    await page.getByRole('button', { name: 'French' }).click();
    await expect(page.locator('#employmentIncome')).toHaveClass(/fi-input/);
    await expect(page.locator('.export-button')).toBeVisible();

    await page.evaluate(() => {
      document.documentElement.style.zoom = '2';
    });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(24);
  });
});
