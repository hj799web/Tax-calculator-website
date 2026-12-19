const { test, expect, openPanel, knownIssue } = require('./simulator');

test('Simulator panels render without exceptions or unexpected local request failures', async ({
  simulator: page, diagnostics, baseURL,
}) => {
  for (const [tab, content] of [
    ['Overview', 'Total Revenue'], ['Revenue', 'Personal Income Tax'],
    ['Spending', 'Main Categories'], ['Results', 'Budget Results'],
    ['Goals', 'Enable Budget Goals'], ['Presets', 'Balanced Budget'],
    ['Assumptions', 'GDP growth'], ['Projections', 'Multi-Year Projections'],
    ['Sentiment', 'Overall Sensitivity'], ['Analysis', 'Revenue Sources'],
    ['Export', 'Download as PDF'],
  ]) {
    await openPanel(page, tab);
    await expect(page.locator('.panel-body')).toContainText(content);
  }
  // External services vary by host/network. Preserve their messages in the report,
  // but gate on application exceptions and local requests. D1 has its own assertion.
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
