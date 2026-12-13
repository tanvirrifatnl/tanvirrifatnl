import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import AmortizationSchedule from './AmortizationSchedule'
import ClosingCosts from './ClosingCosts'
import InterestRateRisk from './InterestRateRisk'
import type { AmortizationResult, RiskCase, Scenario } from './types'

const scenario: Scenario = {
  id: 's1',
  label: 'Scenario 1',
  kind: 'minimum',
  down: 25000,
  rate: 4.09,
  term: 5,
  amort: 25,
  freq: 'monthly',
  pctDown: 5,
  base: 475000,
  ltv: 0.95,
  insured: true,
  premRate: 0.04,
  insurance: 19000,
  total: 494000,
  payment: 2620,
  monthlyPayment: 2620,
  invalid: false,
  warnings: [],
  stressPayment: 3200,
  stressRate: 6.09,
}

const amortResult: AmortizationResult = {
  rows: [
    {
      year: 2026,
      paid: 31000,
      principal: 12000,
      interest: 19000,
      balance: 482000,
      inTerm: true,
    },
  ],
  termTotals: {
    paid: 123456,
    principal: 45000,
    interest: 78456,
    balance: 449000,
  },
  fullTotals: {
    paid: 789000,
    principal: 494000,
    interest: 295000,
    balance: 0,
  },
}

describe('mortgage calculator report data', () => {
  it('emits a full closing-cost breakdown', async () => {
    const onCloseData = vi.fn()

    render(
      <ClosingCosts
        closeType="condo"
        isFirstTimeBuyer={false}
        isNewBuild={false}
        onCloseData={onCloseData}
        onCloseTypeChange={() => {}}
        onSelectChange={() => {}}
        purchasePrice={500000}
        scenarios={[scenario]}
        selectedId="s1"
      />,
    )

    await waitFor(() => {
      expect(onCloseData).toHaveBeenCalledWith(
        expect.objectContaining({
          appraisal: 300,
          condoCertificate: 200,
          downPayment: 25000,
          inspection: 500,
          legalFees: 1000,
          mortgageRegistration: expect.any(Number),
          otherAllowance: 0,
          titleInsurance: 900,
          total: expect.any(Number),
        }),
      )
    })
  })

  it('renders provided interest-risk cases without relying on internal labels', () => {
    const riskCases: RiskCase[] = [
      { color: 'current', label: 'Provided renewal case', payment: 3333, rate: 7.25 },
    ]

    render(
      <InterestRateRisk
        amortResult={amortResult}
        onSelectChange={() => {}}
        riskCases={riskCases}
        scenarios={[scenario]}
        selectedId="s1"
      />,
    )

    expect(screen.getAllByText('Provided renewal case')).toHaveLength(2)
    expect(screen.getByText('7.25%')).toBeTruthy()
  })

  it('renders provided amortization totals', () => {
    render(
      <AmortizationSchedule
        amortResult={amortResult}
        onSelectChange={() => {}}
        scenarios={[scenario]}
        selectedId="s1"
      />,
    )

    expect(screen.getByText('$123,456')).toBeTruthy()
    expect(screen.getByText('$789,000')).toBeTruthy()
  })
})
