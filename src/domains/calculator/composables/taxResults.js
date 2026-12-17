import { computed } from 'vue'
import { useCalculatorStore } from '../store/calculator.js'
import { useSalaryStore } from '../store/salary.js'
import { useYearStore } from '../store/year.js'
import { createTaxResultFormatters, createTaxResultRows } from '../utils/taxResults.js'
import { useI18n } from '@/i18n'

export function useTaxResults() {
  const calculator = useCalculatorStore()
  const year = useYearStore()
  const salary = useSalaryStore()
  const { t, locale } = useI18n()
  const isQuebec = computed(() => calculator.provinceCode === 'QC')
  const region = computed(() => calculator.provinceCode
    ? t(`calculator.regionSelector.options.${calculator.provinceCode}`)
    : '')

  const formatters = computed(() => createTaxResultFormatters(locale.value))
  const formatCurrency = (amount) => formatters.value.currency(amount)
  const formatPercent = (share) => formatters.value.percent(share)
  const rows = computed(() => createTaxResultRows(calculator, isQuebec.value).map((row) => ({
    ...row,
    label: t(`result.${row.key}`),
    formattedAmount: formatCurrency(row.amount),
    formattedShare: formatPercent(row.share),
  })))

  const incomeAndFiling = computed(() => t('taxYear.incomeAndFiling', {
    incomeYear: year.selectedTaxYear,
    filingYear: year.filingYear,
  }))
  const period = computed(() => {
    const key = salary.selectedSalaryRate.toLowerCase().replace('-', '')
    return t(`result.period.${key}`)
  })
  const quebecMedicalOmitted = computed(() => isQuebec.value && calculator.medicalExpenses > 0
    && calculator.regionalReturn?.medicalThreshold === null)
  const notes = computed(() => [
    t('result.notes.scope'),
    t('result.notes.exclusions'),
    ...(isQuebec.value ? [t('result.notes.quebec')] : []),
    ...(quebecMedicalOmitted.value ? [t('result.notes.quebecMedicalOmitted')] : []),
    ...(year.provisional ? [t('taxYear.provisional')] : []),
  ])

  return { rows, incomeAndFiling, region, period, notes, formatCurrency, formatPercent }
}
