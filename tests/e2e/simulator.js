const { test: base, expect } = require('@playwright/test');

const test = base.extend({
  simulator: async ({ page, baseURL }, use) => {
    if (new URL(baseURL).hostname !== '127.0.0.1') {
      throw new Error('Simulator regression tests require the local Vue server');
    }
    await page.goto('/#/simulator', { waitUntil: 'domcontentloaded' });
    await page.getByRole('dialog', { name: 'Pick a Tour' })
      .getByRole('button', { name: 'Skip for now' }).click();
    await use(page);
  },
});

async function openPanel(page, name) {
  const tab = page.getByRole('tab', { name, exact: true });
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
}

function knownIssue(id) {
  if (!process.env.STRICT_SIMULATOR) test.fail(true, id);
}

module.exports = { test, expect, openPanel, knownIssue };
