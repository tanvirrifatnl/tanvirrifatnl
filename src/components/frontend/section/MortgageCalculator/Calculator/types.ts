export type ServiceLevel = 'full' | 'partial' | 'none'
export type BuyerProfile = 'firstTime' | 'repeat'
export type DownPaymentSource = 'traditional' | 'nonTraditional'
export type Frequency =
  | 'monthly'
  | 'semiMonthly'
  | 'biweekly'
  | 'acceleratedBiweekly'
  | 'weekly'
  | 'acceleratedWeekly'
  | 'quarterly'
  | 'annually'
export type PropertySegment = 'house' | 'condo'

export type CityKey = 'stjohns' | 'mountpearl' | 'paradise' | 'cbs' | 'cornerbrook' | 'custom'

export type CityData = {
  label: string
  mill: Record<ServiceLevel, number>
  ws: Record<ServiceLevel, number>
}

export type CalculatorSettings = {
  defaultMortgageRate?: number
  defaultTermYears?: number
  defaultAmortizationYears?: number
  cities?: Partial<Record<CityKey, CityData>>
}

export type ScenarioSeed = {
  id: string
  label: string
  kind: 'minimum' | 'percentage'
  rate: number
  term: number
  amort: number
  freq: Frequency
  pct?: number
}

export type ScenarioInputs = {
  down: number
  rate: number
  term: number
  amort: number
  freq: Frequency
}

export type Scenario = ScenarioInputs & {
  id: string
  label: string
  kind: 'minimum' | 'percentage'
  pct?: number
  pctDown: number
  base: number
  ltv: number
  insured: boolean
  premRate: number
  insurance: number
  total: number
  payment: number
  monthlyPayment: number
  invalid: boolean
  warnings: string[]
  stressPayment: number
  stressRate: number
}

export type Ratios = {
  gds: number
  tds: number
  gdsNum: number
  tdsNum: number
  monthlyIncome: number
}

export type AmortizationRow = {
  year: number
  paid: number
  principal: number
  interest: number
  balance: number
  inTerm: boolean
}

export type AmortizationResult = {
  rows: AmortizationRow[]
  termTotals: { paid: number; principal: number; interest: number; balance: number }
  fullTotals: { paid: number; principal: number; interest: number; balance: number }
}

export type RiskCase = {
  label: string
  rate: number
  payment: number
  color: 'current' | 'up' | 'down' | ''
}

export type PropertyState = {
  purchasePrice: number
  city: CityKey
  serviceLevel: ServiceLevel
  assessedValue: number
  millRate: number
  waterSewerAnnual: number
  syncAssessment: boolean
}

export type BuyerState = {
  buyerProfile: BuyerProfile
  downPaymentSource: DownPaymentSource
  isNewBuild: boolean
  showInvalid: boolean
  annualIncome: number
}

export type UIState = {
  selectedId: string
  closeType: PropertySegment
  monthlyType: PropertySegment
}

export type MonthlyExpenseState = {
  utilities: number
  propertyInsurance: number
  monthlyDebt: number
  condoFee: number
  phone: number
  cable: number
  internet: number
  otherMonthly: number
}

export type ClosingCostReportData = {
  downPayment: number
  deedRegistration: number
  mortgageRegistration: number
  hst: number
  legalFees: number
  titleInsurance: number
  inspection: number
  appraisal: number
  otherAllowance: number
  condoCertificate: number
  total: number
}

export type MonthlyCostReportData = {
  mortgagePayment: number
  propertyTax: number
  utilities: number
  insurance: number
  condoFees: number
  otherDebt: number
  phone: number
  cable: number
  internet: number
  otherMonthly: number
  total: number
}

export type MortgageReportPropertyData = {
  purchasePrice: number
  city: string
  serviceLevel: string
  assessedValue: number
  annualPropertyTax: number
}
