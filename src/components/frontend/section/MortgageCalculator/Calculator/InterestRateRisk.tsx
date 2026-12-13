'use client'
import { useMemo } from 'react'
import styles from './index.module.css'
import type { AmortizationResult, Scenario, RiskCase } from './types'
import { amortizeByYear, computeRiskCases, money } from './utils'

type Props = {
  scenarios: Scenario[]
  selectedId: string
  onSelectChange: (id: string) => void
  amortResult?: AmortizationResult | null
  riskCases?: RiskCase[]
}

export default function InterestRateRisk({
  scenarios,
  selectedId,
  onSelectChange,
  amortResult: providedAmortResult,
  riskCases: providedRiskCases,
}: Props) {
  const s = scenarios.find(x => x.id === selectedId) || scenarios[0]

  const computedAmortResult = useMemo(() => {
    if (providedAmortResult !== undefined) return null
    if (!s || s.invalid) return null
    return amortizeByYear(s.total, s.rate, s.payment, s.amort, s.term, s.freq)
  }, [s, providedAmortResult])

  const amortResult = providedAmortResult !== undefined ? providedAmortResult : computedAmortResult

  const computedRiskCases: RiskCase[] = useMemo(() => {
    if (providedRiskCases !== undefined) return []
    if (!s || !amortResult) return []
    const balance = amortResult.termTotals.balance
    const remYrs = Math.max(1, s.amort - s.term)
    return computeRiskCases(balance, s.rate, remYrs, s.freq)
  }, [s, amortResult, providedRiskCases])

  const riskCases = providedRiskCases ?? computedRiskCases

  const scenarioOpts = scenarios.map(sc => ({ value: sc.id, label: `${sc.label} (${(sc.pctDown).toFixed(0)}% down)` }))

  return (
    <details className={`${styles.card} ${styles.section}`} open>
      <summary className={styles.panelToggle}>
        <div>
          <h2>Interest rate risk</h2>
          <p>How renewal rate changes affect your payment</p>
        </div>
        <span className={styles.chevron}>⌃</span>
      </summary>
      <div className={styles.cardBody}>
        {!s || !amortResult ? (
          <p className={styles.note}>Select a valid scenario to see interest rate risk.</p>
        ) : (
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
              <div className={styles.lineItems} style={{ marginTop: 4 }}>
                <div className={styles.li}>
                  <div className={styles.liLabel}>Mortgage today</div>
                  <div className={styles.liVal}>{money(s.total)}</div>
                </div>
                <div className={styles.li}>
                  <div className={styles.liLabel}>Principal paid (term)</div>
                  <div className={styles.liVal}>{money(amortResult.termTotals.principal)}</div>
                </div>
                <div className={styles.li}>
                  <div className={styles.liLabel}>Balance at term end</div>
                  <div className={styles.liVal}>{money(amortResult.termTotals.balance)}</div>
                </div>
                <div className={styles.li}>
                  <div><div className={styles.liLabel}>Remaining amortization</div></div>
                  <div className={styles.liVal}>{Math.max(1, s.amort - s.term)} yr</div>
                </div>
              </div>
            </div>

            <div>
              <div className={styles.riskGrid}>
                {riskCases.map(c => {
                  const base = riskCases[1]?.payment || 1
                  const delta = c.payment - base
                  return (
                    <div key={c.label} className={`${styles.riskTile} ${c.color === 'current' ? styles.riskTileCurrent : ''}`}>
                      <div className={styles.rtLabel}>{c.label}</div>
                      <div className={styles.rtRate}>{c.rate.toFixed(2)}%</div>
                      <div className={styles.rtPay}>{money(c.payment)}/period</div>
                      {c.color !== 'current' && (
                        <div className={`${styles.rtDelta} ${delta > 0 ? styles.up : styles.down}`}>
                          {delta > 0 ? '+' : ''}{money(delta)}/period vs current
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className={styles.barList}>
                {riskCases.map(c => {
                  const maxP = Math.max(...riskCases.map(x => x.payment), 1)
                  const w = Math.max(4, (c.payment / maxP) * 100)
                  const fillCls = c.color === 'up' ? styles.danger : c.color === 'down' ? '' : ''
                  return (
                    <div key={c.label} className={styles.barRow}>
                      <span>{c.label}</span>
                      <div className={styles.barTrack}>
                        <div className={`${styles.barFill} ${fillCls}`} style={{ width: `${w}%` }} />
                      </div>
                      <strong>{money(c.payment)}</strong>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </details>
  )
}
