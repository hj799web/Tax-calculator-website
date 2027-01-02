const { test, expect } = require('@playwright/test');

test('Budget Simulator opens and provides usable revenue and spending controls', async ({ page }) => {
  await page.goto('/#/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('navigation').getByRole('link', { name: /Budget Simulator/i }).click();
  await expect(page).toHaveURL(/#\/simulator(?:\?|$)/);
  await expect(page.getByRole('heading', { level: 1, name: /Budget Simulator/i })).toBeVisible();

  const tour = page.getByRole('dialog', { name: 'Pick a Tour' });
  if (await tour.isVisible().catch(() => false)) {
    await tour.getByRole('button', { name: 'Skip for now' }).click();
    await expect(tour).toBeHidden();
  }

  const controls = [
    ['Revenue', page.locator('.revenue-tile').filter({ hasText: 'Personal Income Tax' }).getByRole('slider')],
    ['Spending', page.locator('#spending-oldAgeSecurity')],
  ];
  for (const [name, slider] of controls) {
    const tab = page.getByRole('tab', { name, exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    await expect(slider).toHaveRole('slider');
    await expect(slider).toBeVisible();
    await expect(slider).toBeEnabled();
    // Check pointer access and keyboard tab order without changing budget values.
    await slider.click({ trial: true });
    await slider.press('Shift+Tab');
    await expect(slider).not.toBeFocused();
    await page.keyboard.press('Tab');
    await expect(slider).toBeFocused();
  }
});
