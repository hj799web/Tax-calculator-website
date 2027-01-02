const { test, expect } = require('@playwright/test');

const VIEWPORTS = [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

async function expectNoOverflow(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBeFalsy();
}

test.describe('D2 institutional homepage', () => {
  test('preserves the explicit legacy calculator route and sends welcome.html to the homepage', async ({ page }) => {
    await page.goto('/#/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.calculator-container, #employmentIncome').first()).toBeVisible();

    await page.goto('/welcome.html', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/#\/welcome/);
    await expect(page.getByRole('heading', { level: 1, name: /Invisible Infrastructure of Everyday Life/i })).toBeVisible();
  });

  test('opens an accessible bilingual educational panel and keeps language after reload', async ({ page }) => {
    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('link', { name: 'Historical Evidence Explorer' })).toHaveCount(0);
    await expect(page.getByText('Public Sentiment')).toHaveCount(0);
    await expect(page.getByText('Earn Badges')).toHaveCount(0);
    await expect(page.locator('.site-footer')).toHaveCount(0);
    await expect(page.locator('.beta-button')).toHaveCount(0);

    const food = page.getByRole('button', { name: /Food safety/i });
    await food.focus();
    await page.keyboard.press('Enter');
    const panel = page.getByRole('dialog', { name: 'Food safety' });
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('Canadian Food Inspection Agency');
    await expect(panel).toContainText('A spending figure for this one service is not shown');
    await expect(panel).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect.poll(async () => page.evaluate(() => Boolean(document.activeElement?.closest('.homepage-panel')))).toBeTruthy();
    await page.keyboard.press('Tab');
    await expect.poll(async () => page.evaluate(() => Boolean(document.activeElement?.closest('.homepage-panel')))).toBeTruthy();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(food).toBeFocused();

    await page.getByRole('button', { name: 'French', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('vie quotidienne');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('vie quotidienne');
    await page.getByRole('button', { name: /Salubrité des aliments/i }).click();
    await expect(page.getByRole('dialog', { name: 'Salubrité des aliments' })).toContainText('Agence canadienne d’inspection des aliments');
  });

  test('moves skip-link focus to main content without leaving the welcome route', async ({ page }) => {
    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await page.locator('.homepage-skip').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#\/welcome/);
    await expect(page.locator('#homepage-main')).toBeFocused();
    await expect(page.getByRole('heading', { level: 1, name: /Invisible Infrastructure of Everyday Life/i })).toBeVisible();
  });

  test('shows clickable photograph attribution and licence links in both languages', async ({ page }) => {
    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    const caption = page.locator('.homepage-hero__figure figcaption');
    await expect(caption.getByRole('link', { name: 'Matt MacGillivray' })).toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:Front_facade_of_Union_Station_in_Toronto_Canada.jpg');
    await expect(caption.getByRole('link', { name: 'CC BY 2.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/2.0/');

    await page.getByRole('button', { name: 'French', exact: true }).click();
    await expect(caption).toContainText('Photographie de');
    await expect(caption.getByRole('link', { name: 'Matt MacGillivray' })).toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:Front_facade_of_Union_Station_in_Toronto_Canada.jpg');
    await expect(caption.getByRole('link', { name: 'CC BY 2.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/2.0/deed.fr');
  });

  test('links the available tools from the homepage', async ({ page }) => {
    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Calculate my taxes' }).click();
    await expect(page).toHaveURL(/#\/calculator$/);
    await expect(page.locator('#employmentIncome')).toBeVisible();

    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Simulate a federal budget' }).click();
    await expect(page).toHaveURL(/#\/simulator/);
  });

  test('opens the institutional homepage from the bare website address', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/#\/welcome$/);
    await expect(page.getByRole('heading', { level: 1, name: /Invisible Infrastructure of Everyday Life/i })).toBeVisible();
    await expect(page.locator('#employmentIncome')).toHaveCount(0);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.homepage-hero__photo')).toBeVisible();
  });

  test('preserves calculator query links and browser navigation', async ({ page }) => {
    await page.goto('/#/?legacy=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#employmentIncome')).toBeVisible();
    await expect(page).toHaveURL(/#\/\?legacy=1$/);

    await page.goto('/?utm_source=homescreen&utm_campaign=quick_calc', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#employmentIncome')).toBeVisible();
    expect(new URL(page.url()).searchParams.get('utm_campaign')).toBe('quick_calc');

    await page.goto('/#/calculator?legacy=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#employmentIncome')).toBeVisible();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/#\/calculator\?legacy=1$/);
    await expect(page.locator('#employmentIncome')).toBeVisible();

    await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Calculate my taxes' }).click();
    await expect(page.locator('#employmentIncome')).toBeVisible();
    await page.goBack();
    await expect(page.locator('.homepage-hero__photo')).toBeVisible();
    await page.goForward();
    await expect(page.locator('#employmentIncome')).toBeVisible();
  });

  for (const viewport of VIEWPORTS) {
    for (const language of ['en', 'fr']) {
      test(`renders ${language} at ${viewport.width}px without overflow`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.addInitScript((code) => {
          window.localStorage.setItem('locale', code);
        }, language);
        await page.goto('/#/welcome', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('.welcome-page')).toBeVisible();
        await expect(page.locator('.homepage-hero__photo')).toBeVisible();
        const loaded = await page.locator('.homepage-hero__photo').evaluate((img) => img.complete && img.naturalWidth > 0);
        expect(loaded).toBeTruthy();
        await expectNoOverflow(page);
      });
    }
  }
});
