import { describe, expect, it } from 'vitest'
import {
  buildScenario,
  calcPayment,
  CITIES,
  cmhcRate,
  computeMonthlyTax,
  computeRatios,
  minDown,
  nlHstNewBuild,
  stressRate,
} from './utils'
import type { ScenarioInputs, ScenarioSeed } from './types'

const seed: ScenarioSeed = {
  id: 's1',
  label: 'Scenario 1',
  kind: 'minimum',
  rate: 4,
  term: 5,
  amort: 25,
  freq: 'monthly',
}

describe('mortgage calculator utilities', () => {
  it('calculates Canadian minimum down payment tiers including the $1.5M boundary', () => {
    expect(minDown(500000)).toBe(25000)
    expect(minDown(600000)).toBe(35000)
    expect(minDown(1499999)).toBeCloseTo(124999.9, 1)
    expect(minDown(1500000)).toBe(300000)
  })

  it('applies CMHC premium tiers and rejects LTV above 95%', () => {
    expect(cmhcRate(0.8, 25)).toBe(0)
    expect(cmhcRate(0.85, 25)).toBe(0.028)
    expect(cmhcRate(0.9, 25)).toBe(0.031)
    expect(cmhcRate(0.95, 25)).toBe(0.04)
    expect(cmhcRate(0.95, 30)).toBe(0.042)
    expect(cmhcRate(0.95, 25, 'nonTraditional')).toBe(0.045)
    expect(cmhcRate(0.95, 30, 'nonTraditional')).toBe(0.047)
    expect(Number.isNaN(cmhcRate(0.951, 25))).toBe(true)
  })

  it('builds insured scenarios with premium added to the mortgage principal', () => {
    const inputs: ScenarioInputs = {
      down: 20000,
      rate: 4,
      term: 5,
      amort: 25,
      freq: 'monthly',
    }
    const scenario = buildScenario(seed, inputs, 400000, false, false)

    expect(scenario.base).toBe(380000)
    expect(scenario.insured).toBe(true)
    expect(scenario.insurance).toBe(15200)
    expect(scenario.total).toBe(395200)
    expect(scenario.invalid).toBe(false)
  })

  it('invalidates insured scenarios at or above $1.5M unless down payment is at least 20%', () => {
    const inputs: ScenarioInputs = {
      down: 125000,
      rate: 4,
      term: 5,
      amort: 25,
      freq: 'monthly',
    }
    const scenario = buildScenario(seed, inputs, 1500000, false, false)

    expect(scenario.invalid).toBe(true)
    expect(scenario.warnings).toContain('Homes $1.5M or more require at least 20% down.')
  })

  it('uses Canadian semi-annual compounding and accelerated payment equivalents', () => {
    const monthly = calcPayment(395200, 4, 25, 'monthly')
    const acceleratedBiweekly = calcPayment(395200, 4, 25, 'acceleratedBiweekly')

    expect(monthly).toBeGreaterThan(2000)
    expect(acceleratedBiweekly).toBeCloseTo(monthly / 2, 6)
  })

  it('calculates stress rate and qualifying ratios', () => {
    expect(stressRate(2.99)).toBe(5.25)
    expect(stressRate(5)).toBe(7)

    const ratios = computeRatios(2300, 2800, 120000, 438, 185, 400, 250)
    expect(ratios?.gds).toBeCloseTo(36.23, 2)
    expect(ratios?.tds).toBeCloseTo(38.73, 2)
  })

  it('estimates NL new-build HST with standard federal rebate phase-out only', () => {
    expect(nlHstNewBuild(300000)).toBe(39600)
    expect(nlHstNewBuild(400000)).toBe(56850)
    expect(nlHstNewBuild(450000)).toBe(67500)
  })

  it('estimates NL first-time buyer new-build HST with the federal FTHB rebate', () => {
    expect(nlHstNewBuild(300000, true)).toBe(30000)
    expect(nlHstNewBuild(1000000, true)).toBe(100000)
    expect(nlHstNewBuild(1250000, true)).toBe(162500)
    expect(nlHstNewBuild(1500000, true)).toBe(225000)
  })

  it('keeps verified Newfoundland municipal rate defaults precise', () => {
    expect(CITIES.stjohns.mill.full).toBe(9.1)
    expect(CITIES.stjohns.ws.full).toBe(700)
    expect(CITIES.mountpearl.mill.full).toBe(7.7)
    expect(CITIES.mountpearl.ws.full).toBe(625)
    expect(CITIES.paradise.mill.full).toBe(7.4)
    expect(CITIES.paradise.ws.partial).toBe(312.5)
    expect(CITIES.cbs.mill.full).toBe(7.6)
    expect(CITIES.cbs.ws.full).toBe(665)
  })

  it('calculates monthly property tax from mill rate, assessment, and annual service fees', () => {
    expect(computeMonthlyTax(500000, CITIES.stjohns.mill.full, CITIES.stjohns.ws.full)).toBe(438)
    expect(computeMonthlyTax(500000, CITIES.paradise.mill.partial, CITIES.paradise.ws.partial)).toBe(334)
    expect(computeMonthlyTax(500000, CITIES.mountpearl.mill.full, CITIES.mountpearl.ws.full)).toBe(373)
  })
})
