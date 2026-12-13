'use client'
import { useMemo } from 'react'
import styles from './index.module.css'
import type { Scenario, PropertySegment, MonthlyExpenseState } from './types'
import { money, computeRatios } from './utils'

type Props = {
  scenarios: Scenario[]
  selectedId: string
  monthlyType: PropertySegment
  monthlyTax: number
  expenses: MonthlyExpenseState
  onExpensesChange: (expenses: MonthlyExpenseState) => void
  onMonthlyTypeChange: (type: PropertySegment) => void
  onSelectChange: (id: string) => void
  annualIncome: number
}

export default function MonthlyExpenses({
  scenarios,
  selectedId,
  monthlyType,
  monthlyTax,
  expenses,
  onExpensesChange,
  onMonthlyTypeChange,
  onSelectChange,
  annualIncome,
}: Props) {
  const s = scenarios.find(x => x.id === selectedId) || scenarios[0]

  function setExpense<K extends keyof MonthlyExpenseState>(key: K, value: MonthlyExpenseState[K]) {
    onExpensesChange({ ...expenses, [key]: value })
  }

  const ratios = useMemo(() => {
    if (!s) return null
    return computeRatios(
      s.monthlyPayment,
      s.stressPayment,
      annualIncome,
      monthlyTax,
      expenses.utilities,
      monthlyType === 'condo' ? expenses.condoFee : 0,
      expenses.monthlyDebt,
    )
  }, [s, annualIncome, monthlyTax, expenses, monthlyType])

  const totalMonthly = s
    ? s.monthlyPayment + monthlyTax + expenses.utilities + expenses.propertyInsurance + expenses.monthlyDebt
    + (monthlyType === 'condo' ? expenses.condoFee : 0)
    + expenses.phone + expenses.cable + expenses.internet + expenses.otherMonthly
    : 0

  const scenarioOpts = scenarios.map(sc => ({ value: sc.id, label: `${sc.label} (${(sc.pctDown).toFixed(0)}% down)` }))

  function ratioClass(val: number, limit: number) {
    if (val > limit) return 'danger'
    if (val > limit - 4) return 'warn'
    return 'success'
  }

  return (
    <details className={`${styles.card} ${styles.section}`} open>
      <summary className={styles.panelToggle}>
        <div>
          <h2>Monthly expenses &amp; affordability</h2>
          <p>Full monthly cost and GDS / TDS ratios</p>
        </div>
        <span className={styles.chevron}>⌃</span>
      </summary>
      <div className={styles.cardBody}>
        {!s ? (
          <p className={styles.note}>Select a scenario to see monthly expenses.</p>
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
              <div>
                <span className={styles.asideLabel}>Property type</span>
                <div className={styles.seg} style={{ marginTop: 6 }}>
                  <button
                    className={`${styles.segBtn} ${monthlyType === 'house' ? styles.segBtnActive : ''}`}
                    onClick={() => onMonthlyTypeChange('house')}
                  >
                    House
                  </button>
                  <button
                    className={`${styles.segBtn} ${monthlyType === 'condo' ? styles.segBtnActive : ''}`}
                    onClick={() => onMonthlyTypeChange('condo')}
                  >
                    Condo
                  </button>
                </div>
              </div>
              {ratios && (
                <div style={{ marginTop: 4 }}>
                  <div className={styles.asideLabel} style={{ marginBottom: 6 }}>Qualifying ratios (stress rate {s.stressRate.toFixed(2)}%)</div>
                  <div className={`${styles.alert} ${styles[ratioClass(ratios.gds, 39)]}`} style={{ marginBottom: 6 }}>
                    GDS: {ratios.gds.toFixed(1)}% {ratios.gds <= 39 ? '\u2713 under 39%' : '\u2717 over 39% limit'}
                  </div>
                  <div className={`${styles.alert} ${styles[ratioClass(ratios.tds, 44)]}`} style={{ marginBottom: 6 }}>
                    TDS: {ratios.tds.toFixed(1)}% {ratios.tds <= 44 ? '\u2713 under 44%' : '\u2717 over 44% limit'}
                  </div>
                  <div className={styles.note} style={{ marginTop: 4 }}>
                    Ratios use stress-test rate &amp; include mortgage, tax, heat, 50% of condo fees, and other debt.
                  </div>
                </div>
              )}
            </div>

            <div className={styles.lineItems}>
              <div className={styles.li}>
                <div className={styles.liLabel}>Mortgage payment</div>
                <div className={styles.liVal}>{money(s.monthlyPayment)}</div>
              </div>
              <div className={styles.li}>
                <div><div className={styles.liLabel}>Property tax</div><div className={styles.liSub}>From mill rate &amp; assessed value</div></div>
                <div className={styles.liVal}>{money(monthlyTax)}</div>
              </div>
              <div className={styles.li}>
                <div className={styles.liLabel}>Utilities / heat</div>
                <input className={styles.liInput} type="number" min={0} step={1} value={expenses.utilities} onChange={e => setExpense('utilities', Number(e.target.value))} />
              </div>
              <div className={styles.li}>
                <div className={styles.liLabel}>Property insurance</div>
                <input className={styles.liInput} type="number" min={0} step={1} value={expenses.propertyInsurance} onChange={e => setExpense('propertyInsurance', Number(e.target.value))} />
              </div>
              {monthlyType === 'condo' && (
                <div className={styles.li}>
                  <div className={styles.liLabel}>Condo fees</div>
                  <input className={styles.liInput} type="number" min={0} step={1} value={expenses.condoFee} onChange={e => setExpense('condoFee', Number(e.target.value))} />
                </div>
              )}
              <div className={styles.li}>
                <div className={styles.liLabel}>Other debt payments</div>
                <input className={styles.liInput} type="number" min={0} step={1} value={expenses.monthlyDebt} onChange={e => setExpense('monthlyDebt', Number(e.target.value))} />
              </div>
              <div className={styles.li}>
                <div className={styles.liLabel}>Phone</div>
                <input className={styles.liInput} type="number" min={0} step={1} value={expenses.phone} onChange={e => setExpense('phone', Number(e.target.value))} />
              </div>
              <div className={styles.li}>
                <div className={styles.liLabel}>Cable / streaming</div>
                <input className={styles.liInput} type="number" min={0} step={1} value={expenses.cable} onChange={e => setExpense('cable', Number(e.target.value))} />
              </div>
              <div className={styles.li}>
                <div className={styles.liLabel}>Internet</div>
                <input className={styles.liInput} type="number" min={0} step={1} value={expenses.internet} onChange={e => setExpense('internet', Number(e.target.value))} />
              </div>
              <div className={styles.li}>
                <div className={styles.liLabel}>Other monthly</div>
                <input className={styles.liInput} type="number" min={0} step={1} value={expenses.otherMonthly} onChange={e => setExpense('otherMonthly', Number(e.target.value))} />
              </div>
              <div className={`${styles.li} ${styles.liTotal}`}>
                <div className={styles.liLabel}>Total monthly expenses</div>
                <div className={styles.liVal}>{money(totalMonthly)}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </details>
  )
}
