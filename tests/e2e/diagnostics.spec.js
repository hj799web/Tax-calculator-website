const { test, expect, openPanel, knownIssue } = require('./simulator');

test('Simulator panels render without exceptions or unexpected local request failures', async ({
  simulator: page, diagnostics, baseURL,
}) => {
  for (const [tab, content] of [
    ['Overview', 'Total Revenue'], ['Revenue', 'Personal Income Tax'],
    ['Spending', 'Major transfers to persons'], ['Results', 'Budget Results'],
    ['Goals', 'Enable Budget Goals'], ['Presets', 'Educational scenarios'],
    ['Assumptions', 'Published economic assumptions'], ['Projections', 'Published forecast'],
    ['Sentiment', 'temporarily disabled'], ['Analysis', 'Revenue Sources'],
    ['Export', 'Download as PDF'],
  ]) {
    await openPanel(page, tab);
    await expect(page.locator('.panel-body')).toContainText(content);
  }
  const unexpected = [...diagnostics].filter(entry =>
    /^(exception:|error: \[App Error\])/.test(entry) ||
    (entry.includes(`: ${baseURL}/`) && !/\/js\/(app|vendors)\.js$/.test(entry))
  );
  expect(unexpected).toEqual([]);
});

test('D1: critical script preloads resolve on the development server', async ({ simulator: page, diagnostics }) => {
  await expect(page.locator('.kpi-header')).toBeVisible();
  const missing = [...diagnostics].filter(entry => /^HTTP 404: .*\/js\/(app|vendors)\.js$/.test(entry));
  knownIssue('D1');
  expect(missing).toEqual([]);
});
