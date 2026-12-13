'use client'
import styles from './index.module.css'
import type { Scenario, Frequency, ScenarioInputs } from './types'
import { money, pct, FREQ_OPTIONS, TERM_OPTIONS, AMORT_OPTIONS } from './utils'

type Props = {
  scenario: Scenario
  selected: boolean
  price: number
  onSelect: (id: string) => void
  onInputsChange: (id: string, inputs: Partial<ScenarioInputs>) => void
}

export default function ScenarioCard({ scenario, selected, price, onSelect, onInputsChange }: Props) {
  function set<K extends keyof ScenarioInputs>(key: K, value: ScenarioInputs[K]) {
    onInputsChange(scenario.id, { [key]: value })
  }

  const sr = scenario.stressRate
  const stressTagCls = scenario.stressPayment > 0 ? styles.pass : styles.fail

  return (
    <article className={`${styles.sc} ${selected ? styles.scSelected : ''}`} data-id={scenario.id}>
      <div className={styles.scTop}>
        <span className={styles.scBadge}>{pct(scenario.pctDown)} down</span>
        <div className={styles.scName}>{scenario.label}</div>
        <div className={styles.scPct}>{money(scenario.down)} down payment</div>
        <div className={`${styles.stressTag} ${stressTagCls}`}>
          Stress rate {sr.toFixed(2)}% → {money(scenario.stressPayment)}/mo
        </div>
      </div>

      <div className={styles.scBody}>
        <div>
          <span className={styles.fLabel}>Down payment ($)</span>
          <input
            className={`${styles.fInput} ${styles.scInp}`}
            type="number"
            min={0}
            max={price}
            step={1000}
            value={Math.round(scenario.down)}
            onChange={e => set('down', Math.max(0, Number(e.target.value)))}
          />
        </div>

        <div className={styles.scRow}>
          <span>Base mortgage</span>
          <strong>{money(scenario.base)}</strong>
        </div>
        <div className={styles.scRow}>
          <span>CMHC premium</span>
          <strong>{scenario.insurance > 0 ? money(scenario.insurance) : '\u2014'}</strong>
        </div>
        <div className={styles.scRow}>
          <span>Total mortgage</span>
          <strong>{money(scenario.total)}</strong>
        </div>

        <div className={styles.scInputGroup}>
          <div>
            <span className={styles.fLabel}>Rate (%)</span>
            <input
              className={`${styles.fInput} ${styles.scInp}`}
              type="number"
              min={0}
              step={0.01}
              value={scenario.rate}
              onChange={e => set('rate', Number(e.target.value))}
            />
          </div>
          <div>
            <span className={styles.fLabel}>Term</span>
            <select
              className={`${styles.fInput} ${styles.scInp}`}
              value={scenario.term}
              onChange={e => set('term', Number(e.target.value))}
            >
              {TERM_OPTIONS.map(y => <option key={y} value={y}>{y} yr</option>)}
            </select>
          </div>
        </div>

        <div className={styles.scInputGroup}>
          <div>
            <span className={styles.fLabel}>Amortization</span>
            <select
              className={`${styles.fInput} ${styles.scInp}`}
              value={scenario.amort}
              onChange={e => set('amort', Number(e.target.value))}
            >
              {AMORT_OPTIONS.map(y => <option key={y} value={y}>{y} yr</option>)}
            </select>
          </div>
          <div>
            <span className={styles.fLabel}>Frequency</span>
            <select
              className={`${styles.fInput} ${styles.scInp}`}
              value={scenario.freq}
              onChange={e => set('freq', e.target.value as Frequency)}
            >
              {FREQ_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        <div className={styles.scPayment}>
          <span>Payment</span>
          <strong>{money(scenario.payment)}</strong>
        </div>

        {scenario.warnings.map((w, i) => (
          <div key={i} className={`${styles.scWarn} ${styles.danger}`}>{w}</div>
        ))}

        <button
          className={styles.btnSelect}
          onClick={() => onSelect(scenario.id)}
        >
          {selected ? '\u2713 Selected' : 'Use this scenario'}
        </button>
      </div>
    </article>
  )
}
