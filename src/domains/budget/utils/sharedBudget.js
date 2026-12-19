// src/utils/sharedBudget.js
// Utility to parse and apply shared budget settings from URL

import { handleError } from '@/utils/errorHandler.js';

// Keep full precision for the recipient; only the UI rounds CAD billions.
export function sharedBudgetQuery(store) {
  const query = {
    revenue: store.totalRevenue,
    spending: store.totalSpending,
    surplus: store.surplus,
    debt: store.debtToGdpRatio,
  };
  for (const [id, source] of Object.entries(store.revenueSources)) {
    query[`r_${id}`] = source.rate;
  }
  for (const category of Object.values(store.spendingCategories)) {
    const items = category.isGroup ? Object.values(category.children) : [category];
    for (const item of items) query[`s_${item.id}`] = item.adjustmentFactor;
  }
  for (const [id, expenditure] of Object.entries(store.taxExpenditures)) {
    query[`t_${id}`] = expenditure.adjustmentFactor;
  }
  return query;
}

/**
 * Parse budget, badge, and sentiment data from a shared budget URL or route query.
 * @param {Object|URLSearchParams} query - Either URLSearchParams or a route query object
 * @returns {Object}
 */
export function parseSharedBudgetParams(query) {
  // Handle both URLSearchParams and plain objects (route.query)
  const getValue = (key) => {
    if (query instanceof URLSearchParams) {
      return query.get(key);
    } else {
      return query[key];
    }
  };
  
  const hasKey = (key) => {
    if (query instanceof URLSearchParams) {
      return query.has(key);
    } else {
      return key in query && query[key] != null;
    }
  };
  
  const getEntries = () => {
    if (query instanceof URLSearchParams) {
      return Array.from(query.entries());
    } else {
      return Object.entries(query);
    }
  };

  try {
    // Parse main budget values
    const surplus = Number(getValue('surplus') || 0);
    const revenue = Number(getValue('revenue') || 0);
    const debt = Number(getValue('debt') || 0);

    const sliders = prefix => Object.fromEntries(getEntries()
      .filter(([key, value]) => key.startsWith(prefix) && typeof value === 'string' && value.trim() && Number.isFinite(Number(value)))
      .map(([key, value]) => [key.slice(prefix.length), Number(value)]));

    // Parse badges (just names)
    let badges = [];
    if (hasKey('badges')) {
      badges = getValue('badges').split(',').filter(Boolean);
    }

    // Parse sentiment segments
    const parseSegments = (prefix) => {
      const result = [];
      let i = 0;
      while (hasKey(`${prefix}${i}_name`) && hasKey(`${prefix}${i}_score`)) {
        result.push({
          name: getValue(`${prefix}${i}_name`),
          score: Number(getValue(`${prefix}${i}_score`))
        });
        i++;
      }
      return result;
    };
    const positiveSegments = parseSegments('pos');
    const negativeSegments = parseSegments('neg');

    // Parse party budget metadata
    const title = getValue('title') || '';
    const description = getValue('description') || '';
    const partyId = getValue('partyId') || null;
    const partyColor = getValue('partyColor') || '';
    
    // Parse highlights
    let highlights = [];
    if (hasKey('highlights')) {
      highlights = getValue('highlights').split('|').filter(Boolean);
    }
    
    return {
      surplus,
      revenue,
      spending: hasKey('spending') ? Number(getValue('spending')) : revenue - surplus,
      debt,
      revenueSources: sliders('r_'),
      spendingCategories: sliders('s_'),
      taxExpenditures: sliders('t_'),
      badges,
      positiveSegments,
      negativeSegments,
      // Party budget specific fields
      title,
      description,
      partyId,
      partyColor,
      highlights
    };
  } catch (error) {
    handleError(error, (msg) => alert(msg));
    return {};
  }
}

/**
 * Apply shared budget settings to the store.
 * @param {Object} sharedData
 * @param {Object} budgetStore
 */
export async function applySharedBudgetToStore(sharedData, budgetStore) {
  try {
    // Reuse saved-budget validation. Never apply totals, fixed costs or limits from a URL.
    const factors = items => Object.fromEntries(Object.entries(items || {})
      .map(([id, adjustmentFactor]) => [id, { adjustmentFactor }]));
    const spendingCategories = factors(sharedData.spendingCategories);
    for (const [id, category] of Object.entries(budgetStore.spendingCategories)) {
      if (!category.isGroup) continue;
      const children = {};
      for (const key of Object.keys(category.children)) children[key] = spendingCategories[key];
      spendingCategories[id] = { children };
    }
    budgetStore.restoreFromSavedState({
      revenueSources: Object.fromEntries(Object.entries(sharedData.revenueSources || {})
        .map(([id, rate]) => [id, { rate }])),
      spendingCategories,
      taxExpenditures: factors(sharedData.taxExpenditures),
    });
  } catch (error) {
    handleError(error, (msg) => alert(msg));
  }
}
