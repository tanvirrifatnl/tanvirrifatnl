'use client'
import { useEffect, useMemo, useState } from 'react'
import styles from './index.module.css'
import type { ClosingCostReportData, Scenario, PropertySegment } from './types'
import { money, nlDeedFee, nlMortgageFee, nlHstNewBuild } from './utils'

type Props = {
  scenarios: Scenario[]
  selectedId: string
  purchasePrice: number
  isNewBuild: boolean
  isFirstTimeBuyer: boolean
  closeType: PropertySegment
  onCloseTypeChange: (type: PropertySegment) => void
  onSelectChange: (id: string) => void
  onCloseData?: (data: ClosingCostReportData | null) => void
}

export default function ClosingCosts({
  scenarios,
  selectedId,
  purchasePrice,
  isNewBuild,
  isFirstTimeBuyer,
  closeType,
  onCloseTypeChange,
  onSelectChange,
  onCloseData,
}: Props) {
  const s = scenarios.find(x => x.id === selectedId) || scenarios[0]
  // Local editable fields
  const [legalFees, setLegalFees] = useState(1000)
  const [titleInsurance, setTitleInsurance] = useState(900)
  const [inspectionFee, setInspectionFee] = useState(500)
  const [appraisalFee, setAppraisalFee] = useState(300)
  const [otherClosing, setOtherClosing] = useState(0)

  const closeData = useMemo<ClosingCostReportData | null>(() => {
    if (!s) return null

    const deedFee = nlDeedFee(purchasePrice)
    const mortFee = nlMortgageFee(s.total)
    const hst = isNewBuild ? nlHstNewBuild(purchasePrice, isFirstTimeBuyer) : 0
    const condoExtra = closeType === 'condo' ? 200 : 0

    return {
      downPayment: s.down,
      deedRegistration: deedFee,
      mortgageRegistration: mortFee,
      hst,
      legalFees,
      titleInsurance,
      inspection: inspectionFee,
      appraisal: appraisalFee,
      otherAllowance: otherClosing,
      condoCertificate: condoExtra,
      total:
        s.down +
        deedFee +
        mortFee +
        hst +
        legalFees +
        titleInsurance +
        inspectionFee +
        appraisalFee +
        otherClosing +
        condoExtra,
    }
  }, [
    s,
    purchasePrice,
    isNewBuild,
    isFirstTimeBuyer,
    closeType,
    legalFees,
    titleInsurance,
    inspectionFee,
    appraisalFee,
    otherClosing,
  ])

  useEffect(() => {
    onCloseData?.(closeData)
  }, [closeData, onCloseData])

  if (!s || !closeData) {
    return (
      <details className={`${styles.card} ${styles.section}`} open>
        <summary className={styles.panelToggle}>
          <div><h2>Cash needed to close</h2><p>Down payment + all closing costs</p></div>
          <span className={styles.chevron}>⌃</span>
        </summary>
        <div className={styles.cardBody}>
          <p className={styles.note}>Select a scenario to see closing costs.</p>
        </div>
      </details>
    )
  }

  const scenarioOpts = scenarios.map(sc => ({ value: sc.id, label: `${sc.label} (${(sc.pctDown).toFixed(0)}% down)` }))

  return (
    <details className={`${styles.card} ${styles.section}`} open>
      <summary className={styles.panelToggle}>
        <div><h2>Cash needed to close</h2><p>Down payment + all closing costs</p></div>
        <span className={styles.chevron}>⌃</span>
      </summary>
      <div className={styles.cardBody}>
        <div className={styles.twoCol}>
          <div className={styles.asideCard}>
            <div>
              <span className={styles.asideLabel}>Scenario</span>
              <select
                className={styles.asideInput}
                value={selectedId}
                onChange={e => onSelectChange(e.target.value)}
                style={{ marginTop: 6 }}
              >
                {scenarioOpts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <span className={styles.asideLabel}>Property type</span>
              <div className={styles.seg} style={{ marginTop: 6 }}>
                <button
                  className={`${styles.segBtn} ${closeType === 'house' ? styles.segBtnActive : ''}`}
                  onClick={() => onCloseTypeChange('house')}
                >
                  House
                </button>
                <button
                  className={`${styles.segBtn} ${closeType === 'condo' ? styles.segBtnActive : ''}`}
                  onClick={() => onCloseTypeChange('condo')}
                >
                  Condo
                </button>
              </div>
            </div>
            {closeType === 'condo' && (
              <div className={`${styles.alert} ${styles.info}`}>
                Condo allowance of $200 added to Other for status certificate and review.
              </div>
            )}
            {isNewBuild && (
              <div className={`${styles.alert} ${styles.info}`}>
                {isFirstTimeBuyer ? 'First-time new build' : 'New build'} selected — estimated HST of {money(closeData.hst)} included. Confirm exact figure with builder and CRA.
              </div>
            )}
          </div>

          <div className={styles.lineItems}>
            <div className={styles.li}>
              <div><div className={styles.liLabel}>Down payment</div></div>
              <div className={styles.liVal}>{money(s.down)}</div>
            </div>
            <div className={styles.li}>
              <div>
                <div className={styles.liLabel}>Deed registration fee (NL)</div>
                <div className={styles.liSub}>Registry of Deeds — on purchase price</div>
              </div>
              <div className={styles.liVal}>{money(closeData.deedRegistration)}</div>
            </div>
            <div className={styles.li}>
              <div>
                <div className={styles.liLabel}>Mortgage registration fee (NL)</div>
                <div className={styles.liSub}>Registry of Deeds — on mortgage amount (cap $5k)</div>
              </div>
              <div className={styles.liVal}>{money(closeData.mortgageRegistration)}</div>
            </div>
            {isNewBuild && (
              <div className={styles.li}>
                <div>
                  <div className={styles.liLabel}>HST on new build</div>
                  <div className={styles.liSub}>
                    15% HST less estimated {isFirstTimeBuyer ? 'first-time federal' : 'standard federal'} rebate
                  </div>
                </div>
                <div className={styles.liVal}>{money(closeData.hst)}</div>
              </div>
            )}
            <div className={styles.li}>
              <div className={styles.liLabel}>Legal fees</div>
              <input className={styles.liInput} type="number" min={0} step={50} value={legalFees} onChange={e => setLegalFees(Number(e.target.value))} />
            </div>
            <div className={styles.li}>
              <div className={styles.liLabel}>Title insurance</div>
              <input className={styles.liInput} type="number" min={0} step={50} value={titleInsurance} onChange={e => setTitleInsurance(Number(e.target.value))} />
            </div>
            <div className={styles.li}>
              <div className={styles.liLabel}>Home inspection</div>
              <input className={styles.liInput} type="number" min={0} step={50} value={inspectionFee} onChange={e => setInspectionFee(Number(e.target.value))} />
            </div>
            <div className={styles.li}>
              <div className={styles.liLabel}>Appraisal</div>
              <input className={styles.liInput} type="number" min={0} step={50} value={appraisalFee} onChange={e => setAppraisalFee(Number(e.target.value))} />
            </div>
            <div className={styles.li}>
              <div className={styles.liLabel}>Other allowance</div>
              <input className={styles.liInput} type="number" min={0} step={50} value={otherClosing} onChange={e => setOtherClosing(Number(e.target.value))} />
            </div>
            {closeType === 'condo' && (
              <div className={styles.li}>
                <div><div className={styles.liLabel}>Condo status certificate</div></div>
                <div className={styles.liVal}>{money(200)}</div>
              </div>
            )}
            <div className={`${styles.li} ${styles.liTotal}`}>
              <div><div className={styles.liLabel}>Cash needed to close</div></div>
              <div className={styles.liVal}>{money(closeData.total)}</div>
            </div>
          </div>
        </div>
      </div>
    </details>
  )
}
