'use client'
import { useState, useMemo, useCallback } from 'react'
import { PDFDownloadLink } from '@react-pdf/renderer'
import styles from './index.module.css'
import Container from '@/components/frontend/layout/Container'
import { FileTextIcon } from '@/icons'
import StartHereBand from './StartHereBand'
import ScenarioGrid from './ScenarioGrid'
import ClosingCosts from './ClosingCosts'
import MonthlyExpenses from './MonthlyExpenses'
import InterestRateRisk from './InterestRateRisk'
import AmortizationSchedule from './AmortizationSchedule'
import MortgageReportPDF from './MortgageReportPDF'
import {
  amortizeByYear,
  buildScenarioSeeds,
  computeRiskCases,
  minDown,
  computeMonthlyTax,
  computeRatios,
  buildScenario,
  mergeCityDefaults,
} from './utils'
import type {
  CityKey, ServiceLevel, PropertyState, BuyerState, UIState,
  ScenarioInputs,
  Scenario,
  MonthlyExpenseState,
  CalculatorSettings,
  ScenarioSeed,
  ClosingCostReportData,
  MonthlyCostReportData,
  MortgageReportPropertyData,
} from './types'

type Props = {
  settings?: CalculatorSettings
}

function defaultScenarioInputs(price: number, seeds: ScenarioSeed[]): Record<string, ScenarioInputs> {
  const result: Record<string, ScenarioInputs> = {}
  for (const seed of seeds) {
    const down = seed.kind === 'minimum'
      ? minDown(price)
      : Math.round(price * (seed.pct ?? 10) / 100)
    result[seed.id] = { down, rate: seed.rate, term: seed.term, amort: seed.amort, freq: seed.freq }
  }
  return result
}

export default function Calculator({ settings }: Props) {
  const cities = useMemo(() => mergeCityDefaults(settings?.cities), [settings?.cities])
  const scenarioSeeds = useMemo(() => buildScenarioSeeds(settings), [settings])

  const [property, setProperty] = useState<PropertyState>(() => {
    const city = cities.stjohns

    return {
      purchasePrice: 500000,
      city: 'stjohns' as CityKey,
      serviceLevel: 'full' as ServiceLevel,
      assessedValue: 500000,
      millRate: city.mill.full,
      waterSewerAnnual: city.ws.full,
      syncAssessment: true,
    }
  })

  const [buyer, setBuyer] = useState<BuyerState>({
    buyerProfile: 'repeat',
    downPaymentSource: 'traditional',
    isNewBuild: false,
    showInvalid: true,
    annualIncome: 120000,
  })

  const [ui, setUI] = useState<UIState>({
    selectedId: 's1',
    closeType: 'house',
    monthlyType: 'house',
  })

  const [monthlyExpenses, setMonthlyExpenses] = useState<MonthlyExpenseState>({
    utilities: 185,
    propertyInsurance: 50,
    monthlyDebt: 0,
    condoFee: 0,
    phone: 50,
    cable: 20,
    internet: 80,
    otherMonthly: 0,
  })

  const [closingCostData, setClosingCostData] = useState<ClosingCostReportData | null>(null)

  const [scenarioInputs, setScenarioInputs] = useState<Record<string, ScenarioInputs>>(
    () => defaultScenarioInputs(500000, scenarioSeeds)
  )

  const handlePropertyChange = useCallback(<K extends keyof PropertyState>(key: K, value: PropertyState[K]) => {
    setProperty(prev => {
      const next = { ...prev, [key]: value }
      if (key === 'city' || key === 'serviceLevel') {
        const c = cities[next.city]
        if (c) {
          next.millRate = c.mill[next.serviceLevel] ?? 0
          next.waterSewerAnnual = c.ws[next.serviceLevel] ?? 0
        }
      }
      if (key === 'purchasePrice' && prev.syncAssessment) {
        next.assessedValue = value as number
      }
      return next
    })
  }, [cities])

  const handleBuyerChange = useCallback(<K extends keyof BuyerState>(key: K, value: BuyerState[K]) => {
    setBuyer(prev => ({ ...prev, [key]: value }))
  }, [])

  const handleScenarioInputsChange = useCallback((id: string, inputs: Partial<ScenarioInputs>) => {
    setScenarioInputs(prev => ({
      ...prev,
      [id]: { ...prev[id], ...inputs },
    }))
  }, [])

  const handleSelectChange = useCallback((id: string) => {
    setUI(prev => ({ ...prev, selectedId: id }))
  }, [])

  const monthlyTax = useMemo(
    () => computeMonthlyTax(property.assessedValue, property.millRate, property.waterSewerAnnual),
    [property.assessedValue, property.millRate, property.waterSewerAnnual],
  )

  const scenarios: Scenario[] = useMemo(() => {
    const all = scenarioSeeds.map(seed =>
      buildScenario(
        seed,
        scenarioInputs[seed.id] || defaultScenarioInputs(property.purchasePrice, scenarioSeeds)[seed.id],
        property.purchasePrice,
        buyer.buyerProfile === 'firstTime',
        buyer.isNewBuild,
        buyer.downPaymentSource,
      )
    )
    return buyer.showInvalid ? all : all.filter(s => !s.invalid)
  }, [
    scenarioSeeds,
    scenarioInputs,
    property.purchasePrice,
    buyer.buyerProfile,
    buyer.isNewBuild,
    buyer.downPaymentSource,
    buyer.showInvalid,
  ])

  // Ensure selectedId is valid
  const effectiveSelectedId = scenarios.some(s => s.id === ui.selectedId)
    ? ui.selectedId
    : scenarios[0]?.id ?? 's1'

  const selectedScenario = scenarios.find(s => s.id === effectiveSelectedId)
  const validSelectedScenario = selectedScenario && !selectedScenario.invalid ? selectedScenario : null

  const annualPropertyTax = monthlyTax * 12

  const monthlyCostData = useMemo<MonthlyCostReportData | null>(() => {
    if (!selectedScenario) return null

    const condoFees = ui.monthlyType === 'condo' ? monthlyExpenses.condoFee : 0

    return {
      mortgagePayment: selectedScenario.monthlyPayment,
      propertyTax: monthlyTax,
      utilities: monthlyExpenses.utilities,
      insurance: monthlyExpenses.propertyInsurance,
      condoFees,
      otherDebt: monthlyExpenses.monthlyDebt,
      phone: monthlyExpenses.phone,
      cable: monthlyExpenses.cable,
      internet: monthlyExpenses.internet,
      otherMonthly: monthlyExpenses.otherMonthly,
      total:
        selectedScenario.monthlyPayment +
        monthlyTax +
        monthlyExpenses.utilities +
        monthlyExpenses.propertyInsurance +
        monthlyExpenses.monthlyDebt +
        condoFees +
        monthlyExpenses.phone +
        monthlyExpenses.cable +
        monthlyExpenses.internet +
        monthlyExpenses.otherMonthly,
    }
  }, [selectedScenario, monthlyTax, monthlyExpenses, ui.monthlyType])

  const ratios = useMemo(() => {
    if (!selectedScenario) return null
    return computeRatios(
      selectedScenario.monthlyPayment,
      selectedScenario.stressPayment,
      buyer.annualIncome,
      monthlyTax,
      monthlyExpenses.utilities,
      ui.monthlyType === 'condo' ? monthlyExpenses.condoFee : 0,
      monthlyExpenses.monthlyDebt,
    )
  }, [selectedScenario, buyer.annualIncome, monthlyTax, monthlyExpenses, ui.monthlyType])

  const amortResult = useMemo(() => {
    if (!validSelectedScenario) return null
    return amortizeByYear(
      validSelectedScenario.total,
      validSelectedScenario.rate,
      validSelectedScenario.payment,
      validSelectedScenario.amort,
      validSelectedScenario.term,
      validSelectedScenario.freq,
    )
  }, [validSelectedScenario])

  const riskCases = useMemo(() => {
    if (!validSelectedScenario || !amortResult) return []
    const balance = amortResult.termTotals.balance
    const remYrs = Math.max(1, validSelectedScenario.amort - validSelectedScenario.term)
    return computeRiskCases(balance, validSelectedScenario.rate, remYrs, validSelectedScenario.freq)
  }, [validSelectedScenario, amortResult])

  const propertyReportData = useMemo<MortgageReportPropertyData>(() => {
    const serviceLabels: Record<ServiceLevel, string> = {
      full: 'Full service',
      partial: 'Partial service',
      none: 'No municipal service',
    }

    return {
      purchasePrice: property.purchasePrice,
      city: cities[property.city]?.label ?? property.city,
      serviceLevel: serviceLabels[property.serviceLevel],
      assessedValue: property.assessedValue,
      annualPropertyTax,
    }
  }, [
    property.purchasePrice,
    property.city,
    property.serviceLevel,
    property.assessedValue,
    annualPropertyTax,
    cities,
  ])

  const reportFileName = validSelectedScenario
    ? `mortgage-report-${validSelectedScenario.label.toLowerCase().replace(/\s+/g, '-')}.pdf`
    : 'mortgage-report.pdf'

  const reportDocument =
    validSelectedScenario && closingCostData && monthlyCostData && amortResult ? (
      <MortgageReportPDF
        property={propertyReportData}
        scenario={validSelectedScenario}
        closingCosts={closingCostData}
        monthlyCosts={monthlyCostData}
        ratios={ratios}
        riskCases={riskCases}
        amortResult={amortResult}
        generatedAt={new Date()}
        buyerProfile={buyer.buyerProfile}
        downPaymentSource={buyer.downPaymentSource}
        isNewBuild={buyer.isNewBuild}
        propertyType={ui.closeType}
      />
    ) : null

  return (
    <section className={styles.calculatorSection} id="calculator">
      <Container>
        <div className={styles.calculatorLayout}>
          <div className={styles.calculatorIntro}>
            <div>
              <p className={styles.sheetKicker}>Mortgage calculator</p>
              <h2>Build a clearer payment picture.</h2>
              <p>
                Compare down payments, insurance, closing costs, monthly expenses, and
                amortization in one readable worksheet.
              </p>
            </div>
            <div className={styles.reportActions}>
              {reportDocument ? (
                <PDFDownloadLink document={reportDocument} fileName={reportFileName}>
                  {({ loading }) => (
                    <button
                      aria-label="Download mortgage PDF"
                      className={styles.downloadReportBtn}
                      disabled={loading}
                      title="Download mortgage PDF"
                      type="button"
                    >
                      <FileTextIcon aria-hidden="true" size={16} />
                      <span className={styles.downloadReportText}>
                        {loading ? 'Preparing...' : 'Download report'}
                      </span>
                    </button>
                  )}
                </PDFDownloadLink>
              ) : (
                <button
                  aria-label="Download mortgage PDF unavailable"
                  className={styles.downloadReportBtn}
                  disabled
                  title="Select a valid scenario to download PDF"
                  type="button"
                >
                  <FileTextIcon aria-hidden="true" size={16} />
                  <span className={styles.downloadReportText}>Download report</span>
                </button>
              )}
            </div>
          </div>

          <StartHereBand
            property={property}
            buyer={buyer}
            cities={cities}
            onPropertyChange={handlePropertyChange}
            onBuyerChange={handleBuyerChange}
          />

          <div className={styles.calculatorMain}>
            <ScenarioGrid
              scenarios={scenarios}
              selectedId={effectiveSelectedId}
              price={property.purchasePrice}
              onSelect={handleSelectChange}
              onInputsChange={handleScenarioInputsChange}
            />
            <ClosingCosts
              scenarios={scenarios}
              selectedId={effectiveSelectedId}
              purchasePrice={property.purchasePrice}
              isNewBuild={buyer.isNewBuild}
              isFirstTimeBuyer={buyer.buyerProfile === 'firstTime'}
              closeType={ui.closeType}
              onCloseTypeChange={t => setUI(prev => ({ ...prev, closeType: t }))}
              onSelectChange={handleSelectChange}
              onCloseData={setClosingCostData}
            />
            <MonthlyExpenses
              scenarios={scenarios}
              selectedId={effectiveSelectedId}
              monthlyType={ui.monthlyType}
              monthlyTax={monthlyTax}
              expenses={monthlyExpenses}
              onExpensesChange={setMonthlyExpenses}
              onMonthlyTypeChange={t => setUI(prev => ({ ...prev, monthlyType: t }))}
              onSelectChange={handleSelectChange}
              annualIncome={buyer.annualIncome}
            />
            <InterestRateRisk
              scenarios={scenarios}
              selectedId={effectiveSelectedId}
              onSelectChange={handleSelectChange}
              amortResult={amortResult}
              riskCases={riskCases}
            />
            <AmortizationSchedule
              scenarios={scenarios}
              selectedId={effectiveSelectedId}
              onSelectChange={handleSelectChange}
              amortResult={amortResult}
            />
          </div>
        </div>
      </Container>
    </section>
  )
}
