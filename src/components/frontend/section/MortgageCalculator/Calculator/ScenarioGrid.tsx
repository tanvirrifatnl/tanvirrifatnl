'use client'
import styles from './index.module.css'
import type { Frequency, Scenario, ScenarioInputs } from './types'
import { AMORT_OPTIONS, FREQ_OPTIONS, money, pct, TERM_OPTIONS } from './utils'

type Props = {
  scenarios: Scenario[]
  selectedId: string
  price: number
  onSelect: (id: string) => void
  onInputsChange: (id: string, inputs: Partial<ScenarioInputs>) => void
}

export default function ScenarioGrid({ scenarios, selectedId, price, onSelect, onInputsChange }: Props) {
  function setInput<K extends keyof ScenarioInputs>(
    id: string,
    key: K,
    value: ScenarioInputs[K],
  ) {
    onInputsChange(id, { [key]: value })
  }

  if (scenarios.length === 0) {
    return (
      <div className={styles.section}>
        <div className={styles.sectionHead}>
          <h2>Mortgage scenarios</h2>
          <p>No valid scenarios to display.</p>
        </div>
      </div>
    )
  }

  return (
    <section className={styles.scenarioSheet} aria-labelledby="mortgage-scenarios-title">
      <div className={styles.sheetHeader}>
        <div>
          <p className={styles.sheetKicker}>Mortgage options</p>
          <h2 id="mortgage-scenarios-title">Compare your scenarios</h2>
        </div>
        <p>Change any input below and the rest of the calculator updates instantly.</p>
      </div>

      <div className={styles.scenarioTableWrap}>
        <table className={styles.scenarioTable}>
          <thead>
            <tr>
              <th scope="col" className={styles.rowLabel}>Scenario</th>
              {scenarios.map((scenario) => (
                <th
                  key={scenario.id}
                  scope="col"
                  className={scenario.id === selectedId ? styles.selectedScenarioCol : undefined}
                >
                  <button
                    className={styles.scenarioSelect}
                    type="button"
                    onClick={() => onSelect(scenario.id)}
                    aria-pressed={scenario.id === selectedId}
                  >
                    <span>{scenario.label}</span>
                    <strong>{pct(scenario.pctDown)} down</strong>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Down payment</th>
              {scenarios.map((scenario) => (
                <td key={scenario.id}>
                  <input
                    className={styles.tableInput}
                    type="number"
                    min={0}
                    max={price}
                    step={1000}
                    value={Math.round(scenario.down)}
                    onChange={(event) =>
                      setInput(scenario.id, 'down', Math.max(0, Number(event.target.value)))
                    }
                  />
                  <span className={styles.cellHint}>{pct(scenario.pctDown)}</span>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Base mortgage</th>
              {scenarios.map((scenario) => (
                <td key={scenario.id}>{money(scenario.base)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">CMHC insurance</th>
              {scenarios.map((scenario) => (
                <td key={scenario.id}>{scenario.insurance > 0 ? money(scenario.insurance) : '$0'}</td>
              ))}
            </tr>
            <tr className={styles.totalMortgageRow}>
              <th scope="row">Total mortgage</th>
              {scenarios.map((scenario) => (
                <td key={scenario.id}>{money(scenario.total)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Amortization</th>
              {scenarios.map((scenario) => (
                <td key={scenario.id}>
                  <select
                    className={styles.tableInput}
                    value={scenario.amort}
                    onChange={(event) =>
                      setInput(scenario.id, 'amort', Number(event.target.value))
                    }
                  >
                    {AMORT_OPTIONS.map((year) => (
                      <option key={year} value={year}>{year}-year</option>
                    ))}
                  </select>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Mortgage rate</th>
              {scenarios.map((scenario) => (
                <td key={scenario.id}>
                  <input
                    className={styles.tableInput}
                    type="number"
                    min={0}
                    step={0.01}
                    value={scenario.rate}
                    onChange={(event) => setInput(scenario.id, 'rate', Number(event.target.value))}
                  />
                  <span className={styles.cellHint}>{scenario.term}-yr fixed</span>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Term</th>
              {scenarios.map((scenario) => (
                <td key={scenario.id}>
                  <select
                    className={styles.tableInput}
                    value={scenario.term}
                    onChange={(event) => setInput(scenario.id, 'term', Number(event.target.value))}
                  >
                    {TERM_OPTIONS.map((year) => (
                      <option key={year} value={year}>{year}-year</option>
                    ))}
                  </select>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Payment frequency</th>
              {scenarios.map((scenario) => (
                <td key={scenario.id}>
                  <select
                    className={styles.tableInput}
                    value={scenario.freq}
                    onChange={(event) =>
                      setInput(scenario.id, 'freq', event.target.value as Frequency)
                    }
                  >
                    {FREQ_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </td>
              ))}
            </tr>
            <tr className={styles.paymentRow}>
              <th scope="row">Mortgage payment</th>
              {scenarios.map((scenario) => (
                <td key={scenario.id}>
                  <strong>{money(scenario.payment)}</strong>
                  <span className={styles.cellHint}>
                    Stress {scenario.stressRate.toFixed(2)}%: {money(scenario.stressPayment)}/mo
                  </span>
                </td>
              ))}
            </tr>
            {scenarios.some((scenario) => scenario.warnings.length > 0) && (
              <tr>
                <th scope="row">Warnings</th>
                {scenarios.map((scenario) => (
                  <td key={scenario.id}>
                    {scenario.warnings.length > 0 ? (
                      <div className={styles.warningStack}>
                        {scenario.warnings.map((warning) => (
                          <span key={warning}>{warning}</span>
                        ))}
                      </div>
                    ) : (
                      <span className={styles.cellHint}>No warnings</span>
                    )}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
