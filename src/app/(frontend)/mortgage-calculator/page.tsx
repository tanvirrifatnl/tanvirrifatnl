import type { Metadata } from 'next'
import { getPayload } from 'payload'
import config from '@payload-config'
import Hero from '@/components/frontend/section/MortgageCalculator/Hero'
import Calculator from '@/components/frontend/section/MortgageCalculator/Calculator'
import { CITIES } from '@/components/frontend/section/MortgageCalculator/Calculator/utils'
import type {
  CalculatorSettings,
  CityData,
  CityKey,
  ServiceLevel,
} from '@/components/frontend/section/MortgageCalculator/Calculator/types'
import Banner from '@/components/frontend/ui/Banner'

export const metadata: Metadata = {
  title: 'Mortgage Calculator',
  description:
    'Estimate your monthly mortgage payments with Newfoundland-specific property tax and utility rates. Free, no sign-up needed.',
}

export const dynamic = 'force-dynamic'

const cityKeys: CityKey[] = ['stjohns', 'mountpearl', 'paradise', 'cbs', 'cornerbrook']
const serviceLevels: ServiceLevel[] = ['full', 'partial', 'none']

type RawMunicipality = {
  city?: string | null
  label?: string | null
  millRates?: Partial<Record<ServiceLevel, number | null>> | null
  waterSewerAnnual?: Partial<Record<ServiceLevel, number | null>> | null
}

type RawMortgageCalculatorSettings = {
  defaultMortgageRate?: number | null
  defaultTermYears?: number | null
  defaultAmortizationYears?: number | null
  municipalities?: RawMunicipality[] | null
}

function numberOrUndefined(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function numberOrFallback(value: unknown, fallback: number): number {
  return numberOrUndefined(value) ?? fallback
}

function normalizeCity(row: RawMunicipality, fallback: CityData): CityData {
  return {
    label: row.label?.trim() || fallback.label,
    mill: Object.fromEntries(
      serviceLevels.map(level => [
        level,
        numberOrFallback(row.millRates?.[level], fallback.mill[level]),
      ]),
    ) as Record<ServiceLevel, number>,
    ws: Object.fromEntries(
      serviceLevels.map(level => [
        level,
        numberOrFallback(row.waterSewerAnnual?.[level], fallback.ws[level]),
      ]),
    ) as Record<ServiceLevel, number>,
  }
}

function normalizeSettings(raw: RawMortgageCalculatorSettings | null | undefined): CalculatorSettings | undefined {
  if (!raw) return undefined

  const cities: Partial<Record<CityKey, CityData>> = {}

  for (const row of raw.municipalities ?? []) {
    const city = row.city as CityKey | undefined
    if (!city || !cityKeys.includes(city)) continue

    cities[city] = normalizeCity(row, CITIES[city])
  }

  return {
    defaultMortgageRate: numberOrUndefined(raw.defaultMortgageRate),
    defaultTermYears: numberOrUndefined(raw.defaultTermYears),
    defaultAmortizationYears: numberOrUndefined(raw.defaultAmortizationYears),
    cities,
  }
}

async function getMortgageCalculatorSettings(): Promise<CalculatorSettings | undefined> {
  try {
    const payload = await getPayload({ config })
    const settings = await payload.findGlobal({
      slug: 'mortgage-calculator-settings',
      depth: 0,
    })

    return normalizeSettings(settings as RawMortgageCalculatorSettings)
  } catch {
    return undefined
  }
}

export default async function MortgageCalculatorPage() {
  const settings = await getMortgageCalculatorSettings()

  return (
    <main>
      <Calculator settings={settings} />
      <Banner
        variant="card"
        eyebrow="Let's talk numbers"
        title="Want me to walk you through your mortgage options?"
        description="I work with trusted mortgage partners who can help you understand your budget, compare rates, and get pre-approved - so you can buy with confidence."
        primaryCtaLabel="Let's Chat"
        primaryCtaHref="/contact"
      />
    </main>
  )
}
