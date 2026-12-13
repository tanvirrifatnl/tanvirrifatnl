'use client'
import { useMemo } from 'react'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import styles from './index.module.css'
import type { AmortizationResult, Scenario } from './types'
import { amortizeByYear, money } from './utils'

type Props = {
  scenarios: Scenario[]
  selectedId: string
  onSelectChange: (id: string) => void
  amortResult?: AmortizationResult | null
}

function rowHtml(year: number, paid: number, principal: number, interest: number, balance: number) {
  return (
    <tr key={year}>
      <td>{year}</td>
      <td>{money(paid)}</td>
      <td>{money(principal)}</td>
      <td>{money(interest)}</td>
      <td>{money(balance)}</td>
    </tr>
  )
}

function ChartLegend() {
  return (
    <div className={styles.chartLegend}>
      <span>
        <i className={styles.legendCircle} style={{ background: '#0878a5' }} />
        Interest
      </span>
      <span>
        <i className={styles.legendCircle} style={{ background: '#50b978' }} />
        Principal
      </span>
      <span>
        <i className={styles.legendLine} style={{ background: '#f49a16' }} />
        Balance
      </span>
    </div>
  )
}

function AmortizationChart({ amortResult }: { amortResult: AmortizationResult }) {
  const chartData = amortResult.rows.map((row) => ({
    balance: Math.round(row.balance),
    interest: Math.round(row.interest),
    paid: Math.round(row.paid),
    principal: Math.round(row.principal),
    year: row.year,
  }))

  const maxBalance = Math.max(...chartData.map((d) => d.balance))
  const maxPayment = Math.max(...chartData.map((d) => d.interest + d.principal))

  const balanceStep = 80000
  const paymentStep = 5000
  const balanceMax = Math.ceil((maxBalance * 1.08) / balanceStep) * balanceStep
  const paymentMax = Math.ceil((maxPayment * 1.03) / paymentStep) * paymentStep

  const balanceTicks = Array.from(
    { length: balanceMax / balanceStep + 1 },
    (_, i) => i * balanceStep,
  )
  const paymentTicks = Array.from(
    { length: paymentMax / paymentStep + 1 },
    (_, i) => i * paymentStep,
  )

  const xTicks = chartData
    .filter((row, index) => row.year % 5 === 0 || index === chartData.length - 1)
    .map((row) => row.year)

  const formatAxisMoney = (value: number) =>
    `$${Math.round(value).toLocaleString('en-CA')}`

  return (
    <div className={styles.amortChart} aria-label="Amortization chart by year">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={chartData}
          margin={{ top: 20, right: 100, bottom: 58, left: 100 }}
          barCategoryGap="38%"
        >
          <CartesianGrid stroke="var(--chart-grid)" strokeWidth={1} vertical={false} />
          <XAxis
            dataKey="year"
            ticks={xTicks}
            interval={0}
            tick={{ fill: 'var(--text-primary)', fontSize: 18, fontWeight: 400 }}
            tickLine={{ stroke: 'var(--chart-grid)' }}
            axisLine={{ stroke: 'var(--chart-axis)', strokeWidth: 1 }}
            padding={{ left: 0, right: 0 }}
          />
          <YAxis
            yAxisId="balance"
            domain={[0, balanceMax]}
            ticks={balanceTicks}
            tickFormatter={formatAxisMoney}
            allowDataOverflow
            tick={{ fill: 'var(--text-primary)', fontSize: 18, fontWeight: 400 }}
            tickLine={false}
            axisLine={false}
            label={{
              angle: -90,
              fill: 'var(--text-muted)',
              fontSize: 17,
              fontWeight: 500,
              position: 'left',
              value: 'Balance',
            }}
            width={112}
          />
          <YAxis
            yAxisId="payment"
            orientation="right"
            domain={[0, paymentMax]}
            ticks={paymentTicks}
            tickFormatter={formatAxisMoney}
            allowDataOverflow
            tick={{ fill: 'var(--text-primary)', fontSize: 18, fontWeight: 400 }}
            tickLine={false}
            axisLine={false}
            label={{
              angle: 90,
              fill: 'var(--text-muted)',
              fontSize: 17,
              fontWeight: 500,
              position: 'right',
              value: 'Payment',
            }}
            width={112}
          />
          <Tooltip
            formatter={(_value, name) => {
              const val = typeof _value === 'number' ? _value : Number(_value ?? 0)
              return [
                money(val),
                name === 'Balance'
                  ? 'Balance'
                  : name === 'Principal'
                    ? 'Principal paid'
                    : 'Interest paid',
              ]
            }}
            labelFormatter={(year) => `Year ${year}`}
          />
          <Bar
            yAxisId="payment"
            dataKey="principal"
            name="Principal"
            stackId="paid"
            fill="#50b978"
            legendType="circle"
            maxBarSize={20}
            isAnimationActive={false}
          />
          <Bar
            yAxisId="payment"
            dataKey="interest"
            name="Interest"
            stackId="paid"
            fill="#0878a5"
            legendType="circle"
            maxBarSize={20}
            isAnimationActive={false}
          />
          <Line
            yAxisId="balance"
            type="linear"
            dataKey="balance"
            name="Balance"
            stroke="#f49a16"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, fill: '#ffffff', stroke: '#f49a16', strokeWidth: 2 }}
            legendType="line"
            isAnimationActive={false}
          />
          <Legend content={<ChartLegend />} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function AmortizationSchedule({
  scenarios,
  selectedId,
  onSelectChange,
  amortResult: providedAmortResult,
}: Props) {
  const s = scenarios.find((x) => x.id === selectedId) || scenarios[0]

  const computedAmortResult = useMemo(() => {
    if (providedAmortResult !== undefined) return null
    if (!s || s.invalid) return null
    return amortizeByYear(s.total, s.rate, s.payment, s.amort, s.term, s.freq)
  }, [s, providedAmortResult])

  const amortResult = providedAmortResult !== undefined ? providedAmortResult : computedAmortResult

  const scenarioOpts = scenarios.map((sc) => ({
    value: sc.id,
    label: `${sc.label} (${sc.pctDown.toFixed(0)}% down)`,
  }))

  return (
    <details className={`${styles.card} ${styles.section}`} open>
      <summary className={styles.panelToggle}>
        <div>
          <h2>Amortization schedule</h2>
          <p>Year-by-year principal, interest, and balance</p>
        </div>
        <span className={styles.chevron}>⌃</span>
      </summary>
      <div className={styles.cardBody}>
        {!s || !amortResult ? (
          <p className={styles.note}>Select a valid scenario to see the amortization schedule.</p>
        ) : (
          <>
            <div className={styles.amortHeaderTools}>
              <div>
                <span className={styles.asideLabel}>Scenario</span>
                <select
                  className={styles.asideInputFull}
                  value={selectedId}
                  onChange={(e) => onSelectChange(e.target.value)}
                >
                  {scenarioOpts.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                {s.warnings.map((w, i) => (
                  <div key={i} className={`${styles.alert} ${styles.danger}`}>
                    {w}
                  </div>
                ))}
              </div>
            </div>

            <AmortizationChart amortResult={amortResult} />

            <div className={styles.tableWrap}>
              <table className={styles.amortTable}>
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Total paid</th>
                    <th>Principal</th>
                    <th>Interest</th>
                    <th>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const termRows = amortResult.rows.filter((r) => r.inTerm)
                    const laterRows = amortResult.rows.filter((r) => !r.inTerm)
                    return (
                      <>
                        {termRows.map((r) => rowHtml(r.year, r.paid, r.principal, r.interest, r.balance))}
                        {termRows.length > 0 && (
                          <tr className={styles.termTotal}>
                            <td>Term total ({s.term}yr)</td>
                            <td>{money(amortResult.termTotals.paid)}</td>
                            <td>{money(amortResult.termTotals.principal)}</td>
                            <td>{money(amortResult.termTotals.interest)}</td>
                            <td>{money(amortResult.termTotals.balance)}</td>
                          </tr>
                        )}
                        {laterRows.length > 0 && (
                          <tr>
                            <td colSpan={5} style={{ padding: 0 }}>
                              <div className={styles.renewalNotice}>
                                ↔ Mortgage renews here — you&apos;ll choose a new rate based on what&apos;s available at
                                that time.
                              </div>
                            </td>
                          </tr>
                        )}
                        {laterRows.map((r) => rowHtml(r.year, r.paid, r.principal, r.interest, r.balance))}
                      </>
                    )
                  })()}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Grand total</td>
                    <td>{money(amortResult.fullTotals.paid)}</td>
                    <td>{money(amortResult.fullTotals.principal)}</td>
                    <td>{money(amortResult.fullTotals.interest)}</td>
                    <td>{money(amortResult.fullTotals.balance)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>
    </details>
  )
}
