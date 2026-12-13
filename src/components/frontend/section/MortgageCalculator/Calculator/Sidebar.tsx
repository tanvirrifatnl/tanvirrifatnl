'use client'
import styles from './index.module.css'
import Input from '@/components/frontend/ui/Input'
import Select from '@/components/frontend/ui/Select'
import { computeMonthlyTax, computeRatios } from './utils'
import type {
  CityKey, ServiceLevel, BuyerProfile, DownPaymentSource, PropertyState, BuyerState, CityData,
  Scenario, PropertySegment, MonthlyExpenseState,
} from './types'
import { money, pct } from './utils'

type Props = {
  property: PropertyState
  buyer: BuyerState
  cities: Record<CityKey, CityData>
  monthlyType: PropertySegment
  monthlyExpenses: MonthlyExpenseState
  onPropertyChange: <K extends keyof PropertyState>(key: K, value: PropertyState[K]) => void
  onBuyerChange: <K extends keyof BuyerState>(key: K, value: BuyerState[K]) => void
  selectedScenario?: Scenario
}

export default function Sidebar({
  property,
  buyer,
  cities,
  monthlyType,
  monthlyExpenses,
  onPropertyChange,
  onBuyerChange,
  selectedScenario,
}: Props) {
  const cityOptions = Object.entries(cities).map(([k, c]) => ({ value: k, label: c.label }))
  const serviceLevelOptions: { value: ServiceLevel; label: string }[] = [
    { value: 'full', label: 'Water & sewer' },
    { value: 'partial', label: 'Water or sewer only' },
    { value: 'none', label: 'No water/sewer' },
  ]
  const buyerProfileOptions: { value: BuyerProfile; label: string }[] = [
    { value: 'repeat', label: 'Repeat buyer' },
    { value: 'firstTime', label: 'First-time buyer' },
  ]
  const downPaymentSourceOptions: { value: DownPaymentSource; label: string }[] = [
    { value: 'traditional', label: 'Traditional' },
    { value: 'nonTraditional', label: 'Non-traditional' },
  ]

  function handleCityChange(val: string) {
    const cityKey = val as CityKey
    onPropertyChange('city', cityKey)
    const c = cities[cityKey]
    if (c) {
      onPropertyChange('millRate', c.mill[property.serviceLevel] ?? 0)
      onPropertyChange('waterSewerAnnual', c.ws[property.serviceLevel] ?? 0)
      if (property.syncAssessment) onPropertyChange('assessedValue', property.purchasePrice)
    }
  }

  function handleServiceLevelChange(val: string) {
    const level = val as ServiceLevel
    onPropertyChange('serviceLevel', level)
    const c = cities[property.city]
    if (c) {
      onPropertyChange('millRate', c.mill[level] ?? 0)
      onPropertyChange('waterSewerAnnual', c.ws[level] ?? 0)
    }
  }

  function handlePurchasePriceChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = Number(e.target.value)
    onPropertyChange('purchasePrice', val)
    if (property.syncAssessment) onPropertyChange('assessedValue', val)
  }

  const sidebarRatios = selectedScenario ? computeRatios(
    selectedScenario.monthlyPayment,
    selectedScenario.stressPayment,
    buyer.annualIncome,
    computeMonthlyTax(property.assessedValue, property.millRate, property.waterSewerAnnual),
    monthlyExpenses.utilities,
    monthlyType === 'condo' ? monthlyExpenses.condoFee : 0,
    monthlyExpenses.monthlyDebt,
  ) : null

  const sidebarMonthlyTotal = selectedScenario
    ? selectedScenario.monthlyPayment
      + computeMonthlyTax(property.assessedValue, property.millRate, property.waterSewerAnnual)
      + monthlyExpenses.utilities
      + monthlyExpenses.propertyInsurance
      + monthlyExpenses.monthlyDebt
      + (monthlyType === 'condo' ? monthlyExpenses.condoFee : 0)
      + monthlyExpenses.phone
      + monthlyExpenses.cable
      + monthlyExpenses.internet
      + monthlyExpenses.otherMonthly
    : 0

  const gdsPct = sidebarRatios ? sidebarRatios.gds : 0
  const tdsPct = sidebarRatios ? sidebarRatios.tds : 0
  const gdsCls = gdsPct > 39 ? 'bad' : gdsPct > 35 ? 'warn' : 'ok'
  const tdsCls = tdsPct > 44 ? 'bad' : tdsPct > 40 ? 'warn' : 'ok'

  return (
    <aside className={styles.sidebar}>
      <p className={styles.sidebarLogo}>NL Mortgage Calculator</p>

      <div className={styles.sidebarScrollable}>
        <p className={styles.sidebarLabel}>Property</p>

        <div className={styles.sidebarField}>
          <Input
            label="Purchase price"
            type="number"
            min={0}
            step={1000}
            value={property.purchasePrice || ''}
            onChange={handlePurchasePriceChange}
          />
        </div>

        <div className={styles.sidebarField}>
          <Select label="City" options={cityOptions} value={property.city} onChange={handleCityChange} />
        </div>

        <div className={styles.sidebarField}>
          <Select label="Service level" options={serviceLevelOptions} value={property.serviceLevel} onChange={handleServiceLevelChange} />
        </div>

        <div className={styles.sidebarField}>
          <Input
            label="Assessed value (for tax)"
            type="number"
            min={0}
            step={1000}
            value={property.assessedValue || ''}
            onChange={e => onPropertyChange('assessedValue', Number(e.target.value))}
          />
        </div>

        <div className={styles.sidebarField}>
          <Input
            label="Mill rate"
            type="number"
            min={0}
            step={0.01}
            value={property.millRate || ''}
            onChange={e => onPropertyChange('millRate', Number(e.target.value))}
          />
        </div>

        <div className={styles.sidebarField}>
          <Input
            label="Annual water/sewer fee ($)"
            type="number"
            min={0}
            step={0.01}
            value={property.waterSewerAnnual || ''}
            onChange={e => onPropertyChange('waterSewerAnnual', Number(e.target.value))}
          />
        </div>

        <p className={styles.sidebarLabel}>Buyer profile</p>

        <div className={styles.sidebarField}>
          <Select label="I am a" options={buyerProfileOptions} value={buyer.buyerProfile} onChange={val => onBuyerChange('buyerProfile', val as BuyerProfile)} />
        </div>

        <div className={styles.sidebarField}>
          <Select
            label="Down payment source"
            options={downPaymentSourceOptions}
            value={buyer.downPaymentSource}
            onChange={val => onBuyerChange('downPaymentSource', val as DownPaymentSource)}
          />
        </div>

      <label className={styles.sidebarCheck}>
        <input className={styles.toggleInput} type="checkbox" checked={buyer.isNewBuild} onChange={e => onBuyerChange('isNewBuild', e.target.checked)} />
        <span className={styles.toggleTrack} />
        New build (HST may apply)
      </label>

      <label className={styles.sidebarCheck}>
        <input className={styles.toggleInput} type="checkbox" checked={property.syncAssessment} onChange={e => onPropertyChange('syncAssessment', e.target.checked)} />
        <span className={styles.toggleTrack} />
        Sync assessed value to price
      </label>

      <label className={styles.sidebarCheck}>
        <input className={styles.toggleInput} type="checkbox" checked={buyer.showInvalid} onChange={e => onBuyerChange('showInvalid', e.target.checked)} />
        <span className={styles.toggleTrack} />
        Show invalid scenarios
      </label>

        <div className={styles.sidebarIncomeSection}>
          <p className={styles.sidebarLabel}>Income (for GDS/TDS)</p>
          <div className={styles.sidebarField}>
            <Input
              label="Annual household income ($)"
              type="number"
              min={0}
              step={1000}
              value={buyer.annualIncome || ''}
              onChange={e => onBuyerChange('annualIncome', Number(e.target.value))}
            />
          </div>
        </div>

        <div className={styles.heroBlock}>
          <div className={styles.heroLabel}>Monthly payment</div>
          <div className={styles.heroPayment}>
            {selectedScenario ? money(sidebarMonthlyTotal) : '$0'}
          </div>
          <div className={styles.heroSub}>
            {selectedScenario ? `${selectedScenario.label} · ${pct(selectedScenario.pctDown)} down` : '\u2014'}
          </div>
          <div className={styles.dsrBadges}>
            <div className={`${styles.dsrBadge} ${styles[gdsCls]}`}>
              <div className={styles.dbLabel}>GDS</div>
              <div className={styles.dbValue}>{sidebarRatios ? sidebarRatios.gds.toFixed(1) + '%' : '\u2014'}</div>
              <div className={styles.dbBar}>
                <div className={styles.dbFill} style={{ width: `${Math.min(100, gdsPct / 50 * 100)}%` }} />
              </div>
            </div>
            <div className={`${styles.dsrBadge} ${styles[tdsCls]}`}>
              <div className={styles.dbLabel}>TDS</div>
              <div className={styles.dbValue}>{sidebarRatios ? sidebarRatios.tds.toFixed(1) + '%' : '\u2014'}</div>
              <div className={styles.dbBar}>
                <div className={styles.dbFill} style={{ width: `${Math.min(100, tdsPct / 50 * 100)}%` }} />
              </div>
            </div>
          </div>
          <div className={styles.heroNote}>GDS ≤ 39% · TDS ≤ 44%</div>
        </div>
      </div>
    </aside>
  )
}
