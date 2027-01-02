const { test: base, expect } = require('@playwright/test');

const test = base.extend({
  diagnostics: [async ({ page }, use, testInfo) => {
    const entries = new Set();
    const record = (type, message) => entries.add(`${type}: ${message.split('\n')[0]}`);
    page.on('console', message => {
      if (['warning', 'error'].includes(message.type())) record(message.type(), message.text());
    });
    page.on('pageerror', error => record('exception', error.message));
    page.on('response', response => {
      if (response.status() >= 400) record(`HTTP ${response.status()}`, response.url());
    });
    page.on('requestfailed', request => record(request.failure().errorText, request.url()));
    page.on('websocket', socket => socket.on('socketerror', error => {
      record('socket', `${socket.url()} ${error}`);
    }));
    await use(entries);
    await testInfo.attach('Browser diagnostics', {
      body: [...entries].join('\n'), contentType: 'text/plain',
    });
  }, { auto: true }],
  simulator: async ({ page, baseURL }, use) => {
    if (new URL(baseURL).hostname !== '127.0.0.1') {
      throw new Error('Simulator regression tests require the local Vue server');
    }
    await page.goto('/#/simulator', { waitUntil: 'domcontentloaded' });
    const tour = page.getByRole('dialog', { name: 'Pick a Tour' });
    if (await tour.isVisible().catch(() => false)) {
      await tour.getByRole('button', { name: 'Skip for now' }).click();
    }
    await use(page);
  },
});

async function openPanel(page, name) {
  const tab = page.getByRole('tab', { name, exact: true });
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
}

async function confirmBudgetReset(page) {
  const consent = page.getByRole('checkbox', { name: 'Replace the current historical adjustments and any preserved legacy save' });
  if (await consent.isVisible().catch(() => false)) {
    await consent.check();
    await page.getByRole('button', { name: 'Confirm reset' }).click();
  }
}

function knownIssue(id) {
  test.info().annotations.push({ type: 'issue', description: id });
  if (!process.env.STRICT_SIMULATOR) test.fail(true, id);
}

module.exports = { test, expect, openPanel, confirmBudgetReset, knownIssue };
