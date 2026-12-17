import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { useCalculatorStore } from '../store/calculator.js'
import { useYearStore } from '../store/year.js'
import { useTaxResults } from './taxResults.js'
import { useI18n } from '@/i18n'

// Standard PDF Helvetica supports French accents but not Intl's narrow no-break space.
const pdfText = (text) => text.replace(/\u202f/g, '\u00a0')
const sourceUrl = 'https://hj799web.github.io/Tax-calculator-website/'

const budgetSources = {
  '2022-2023': { label: 'publicAccounts2022', categoryYear: '2022' },
  '2023-2024': { label: 'budget2023', categoryYear: '2024' },
  '2025-26': { label: 'budget2025', categoryYear: '2025' },
}

export function usePdfGenerator(results = useTaxResults()) {
  const calculator = useCalculatorStore()
  const year = useYearStore()
  const { t } = useI18n()
  const { rows, incomeAndFiling, region, period, notes, formatCurrency, formatPercent } = results

  const exportToPDF = async () => {
    if (!calculator.provinceCode || calculator.hasInvalidAmounts) return false
    try {
      const doc = new jsPDF({ format: 'a4' })
      const margin = 16
      const width = doc.internal.pageSize.getWidth() - 2 * margin
      let y = margin
      const write = (text, size = 10, style = 'normal') => {
        doc.setFont('helvetica', style)
        doc.setFontSize(size)
        const lines = doc.splitTextToSize(pdfText(text), width)
        doc.text(lines, margin, y)
        y += lines.length * size * 0.41 + 2
      }

      write(t('result.pdf.title'), 18, 'bold')
      write(`${incomeAndFiling.value} · ${region.value} · ${period.value}`)
      for (const note of notes.value) write(note, 9)

      const tableOptions = {
        theme: 'grid',
        styles: { fontSize: 10, cellPadding: 2 },
        headStyles: { fillColor: [41, 128, 185] },
        margin: { top: margin, left: margin, right: margin, bottom: margin },
      }
      const description = t('result.pdf.description')
      const amount = t('federalBudget.table.amount')
      autoTable(doc, {
        ...tableOptions,
        startY: y + 2,
        head: [[description, t('result.pdf.amountCad', { amount }), t('result.pdf.shareOfGross')]],
        body: rows.value.map((row) => [row.label, row.formattedAmount, row.formattedShare].map(pdfText)),
      })

      // This dataset is independent of the selected income year and may be reused across tax years.
      const source = budgetSources[year.budgetYear]
      if (source) {
        const allocatedRows = calculator.sortedBudgetCategories.map((cat) => {
          const key = `federalBudget.categories.y${source.categoryYear}.${cat.key}`
          const name = t(key)
          return [
            name === key ? cat.name : name,
            formatCurrency(cat.allocatedAmount),
            formatPercent(cat.percentage / 100),
          ].map(pdfText)
        })
        autoTable(doc, {
          ...tableOptions,
          startY: doc.lastAutoTable.finalY + 8,
          head: [
            [{ content: t(`result.pdf.${source.label}`), colSpan: 3 }],
            [t('federalBudget.table.category'), t('result.pdf.amountCad', { amount }), t('result.pdf.shareOfAllocation')],
          ],
          body: allocatedRows,
        })
      }

      for (let page = 1; page <= doc.getNumberOfPages(); page += 1) {
        doc.setPage(page)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7)
        doc.text(t('result.pdf.source', { url: sourceUrl }), margin, doc.internal.pageSize.getHeight() - 7)
      }
      doc.save(t('result.pdf.fileName', { incomeYear: year.selectedTaxYear }))
      return true
    } catch (err) {
      console.error('Error generating calculator PDF:', err)
      return false
    }
  }

  return { exportToPDF }
}