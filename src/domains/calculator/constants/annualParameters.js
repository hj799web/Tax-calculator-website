// Annual CAD amounts and marginal rates in basis points. See dev-notes/tax-accuracy/annual-sources.md.
const annual = {
  2023: {
    bpa: 15000, floor: 13520, employment: 1368, medical: 2635,
    regionalBpa: { AB: 21003, BC: 11981, MB: 15000, NB: 12458, NL: 10382, NS: 11481, NT: 16593,
      NU: 17925, ON: 11865, PE: 12750, QC: 17183, SK: 17661, YT: 15000 },
    payroll: {
      exemption: 3500, pensionCeiling: 66600, cppRate: 0.0595, qppRate: 0.064,
      firstEnhancedRate: 0.01, secondCeiling: 66600, secondRate: 0,
      eiCeiling: 61500, eiRate: 0.0163, qcEiRate: 0.0127, qpipCeiling: 91000, qpipRate: 0.00494,
    },
    brackets: {
      FED: [[53359, 1500], [106717, 2050], [165430, 2600], [235675, 2900], [null, 3300]],
      AB: [[142292, 1000], [170751, 1200], [227668, 1300], [341502, 1400], [null, 1500]],
      BC: [[45654, 506], [91310, 770], [104835, 1050], [127299, 1229], [172602, 1470], [240716, 1680], [null, 2050]],
      MB: [[36842, 1080], [79625, 1275], [null, 1740]],
      NB: [[47715, 940], [95431, 1400], [176756, 1600], [null, 1950]],
      NL: [[41457, 870], [82913, 1450], [148027, 1580], [207239, 1780], [264750, 1980], [529500, 2080], [1059000, 2130], [null, 2180]],
      NT: [[48326, 590], [96655, 860], [157139, 1220], [null, 1405]],
      NS: [[29590, 879], [59180, 1495], [93000, 1667], [150000, 1750], [null, 2100]],
      NU: [[50877, 400], [101754, 700], [165429, 900], [null, 1150]],
      ON: [[49231, 505], [98463, 915], [150000, 1116], [220000, 1216], [null, 1316]],
      PE: [[31984, 980], [63969, 1380], [null, 1670]],
      QC: [[49275, 1400], [98540, 1900], [119910, 2400], [null, 2575]],
      SK: [[49720, 1050], [142058, 1250], [null, 1450]],
      YT: [[53359, 640], [106717, 900], [165430, 1090], [500000, 1280], [null, 1500]],
    },
  },
  2024: {
    bpa: 15705, floor: 14156, employment: 1433, medical: 2759,
    regionalBpa: { AB: 21885, BC: 12580, MB: 15780, NB: 13044, NL: 10818, NS: 11481, NT: 17373,
      NU: 18767, ON: 12399, PE: 13500, QC: 18056, SK: 18491, YT: 15705 },
    payroll: {
      exemption: 3500, pensionCeiling: 68500, cppRate: 0.0595, qppRate: 0.064,
      firstEnhancedRate: 0.01, secondCeiling: 73200, secondRate: 0.04,
      eiCeiling: 63200, eiRate: 0.0166, qcEiRate: 0.0132, qpipCeiling: 94000, qpipRate: 0.00494,
    },
    brackets: {
      FED: [[55867, 1500], [111733, 2050], [173205, 2600], [246752, 2900], [null, 3300]],
      AB: [[148269, 1000], [177922, 1200], [237230, 1300], [355845, 1400], [null, 1500]],
      BC: [[47937, 506], [95875, 770], [110076, 1050], [133664, 1229], [181232, 1470], [252752, 1680], [null, 2050]],
      MB: [[47000, 1080], [100000, 1275], [null, 1740]],
      NB: [[49958, 940], [99916, 1400], [185064, 1600], [null, 1950]],
      NL: [[43198, 870], [86395, 1450], [154244, 1580], [215943, 1780], [275870, 1980], [551739, 2080], [1103478, 2130], [null, 2180]],
      NT: [[50597, 590], [101198, 860], [164525, 1220], [null, 1405]],
      NS: [[29590, 879], [59180, 1495], [93000, 1667], [150000, 1750], [null, 2100]],
      NU: [[53268, 400], [106537, 700], [173205, 900], [null, 1150]],
      ON: [[51446, 505], [102894, 915], [150000, 1116], [220000, 1216], [null, 1316]],
      PE: [[32656, 965], [64313, 1363], [105000, 1665], [140000, 1800], [null, 1875]],
      QC: [[51780, 1400], [103545, 1900], [126000, 2400], [null, 2575]],
      SK: [[52057, 1050], [148734, 1250], [null, 1450]],
      YT: [[55867, 640], [111733, 900], [173205, 1090], [500000, 1280], [null, 1500]],
    },
  },
  2025: {
    bpa: 16129, floor: 14538, employment: 1471, medical: 2834,
    regionalBpa: { AB: 22323, BC: 12932, MB: 15780, NB: 13396, NL: 11067, NS: 11744, NT: 17842,
      NU: 19274, ON: 12747, PE: 14650, QC: 18571, SK: 19491, YT: 16129 },
    payroll: {
      exemption: 3500, pensionCeiling: 71300, cppRate: 0.0595, qppRate: 0.064,
      firstEnhancedRate: 0.01, secondCeiling: 81200, secondRate: 0.04,
      eiCeiling: 65700, eiRate: 0.0164, qcEiRate: 0.0131, qpipCeiling: 98000, qpipRate: 0.00494,
    },
    brackets: {
      FED: [[57375, 1450], [114750, 2050], [177882, 2600], [253414, 2900], [null, 3300]],
      AB: [[60000, 800], [151234, 1000], [181481, 1200], [241974, 1300], [362961, 1400], [null, 1500]],
      BC: [[49279, 506], [98560, 770], [113158, 1050], [137407, 1229], [186306, 1470], [259829, 1680], [null, 2050]],
      // The final MB428 applies the 2025 indexation freeze.
      MB: [[47000, 1080], [100000, 1275], [null, 1740]],
      NB: [[51306, 940], [102614, 1400], [190060, 1600], [null, 1950]],
      NL: [[44192, 870], [88382, 1450], [157792, 1580], [220910, 1780], [282214, 1980], [564429, 2080], [1128858, 2130], [null, 2180]],
      NT: [[51964, 590], [103930, 860], [168967, 1220], [null, 1405]],
      NS: [[30507, 879], [61015, 1495], [95883, 1667], [154650, 1750], [null, 2100]],
      NU: [[54707, 400], [109413, 700], [177881, 900], [null, 1150]],
      ON: [[52886, 505], [105775, 915], [150000, 1116], [220000, 1216], [null, 1316]],
      PE: [[33328, 950], [64656, 1347], [105000, 1660], [140000, 1762], [null, 1900]],
      QC: [[53255, 1400], [106495, 1900], [129590, 2400], [null, 2575]],
      SK: [[53463, 1050], [152750, 1250], [null, 1450]],
      YT: [[57375, 640], [114750, 900], [177882, 1090], [500000, 1280], [null, 1500]],
    },
  },
  2026: {
    bpa: 16452, floor: 14829, employment: 1501, medical: 2890,
    regionalBpa: { AB: 22769, BC: 13216, MB: 15780, NB: 13664, NL: 13094, NS: 11932, NT: 18198,
      NU: 19659, ON: 12989, PE: 15000, QC: 18952, SK: 20381, YT: 16452 },
    payroll: {
      exemption: 3500, pensionCeiling: 74600, cppRate: 0.0595, qppRate: 0.063,
      firstEnhancedRate: 0.01, secondCeiling: 85000, secondRate: 0.04,
      eiCeiling: 68900, eiRate: 0.0163, qcEiRate: 0.013, qpipCeiling: 103000, qpipRate: 0.0043,
    },
    brackets: {
      FED: [[58523, 1400], [117045, 2050], [181440, 2600], [258482, 2900], [null, 3300]],
      AB: [[61200, 800], [154259, 1000], [185111, 1200], [246813, 1300], [370220, 1400], [null, 1500]],
      BC: [[50363, 560], [100728, 770], [115648, 1050], [140430, 1229], [190405, 1470], [265545, 1680], [null, 2050]],
      // Manitoba's 2025 freeze continues in 2026.
      MB: [[47000, 1080], [100000, 1275], [null, 1740]],
      NB: [[52333, 940], [104666, 1400], [193861, 1600], [null, 1950]],
      NL: [[44678, 870], [89354, 1450], [159528, 1580], [223340, 1780], [285319, 1980], [570638, 2080], [1141275, 2130], [null, 2180]],
      NT: [[53003, 590], [106009, 860], [172346, 1220], [null, 1405]],
      NS: [[30995, 879], [61991, 1495], [97417, 1667], [157124, 1750], [null, 2100]],
      NU: [[55801, 400], [111602, 700], [181439, 900], [null, 1150]],
      ON: [[53891, 505], [107785, 915], [150000, 1116], [220000, 1216], [null, 1316]],
      PE: [[33928, 950], [65820, 1347], [106890, 1660], [142520, 1762], [200000, 1900], [null, 2000]],
      QC: [[54345, 1400], [108680, 1900], [132245, 2400], [null, 2575]],
      SK: [[54532, 1050], [155805, 1250], [null, 1450]],
      YT: [[58523, 640], [117045, 900], [181440, 1090], [500000, 1280], [null, 1500]],
    },
  },
};

const dollars = amount => Math.round(amount * 100) / 100;
const premiums = (rate, maxInsurableEarnings) => ({
  rate,
  maxInsurableEarnings,
  max: dollars(rate * maxInsurableEarnings),
});

function contributions(payroll, quebec) {
  const {
    exemption, pensionCeiling, cppRate, qppRate, firstEnhancedRate, secondCeiling, secondRate,
    eiCeiling, eiRate, qcEiRate, qpipCeiling, qpipRate,
  } = payroll;
  const rate = quebec ? qppRate : cppRate;
  return {
    pensionPlan: {
      base: {
        rate,
        firstEnhancedRate,
        [quebec ? 'mpe' : 'ympe']: pensionCeiling,
        ybe: exemption,
        max: dollars(rate * (pensionCeiling - exemption)),
      },
      add: {
        rate: secondRate,
        min: pensionCeiling,
        maxPensionableEarnings: secondCeiling,
        max: dollars(secondRate * (secondCeiling - pensionCeiling)),
      },
    },
    ei: premiums(quebec ? qcEiRate : eiRate, eiCeiling),
    ...(quebec ? { qpip: premiums(qpipRate, qpipCeiling) } : {}),
  };
}

const bands = rows => rows.map(([upTo, basisPoints]) => ({ upTo: upTo ?? Infinity, rate: basisPoints / 10000 }));

export const TAX_PARAMS_BY_YEAR = Object.fromEntries(Object.entries(annual).map(([year, data]) => {
  const { FED, ...regions } = data.brackets;
  return [year, {
    filingYear: String(Number(year) + 1),
    provisional: year === '2026',
    federalBrackets: bands(FED),
    provincialBrackets: Object.fromEntries(Object.entries(regions).map(([code, rows]) => [code, bands(rows)])),
    federalBasicPersonalAmount: data.bpa,
    provincialBasicPersonalAmounts: data.regionalBpa,
    bpaPhaseOut: { start: FED[2][0], end: FED[3][0], floor: data.floor },
    credits: { employmentAmount: data.employment, medicalExpensesThreshold: data.medical },
    contributions: { roc: contributions(data.payroll, false), qc: contributions(data.payroll, true) },
  }];
}));

export const SUPPORTED_TAX_YEARS = Object.freeze(Object.keys(TAX_PARAMS_BY_YEAR));

export function getTaxParams(taxYear) {
  if (!Object.hasOwn(TAX_PARAMS_BY_YEAR, taxYear)) throw new RangeError(`Unsupported income year: ${taxYear}`);
  return TAX_PARAMS_BY_YEAR[taxYear];
}

export function getProvincialBrackets(taxYear, provinceCode) {
  const { provincialBrackets } = getTaxParams(taxYear);
  if (!Object.hasOwn(provincialBrackets, provinceCode)) {
    throw new RangeError(`Unsupported province or territory: ${provinceCode}`);
  }
  return provincialBrackets[provinceCode];
}

export function getContributionsForProvince(taxYear, provinceCode) {
  getProvincialBrackets(taxYear, provinceCode); // Validate region before choosing a contribution plan.
  return getTaxParams(taxYear).contributions[provinceCode === 'QC' ? 'qc' : 'roc'];
}
