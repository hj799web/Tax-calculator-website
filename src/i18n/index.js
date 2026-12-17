/* eslint-disable */
// Lightweight i18n utility without external dependency
import { ref } from 'vue'
import en from './en.json'
import fr from './fr.json'

const overrides = 
{
  'en': {
    'projectionsPanel': {
      'title': 'Multi-Year Fiscal Projections',
      'planningControls': 'Planning Controls',
      'programSpendingBoost': 'Program spending boost (%)',
      'programSpendingBoostTooltip': 'Applies a one-time level change to program spending in the base year (and carried forward).',
      'speedUpSpendingGrowth': 'Speed up spending growth (pp)',
      'speedUpSpendingGrowthTooltip': 'Adds or subtracts percentage points to the annual growth rate applied to all categories.',
      'charts': {
        'deficitChartTitle': 'Deficit: Historical + Projections',
        'deficitChartAria': 'Historical and projected deficit line chart',
        'debtGdpChartTitle': 'Debt-to-GDP: Historical + Projections (%)',
        'debtGdpChartAria': 'Historical and projected debt-to-GDP line chart'
      }
    },
    'how': {
      'footer': {
        'updated': 'This documentation was last updated: May 2025',
        'contact': 'For questions or feedback, please contact:',
        'back': 'Back to Calculator'
      },
      'sections': {
        'taxProcess': {
          'steps': {
            'apply': {
              'items': {
                'rrsp': 'RRSP deductions',
                'bpa': 'Basic personal amounts',
                'dependents': 'Deductions for enhanced CPP or QPP contributions',
                'childCredits': 'Credit for eligible medical expenses',
                'dividendCredits': 'Dividend tax credits'
              }
            },
            'federal': {
              'items': {
                'determineTaxable': 'Determine taxable income',
                'applyRates': 'Apply federal tax rates by bracket',
                'subtractCredits': 'Subtract applicable federal credits'
              }
            },
            'provincial': {
              'items': {
                'applyRates': 'Apply provincial or territorial tax rates',
                'subtractCredits': 'Subtract applicable provincial credits'
              }
            },
            'payroll': {
              'items': {
                'cppqpp': 'CPP or QPP: apply the annual exemption, rates and ceilings to eligible earnings',
                'ei': 'EI and, in Québec, QPIP: apply the annual rates and insurable earnings ceilings'
              }
            },
            'net': {
              'items': {
                'subtractTotal': 'Subtract estimated income taxes and mandatory contributions from gross cash income'
              }
            }
          }
        },
        'income': {
          'body': 'Different income types follow different Canadian tax rules.',
          'employment': {
            'items': {
              'taxed': 'Taxed at regular rates',
              'cppEi': 'Subject to CPP or QPP and EI premiums'
            }
          },
          'self': {
            'items': {
              'taxed': 'Taxed at regular rates',
              'bothCpp': 'Subject to both employer and employee portions of CPP or QPP',
              'noEi': 'Not subject to EI premiums unless opted in'
            }
          },
          'gains': {
            'items': {
              'halfTaxable': '50% of capital gains are taxable',
              'dateTreatment': 'The calculator uses the same inclusion rate for ordinary gains regardless of sale date'
            }
          },
          'dividends': {
            'items': {
              'eligible': 'Eligible dividends are grossed up by 38% with a 15.02% federal credit',
              'ineligible': 'Ineligible dividends are grossed up by 15% with a 9% federal credit'
            }
          },
          'rrsp': {
            'items': {
              'reduces': 'Claimed RRSP deductions reduce net income, subject to your available deduction room'
            }
          }
        },
        'spendingViz': {
          'body': 'See how federal spending allocates every tax dollar.',
          'federal': {
            'body': 'Federal spending includes:',
            'items': {
              'health': 'Healthcare',
              'seniors': 'Support for seniors',
              'families': 'Children and families',
              'indigenous': 'Indigenous services',
              'ei': 'Employment Insurance and benefits',
              'defense': 'Defense and public safety',
              'debtService': 'Debt servicing',
              'publicDebt': 'Public debt charges',
              'operations': 'Government operations',
              'other': 'Other categories'
            }
          },
          'visualization': {
            'body': 'Switch between data views:',
            'items': {
              'y2023': '2022-2023 historical (Public Accounts)',
              'y2024': '2023-2024 proposed (Budget 2024)',
              'y2026': '2025-2026 projected estimates'
            }
          },
          'personal': {
            'body': 'Personal tax allocation shows the share of your contribution.'
          }
        },
        'benefits': {
          'accuracy': {
            'items': {
              'upToDate': 'Up-to-date tax brackets nationwide',
              'incomeTypes': 'Handles multiple income types',
              'credits': 'Includes core deductions and credits'
            }
          },
          'planning': {
            'items': {
              'rate': 'Surface your effective tax rate',
              'periods': 'Support for annual to hourly inputs',
              'rrsp': 'Visualise RRSP contribution impact'
            }
          },
          'transparency': {
            'items': {
              'allocation': 'Show where tax dollars go',
              'priorities': 'Highlight spending priorities',
              'connection': 'Connect taxes to public services'
            }
          },
          'education': {
            'items': {
              'literacy': 'Improve financial literacy',
              'demystify': 'Demystify the tax system',
              'decisions': 'Support informed decisions'
            }
          },
          'accessibility': {
            'items': {
              'free': 'Free to use',
              'noReg': 'No registration required',
              'mobile': 'Mobile friendly',
              'export': 'Exportable PDF results'
            }
          }
        },
        'tech': {
          'items': {
            'frontend': 'Frontend framework: Vue.js',
            'state': 'State management: Pinia',
            'viz': 'Visualisation: Chart.js',
            'styling': 'Responsive CSS styling',
            'validation': 'Form validation utilities',
            'export': 'PDF export support',
            'realtime': 'Real-time calculation engine',
            'controls': 'Custom interactive controls',
            'tooltips': 'Contextual tooltips',
            'autobalance': 'Auto balance algorithms'
          }
        },
        'data': {
          'body': 'Based on trusted Canadian fiscal data.',
          'items': {
            'rates': 'Tax rates and brackets: CRA and provincial agencies',
            'publicAccounts': 'Budget allocation: Public Accounts of Canada',
            'budget2024': 'Budget 2024 documentation'
          },
          'note': 'Educational only; consult a professional for advice.'
        },
        'simulator': {
          'body': 'Explore fiscal trade-offs with the Budget Simulator.',
          'features': {
            'items': {
              'controls': 'Interactive spending controls',
              'realtime': 'Real-time deficit or surplus updates',
              'viz': 'Visual budget impact charts',
              'autobalance': 'Auto-balance revenue option',
              'tooltips': 'Detailed tooltips per control'
            }
          },
          'mainCats': {
            'items': {
              'social': 'Social programs',
              'economic': 'Economic development',
              'security': 'Defense and security',
              'environment': 'Environmental protection',
              'international': 'International affairs'
            }
          },
          'howTo': {
            'items': {
              'adjust': 'Adjust sliders for each category',
              'monitor': 'Watch totals update instantly',
              'autobalance': 'Use auto balance to steady budgets',
              'details': 'Open info icons for context',
              'export': 'Export or share your plan'
            }
          },
          'results': {
            'items': {
              'totalRevenue': 'Total revenue: sum of all sources',
              'totalSpending': 'Total spending: combined outlays',
              'surplusDeficit': 'Surplus or deficit indicator',
              'debtToGdp': 'Debt-to-GDP ratio signal',
              'categoryImpacts': 'Category impacts: change per program'
            }
          },
          'tips': {
            'items': {
              'startSmall': 'Start with small adjustments',
              'autoBalance': 'Use auto balance for discipline',
              'watchDeficit': 'Watch deficit warnings',
              'interconnected': 'Remember categories interact',
              'reviewTooltips': 'Review tooltips for deeper context'
            }
          },
          'taxCalc': {
            'title': 'Understanding tax calculations',
            'body': 'Simplified effective rates show overall revenue change rather than exact filings.'
          },
          'personal': {
            'title': 'Personal income tax',
            'items': {
              'method': 'Average effective rates replace brackets',
              'baseRate': 'Base rate 21% (2024)',
              'baseAmount': 'Revenue change: $10B per point',
              'totalRevenue': 'Total revenue: $210B',
              'range': 'Slider range 0% to 50%',
              'credits': 'Credits and deferrals adjustable'
            }
          },
          'corporate': {
            'title': 'Corporate income tax',
            'items': {
              'method': 'Simplified rate structure',
              'baseRate': 'Base rate 15% (2024)',
              'baseAmount': 'Revenue change: $5.33B per point',
              'totalRevenue': 'Total revenue: $80B',
              'range': 'Slider range 0% to 40%',
              'expenditures': 'Corporate tax expenditures adjustable'
            }
          },
          'taxExpenditures': {
            'title': 'Tax expenditures and credits',
            'personal': {
              'title': 'Personal tax credits',
              'items': {
                'baseAmount': 'Base amount $120B gross',
                'netAmount': 'Net amount $102B after interactions',
                'impact': 'Adjust to impact personal income tax revenue'
              }
            },
            'corporate': {
              'title': 'Corporate tax expenditures',
              'items': {
                'baseAmount': 'Base amount $25B gross',
                'netAmount': 'Net amount $23.75B after interactions',
                'impact': 'Adjust to impact corporate income tax revenue'
              }
            }
          },
          'summary': 'A simplified model that emphasises overall fiscal impact rather than individual filings.'
        }
      },
      'faq': {
        'a1': 'Estimates are close but simplified and will not cover every situation.',
        'a2': 'All calculations stay in your browser; nothing is stored.',
        'a3': 'The calculator uses the rules for the selected income year, from 2023 to 2026. The 2026 estimate uses published annual rules; some return details are not yet final.',
        'a4': 'Designed for personal taxes, not business filings.',
        'a5': 'Spending data comes from Public Accounts and Budget 2024 documents.',
        'a6': 'Includes major credits but not every possible credit.',
        'a7': 'Shows how spending changes affect deficit, surplus, and debt-to-GDP.',
        'a8': 'Auto-balance adjusts revenue to keep the budget even.',
        'a9': 'Export your budget as a PDF with allocations and impacts.',
        'a10': 'Impact calculations are simplified; real-world interactions may differ.',
        'a11': 'Tooltips explain each category with spending levels and program notes.'
      }
    },
    'tour': {
      'steps': {
        'moreMobile': {
          'title': 'More',
          'body': 'On mobile the extra tabs live under More.'
        },
        'exportOptions': {
          'title': 'Export options',
          'body': 'Enable Include Full Breakdown then download the PDF.'
        },
        'spendingTaxExp': {
          'title': 'Tax expenditures',
          'body': 'Credits and deductions that reduce revenue.'
        },
        'spendingReset': {
          'title': 'Reset controls',
          'body': 'Each tile has a reset to baseline button.'
        },
        'resultsDeficit': {
          'title': 'Warnings',
          'body': 'Large deficits trigger a warning banner.'
        },
        'resultsDownload': {
          'title': 'Download',
          'body': 'Save charts using the download button.'
        }
      }
    },
    'simulator': {
      'yearSelector': {
        'aria': 'Fiscal year selector',
        'labels': {
          'y2024': '2023-2024'
        }
      }
    }
  },
  'fr': {
    'projectionsPanel': {
      'title': 'Projections financières pluriannuelles',
      'planningControls': 'Contrôles de planification',
      'programSpendingBoost': 'Hausse des dépenses de programmes (%)',
      'programSpendingBoostTooltip': "Applique un ajustement ponctuel du niveau des dépenses de programmes pour l'année de base (et reporté).",
      'speedUpSpendingGrowth': "Accélérer la croissance des dépenses (pp)",
      'speedUpSpendingGrowthTooltip': "Ajoute ou soustrait des points de pourcentage au taux de croissance annuel appliqué à toutes les catégories.",
      'charts': {
        'deficitChartTitle': 'Déficit : historique + projections',
        'deficitChartAria': 'Graphique des déficits historiques et projetés',
        'debtGdpChartTitle': 'Dette/PIB : historique + projections (%)',
        'debtGdpChartAria': 'Graphique de la dette par rapport au PIB (historique et projections)'
      }
    },
    'simulator': {
      'yearSelector': {
        'aria': 'SÃ©lecteur dâ€™exercice fiscal',
        'labels': {
          'y2024': '2023-2024'
        }
      }
    }
  }
}


function deepMerge(target, source) {
  if (!source) return target
  for (const key of Object.keys(source)) {
    const srcValue = source[key]
    const tgtValue = target[key]
    if (srcValue && typeof srcValue === 'object' && !Array.isArray(srcValue)) {
      target[key] = deepMerge(tgtValue && typeof tgtValue === 'object' ? tgtValue : {}, srcValue)
    } else {
      target[key] = srcValue
    }
  }
  return target
}

const messages = { en: deepMerge(en, overrides.en), fr: deepMerge(fr, overrides.fr) }

const CATEGORY_KEY_ALIASES = {
  spending: {
    healthcare: 'healthcareCht',
    seniors: 'supportForSeniors',
    childrenFamilies: 'childrenAndFamilies',
    loansInvestments: 'loansInvestmentsAdvances'
  },
  'spending.subcategories': {
    governmentBuildings: 'governmentBuildingsAndProperties',
    researchInnovation: 'researchAndInnovation',
    digitalGovernment: 'digitalGovernmentAndItInfrastructure',
    federalEmployeeSalaries: 'federalEmployeeSalariesAndBenefits',
    legalJusticeSystem: 'legalAndJusticeSystem',
    indigenousServicesOps: 'indigenousServicesOperationalExpenses',
    culturalHeritage: 'culturalAndHeritagePrograms',
    scientificResearch: 'scientificResearchDevelopment',
    diplomaticRepresentation: 'diplomaticAndInternationalRepresentation',
    publicSafetyEmergency: 'publicSafetyAndEmergencyPreparedness'
  },
  taxExpenditures: {
    personalTaxCredits: 'personalIncomeTaxCredits',
    corporateTaxExpenditures: 'corporateTaxExpenditures',
    gstExpenditures: 'gstHstExpenditures',
    taxDeferrals: 'deferralsRrspRppTfsa'
  },
  revenue: {
    gst: 'gstHst'
  }
}


function resolveLocale() {
  if (typeof window === 'undefined') return 'en'
  try {
    const stored = window.localStorage.getItem('locale')
    if (stored && messages[stored]) return stored
  } catch (err) {
    // ignore storage errors
  }
  const browser = typeof navigator !== 'undefined' && navigator.language
    ? navigator.language.split('-')[0]
    : 'en'
  return messages[browser] ? browser : 'en'
}

const locale = ref(resolveLocale())

function setLocale(next) {
  if (messages[next]) {
    locale.value = next
    try {
      window.localStorage.setItem('locale', next)
    } catch (err) {
      // ignore storage errors
    }
  }
}

function get(obj, path) {
  return path.split('.').reduce((acc, key) => (acc && acc[key] != null ? acc[key] : undefined), obj)
}

function format(str, params) {
  if (!params || typeof str !== 'string') return str
  return str.replace(/\{(\w+)\}/g, (_, key) => (key in params ? String(params[key]) : `{${key}}`))
}

function translate(key, params) {
  const current = get(messages[locale.value] || {}, key)
  if (Array.isArray(current)) {
    return current.map(item => (typeof item === 'string' ? format(item, params) : item))
  }
  if (typeof current === 'string') return format(current, params)
  const fallback = get(messages.en || {}, key)
  if (Array.isArray(fallback)) {
    return fallback.map(item => (typeof item === 'string' ? format(item, params) : item))
  }
  if (typeof fallback === 'string') return format(fallback, params)
  return key
}

// Available locales configuration
const locales = [
  { code: 'en', labelKey: 'home.language.english', flag: 'ðŸ‡ºðŸ‡¸' },
  { code: 'fr', labelKey: 'home.language.french', flag: 'ðŸ‡«ðŸ‡·' }
]

export function useI18n() {
  const t = (key, params) => translate(key, params)
  const currentLocale = locale
  return { t, locale, currentLocale, setLocale, locales }
}

// Helper function to get category name translation
export function getCategoryName(categoryId, categoryType = 'spending') {
  const resolvedId = CATEGORY_KEY_ALIASES[categoryType]?.[categoryId] || categoryId
  const key = `simulator.categories.${categoryType}.${resolvedId}`
  const translated = translate(key)
  // If not found, translate returns the original key. Treat that as missing.
  return translated === key ? '' : translated
}

export function getCategoryDescription(categoryId, categoryType = 'spending') {
  const resolvedId = CATEGORY_KEY_ALIASES[categoryType]?.[categoryId] || categoryId
  const key = `simulator.categoryDescriptions.${categoryType}.${resolvedId}`
  const translated = translate(key)
  return translated === key ? '' : translated
}

export default {
  install(app) {
    const translateFn = (key, params) => translate(key, params)
    app.config.globalProperties.$t = translateFn
    app.config.globalProperties.t = translateFn
    app.provide('i18n-locale', locale)
    app.provide('t', translateFn)
  },
  useI18n,
  locale,
  setLocale
}

