'use client'

import styles from './index.module.css'
import type {
  BuyerProfile,
  BuyerState,
  CityData,
  CityKey,
  DownPaymentSource,
  PropertyState,
  ServiceLevel,
} from './types'

type Props = {
  buyer: BuyerState
  cities: Record<CityKey, CityData>
  property: PropertyState
  onBuyerChange: <K extends keyof BuyerState>(key: K, value: BuyerState[K]) => void
  onPropertyChange: <K extends keyof PropertyState>(key: K, value: PropertyState[K]) => void
}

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

export default function StartHereBand({
  buyer,
  cities,
  property,
  onBuyerChange,
  onPropertyChange,
}: Props) {
  const cityOptions = Object.entries(cities).map(([value, city]) => ({
    value: value as CityKey,
    label: city.label,
  }))

  function handleCityChange(value: CityKey) {
    onPropertyChange('city', value)
    const city = cities[value]
    if (!city) return

    onPropertyChange('millRate', city.mill[property.serviceLevel] ?? 0)
    onPropertyChange('waterSewerAnnual', city.ws[property.serviceLevel] ?? 0)
    if (property.syncAssessment) onPropertyChange('assessedValue', property.purchasePrice)
  }

  function handleServiceLevelChange(value: ServiceLevel) {
    onPropertyChange('serviceLevel', value)
    const city = cities[property.city]
    if (!city) return

    onPropertyChange('millRate', city.mill[value] ?? 0)
    onPropertyChange('waterSewerAnnual', city.ws[value] ?? 0)
  }

  function handlePurchasePriceChange(value: number) {
    onPropertyChange('purchasePrice', value)
    if (property.syncAssessment) onPropertyChange('assessedValue', value)
  }

  return (
    <section className={styles.startBand} aria-label="Mortgage calculator starting inputs">
      <div className={styles.startLabel}>Start here</div>

      <div className={styles.startGrid}>
        <label className={styles.sheetField}>
          <span>Price</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={property.purchasePrice || ''}
            onChange={(event) => handlePurchasePriceChange(Number(event.target.value))}
          />
        </label>

        <label className={styles.sheetField}>
          <span>Location</span>
          <select
            value={property.city}
            onChange={(event) => handleCityChange(event.target.value as CityKey)}
          >
            {cityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.sheetField}>
          <span>Buyer type</span>
          <select
            value={buyer.buyerProfile}
            onChange={(event) => onBuyerChange('buyerProfile', event.target.value as BuyerProfile)}
          >
            {buyerProfileOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.sheetField}>
          <span>Down payment source</span>
          <select
            value={buyer.downPaymentSource}
            onChange={(event) =>
              onBuyerChange('downPaymentSource', event.target.value as DownPaymentSource)
            }
          >
            {downPaymentSourceOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.sheetField}>
          <span>Service level</span>
          <select
            value={property.serviceLevel}
            onChange={(event) => handleServiceLevelChange(event.target.value as ServiceLevel)}
          >
            {serviceLevelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.sheetField}>
          <span>Assessed value</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={property.assessedValue || ''}
            onChange={(event) => onPropertyChange('assessedValue', Number(event.target.value))}
          />
        </label>

        <label className={styles.sheetField}>
          <span>Annual income</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={buyer.annualIncome || ''}
            onChange={(event) => onBuyerChange('annualIncome', Number(event.target.value))}
          />
        </label>

        <div className={styles.toggleCluster} aria-label="Calculator options">
          <label className={styles.startToggle}>
            <input className={styles.toggleInput} type="checkbox" checked={buyer.isNewBuild} onChange={(event) => onBuyerChange('isNewBuild', event.target.checked)} />
            <span className={styles.toggleTrack} />
            <span>New build</span>
          </label>
          <label className={styles.startToggle}>
            <input className={styles.toggleInput} type="checkbox" checked={property.syncAssessment} onChange={(event) => onPropertyChange('syncAssessment', event.target.checked)} />
            <span className={styles.toggleTrack} />
            <span>Sync assessment</span>
          </label>
          <label className={styles.startToggle}>
            <input className={styles.toggleInput} type="checkbox" checked={buyer.showInvalid} onChange={(event) => onBuyerChange('showInvalid', event.target.checked)} />
            <span className={styles.toggleTrack} />
            <span>Show invalid</span>
          </label>
        </div>
      </div>

      <details className={styles.advancedTaxControls}>
        <summary>Tax details</summary>
        <div className={styles.advancedGrid}>
          <label className={styles.sheetField}>
            <span>Mill rate</span>
            <input
              type="number"
              min={0}
              step={0.01}
              value={property.millRate || ''}
              onChange={(event) => onPropertyChange('millRate', Number(event.target.value))}
            />
          </label>
          <label className={styles.sheetField}>
            <span>Annual water/sewer fee</span>
            <input
              type="number"
              min={0}
              step={0.01}
              value={property.waterSewerAnnual || ''}
              onChange={(event) =>
                onPropertyChange('waterSewerAnnual', Number(event.target.value))
              }
            />
          </label>
        </div>
      </details>
    </section>
  )
}
