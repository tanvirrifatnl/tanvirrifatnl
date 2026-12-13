import type {
  Frequency, ScenarioSeed, Scenario, ScenarioInputs, CityKey, CityData, DownPaymentSource,
  CalculatorSettings, AmortizationResult, AmortizationRow, RiskCase,
} from './types'

export const CITIES: Record<CityKey, CityData> = {
  stjohns: { label: "St. John's", mill: { full: 9.1, partial: 8.6, none: 8.1 }, ws: { full: 700, partial: 350, none: 0 } },
  mountpearl: { label: 'Mount Pearl', mill: { full: 7.7, partial: 7.7, none: 7.7 }, ws: { full: 625, partial: 312.5, none: 0 } },
  paradise: { label: 'Paradise', mill: { full: 7.4, partial: 7.4, none: 7.4 }, ws: { full: 625, partial: 312.5, none: 0 } },
  cbs: { label: 'Conception Bay South', mill: { full: 7.6, partial: 7.6, none: 7.6 }, ws: { full: 665, partial: 332.5, none: 0 } },
  cornerbrook: { label: 'Corner Brook', mill: { full: 6.5, partial: 6.5, none: 6.5 }, ws: { full: 780, partial: 390, none: 0 } },
  custom: { label: 'Other / custom', mill: { full: 0, partial: 0, none: 0 }, ws: { full: 0, partial: 0, none: 0 } },
}

export const FREQ_OPTIONS: { value: Frequency; label: string }[] = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'semiMonthly', label: 'Semi-monthly' },
  { value: 'biweekly', label: 'Bi-weekly' },
  { value: 'acceleratedBiweekly', label: 'Accelerated bi-weekly' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'acceleratedWeekly', label: 'Accelerated weekly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'annually', label: 'Annually' },
]

export const SEEDS: ScenarioSeed[] = [
  { id: 's1', label: 'Scenario 1', kind: 'minimum', rate: 4.09, term: 5, amort: 25, freq: 'monthly' },
  { id: 's2', label: 'Scenario 2', kind: 'percentage', rate: 4.09, term: 5, amort: 25, freq: 'monthly', pct: 10 },
  { id: 's3', label: 'Scenario 3', kind: 'percentage', rate: 4.09, term: 5, amort: 25, freq: 'monthly', pct: 15 },
  { id: 's4', label: 'Scenario 4', kind: 'percentage', rate: 4.09, term: 5, amort: 25, freq: 'monthly', pct: 20 },
]

export function mergeCityDefaults(
  overrides?: Partial<Record<CityKey, CityData>>,
): Record<CityKey, CityData> {
  return {
    ...CITIES,
    ...overrides,
  }
}

export function buildScenarioSeeds(settings?: CalculatorSettings): ScenarioSeed[] {
  return SEEDS.map(seed => ({
    ...seed,
    rate: settings?.defaultMortgageRate ?? seed.rate,
    term: settings?.defaultTermYears ?? seed.term,
    amort: settings?.defaultAmortizationYears ?? seed.amort,
  }))
}

export const TERM_OPTIONS = [1, 2, 3, 4, 5, 7, 10]
export const AMORT_OPTIONS = [5, 10, 15, 20, 25, 30]

/** NL deed registration fee ($100 base + $0.40 per $100 over $500) */
export function nlDeedFee(price: number): number {
  if (price <= 0) return 0
  if (price <= 500) return 100
  return 100 + Math.ceil((price - 500) / 100) * 0.40
}

/** NL mortgage registration fee (same formula, capped at $5,000) */
export function nlMortgageFee(amount: number): number {
  if (amount <= 0) return 0
  if (amount <= 500) return 100
  return Math.min(5000, 100 + Math.ceil((amount - 500) / 100) * 0.40)
}

/**
 * NL HST on new builds (15% HST).
 * Standard federal rebate: 36% of 5% GST, max $6,300, phased out $350k–$450k.
 * First-time buyer rebate: federal HST portion, max $50,000, phased out $1M–$1.5M.
 * NL has NO provincial new housing rebate for owner-occupied homes.
 */
export function nlHstNewBuild(price: number, useFirstTimeBuyerRebate = false): number {
  if (price <= 0) return 0
  const federalTax = price * 0.05
  const standardMaxFederalRebate = Math.min(6300, federalTax * 0.36)
  const standardFederalRebate = price <= 350000
    ? standardMaxFederalRebate
    : price < 450000
      ? standardMaxFederalRebate * ((450000 - price) / 100000)
      : 0
  const firstTimeFederalRebate = price <= 1000000
    ? Math.min(50000, federalTax)
    : price < 1500000
      ? ((1500000 - price) / 500000) * 50000
      : 0
  const federalRebate = useFirstTimeBuyerRebate ? firstTimeFederalRebate : standardFederalRebate
  const netFederal = federalTax - federalRebate
  const provincial = price * 0.10
  return Math.max(0, netFederal + provincial)
}

export function minDown(price: number): number {
  if (price <= 0) return 0
  if (price <= 500000) return price * 0.05
  if (price < 1500000) return 25000 + (price - 500000) * 0.10
  return price * 0.20
}

export function cmhcRate(
  ltv: number,
  amortYrs: number,
  downPaymentSource: DownPaymentSource = 'traditional',
): number {
  if (ltv <= 0.80) return 0
  if (ltv > 0.95) return NaN
  let rate = ltv <= 0.85
    ? 0.028
    : ltv <= 0.90
      ? 0.031
      : downPaymentSource === 'nonTraditional'
        ? 0.045
        : 0.040
  if (amortYrs > 25) rate += 0.002
  return rate
}

export function periodicRate(annualPct: number, periodsPerYear: number): number {
  const a = annualPct / 100
  if (a <= 0) return 0
  return Math.pow(1 + a / 2, 2 / periodsPerYear) - 1
}

export function freqPeriods(freq: Frequency): number {
  const map: Record<Frequency, number> = {
    monthly: 12, semiMonthly: 24, biweekly: 26, acceleratedBiweekly: 26,
    weekly: 52, acceleratedWeekly: 52, quarterly: 4, annually: 1,
  }
  return map[freq]
}

export function calcPayment(principal: number, annualPct: number, amortYrs: number, freq: Frequency): number {
  if (principal <= 0 || amortYrs <= 0) return 0
  const rm = periodicRate(annualPct, 12)
  const nm = amortYrs * 12
  const monthly = rm === 0 ? principal / nm : (principal * rm) / (1 - Math.pow(1 + rm, -nm))
  if (freq === 'monthly') return monthly
  if (freq === 'semiMonthly' || freq === 'acceleratedBiweekly') return monthly / 2
  if (freq === 'acceleratedWeekly') return monthly / 4
  const p = freqPeriods(freq)
  const r = periodicRate(annualPct, p)
  const n = amortYrs * p
  return r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n))
}

export function monthlyEq(payment: number, freq: Frequency): number {
  return (payment * freqPeriods(freq)) / 12
}

export function stressRate(contractRate: number): number {
  return Math.max(contractRate + 2, 5.25)
}

export function buildScenario(
  seed: ScenarioSeed,
  inputs: ScenarioInputs,
  price: number,
  isFirstTime: boolean,
  isNewBuild: boolean,
  downPaymentSource: DownPaymentSource = 'traditional',
): Scenario {
  const { rate, amort, term, freq } = inputs
  const down = Math.max(0, Math.min(inputs.down, price))
  const pctDown = price > 0 ? (down / price) * 100 : 0
  const base = Math.max(0, price - down)
  const ltv = price > 0 ? base / price : 0
  const minimum = minDown(price)
  const belowMin = down + 0.001 < minimum
  const over15M = price >= 1500000 && ltv > 0.80
  const ltvOver95 = ltv > 0.95
  const insured = ltv > 0.80 && !over15M && !ltvOver95 && !belowMin
  const amort30Bad = insured && amort > 25 && !isFirstTime && !isNewBuild
  const invalid = belowMin || over15M || ltvOver95 || amort30Bad
  const premRate = insured && !invalid ? cmhcRate(ltv, amort, downPaymentSource) : 0
  const insurance = isFinite(premRate) && premRate ? base * premRate : 0
  const total = base + insurance
  const payment = invalid || !isFinite(premRate) ? 0 : calcPayment(total, rate, amort, freq)
  const monthlyPayment = monthlyEq(payment, freq)

  const warnings: string[] = []
  if (belowMin) warnings.push(`Below minimum down payment of ${minimum.toLocaleString('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 })}.`)
  if (over15M) warnings.push('Homes $1.5M or more require at least 20% down.')
  if (ltvOver95) warnings.push('Loan-to-value exceeds 95% — not eligible for CMHC insurance.')
  if (amort30Bad) warnings.push('30-year insured amortization is restricted to first-time buyers or new builds.')

  const sr = stressRate(rate)
  const stressPayment = calcPayment(total, sr, amort, 'monthly')

  return {
    id: seed.id,
    label: seed.label,
    kind: seed.kind,
    pct: seed.pct,
    down,
    rate,
    amort,
    term,
    freq,
    pctDown,
    base,
    ltv,
    insured,
    premRate,
    insurance,
    total,
    payment,
    monthlyPayment,
    invalid,
    warnings,
    stressPayment,
    stressRate: sr,
  }
}

export function computeMonthlyTax(assessedValue: number, millRate: number, waterSewerAnnual: number): number {
  const annual = assessedValue * millRate / 1000 + waterSewerAnnual
  return Math.round(annual / 12)
}

export function computeRatios(
  monthlyPayment: number,
  stressPayment: number,
  annualIncome: number,
  monthlyTax: number,
  heat: number,
  condoFee: number,
  monthlyDebt: number,
) {
  if (!annualIncome) return null
  const monthlyIncome = annualIncome / 12
  const halfCondo = condoFee / 2
  const mortgageForRatio = stressPayment || monthlyPayment
  const gdsNum = mortgageForRatio + monthlyTax + heat + halfCondo
  const tdsNum = gdsNum + monthlyDebt
  return {
    gds: monthlyIncome > 0 ? (gdsNum / monthlyIncome) * 100 : 0,
    tds: monthlyIncome > 0 ? (tdsNum / monthlyIncome) * 100 : 0,
    gdsNum,
    tdsNum,
    monthlyIncome,
  }
}

export function amortizeByYear(
  total: number,
  rate: number,
  payment: number,
  amortYrs: number,
  termYrs: number,
  freq: Frequency,
): AmortizationResult {
  const fp = freqPeriods(freq)
  const r = periodicRate(rate, fp)
  let balance = total
  const rows: AmortizationRow[] = []
  const yr0 = new Date().getFullYear()
  const termTotals = { paid: 0, principal: 0, interest: 0, balance: total }
  const fullTotals = { paid: 0, principal: 0, interest: 0, balance: 0 }

  for (let y = 0; y < 60 && balance > 0.01; y++) {
    let paid = 0, ip = 0, pp = 0
    for (let p = 0; p < fp && balance > 0.01; p++) {
      const interest = balance * r
      let principal = payment - interest
      if (principal >= balance) {
        principal = balance
      }
      if (principal <= 0) break
      balance -= principal
      paid += interest + principal
      ip += interest
      pp += principal
    }
    const row: AmortizationRow = { year: yr0 + y, paid, principal: pp, interest: ip, balance: Math.max(0, balance), inTerm: y < termYrs }
    rows.push(row)
    fullTotals.paid += paid
    fullTotals.principal += pp
    fullTotals.interest += ip
    if (y < termYrs) {
      termTotals.paid += paid
      termTotals.principal += pp
      termTotals.interest += ip
      termTotals.balance = row.balance
    }
  }
  fullTotals.balance = rows.length ? rows[rows.length - 1].balance : 0
  return { rows, termTotals, fullTotals }
}

export function computeRiskCases(
  balance: number,
  currentRate: number,
  remYrs: number,
  freq: Frequency,
): RiskCase[] {
  return [
    { label: 'Rate −2%', rate: Math.max(0.01, currentRate - 2), payment: calcPayment(balance, Math.max(0.01, currentRate - 2), remYrs, freq), color: 'down' },
    { label: 'Current rate', rate: currentRate, payment: calcPayment(balance, currentRate, remYrs, freq), color: 'current' },
    { label: 'Rate +2%', rate: currentRate + 2, payment: calcPayment(balance, currentRate + 2, remYrs, freq), color: '' },
    { label: 'Rate +5%', rate: currentRate + 5, payment: calcPayment(balance, currentRate + 5, remYrs, freq), color: 'up' },
  ]
}

const fmt = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 })
export function money(n: number): string {
  return isFinite(n) ? fmt.format(Math.round(n)) : '$0'
}

export function pct(n: number): string {
  return isFinite(n) ? parseFloat((Math.round(n * 100000) / 100000).toFixed(5)) + '%' : '0%'
}
