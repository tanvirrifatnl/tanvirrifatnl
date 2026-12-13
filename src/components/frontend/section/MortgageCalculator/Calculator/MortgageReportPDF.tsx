import { Document, Page, StyleSheet, Text, View, Svg, Path } from '@react-pdf/renderer'

import type {
  AmortizationResult,
  AmortizationRow,
  ClosingCostReportData,
  MonthlyCostReportData,
  MortgageReportPropertyData,
  Ratios,
  RiskCase,
  Scenario,
} from './types'
import { FREQ_OPTIONS, money, pct } from './utils'

type Props = {
  property: MortgageReportPropertyData
  scenario: Scenario
  closingCosts: ClosingCostReportData
  monthlyCosts: MonthlyCostReportData
  ratios: Ratios | null
  riskCases: RiskCase[]
  amortResult: AmortizationResult
  generatedAt: Date
  buyerProfile: string
  downPaymentSource: string
  isNewBuild: boolean
  propertyType: 'house' | 'condo'
}

const BRAND_NAME = 'Tanvir Rifat Real Estate'

const ACCENT = '#d14804'
const ACCENT_SOFT = '#fdf0e8'
const BORDER = '#e8dcd2'
const BORDER_LIGHT = '#f0e7df'
const TEXT_PRIMARY = '#2d2d2a'
const TEXT_MUTED = '#7a706b'
const SURFACE = '#faf7f4'
const WHITE = '#ffffff'
const SUCCESS = '#2e7d32'
const WARNING = '#ed6c02'
const DANGER = '#d32f2f'
const WATERMARK = '#f4ece5'

const LOGO_VIEWBOX = '301.303 61.133 1485.833 889.45'
const LOGO_MAIN_PATH =
  'M1008.156 83.371a43748 43748 0 0 1-75.5 56.371c-25.219 18.788-52.452 39.038-60.518 45l-44.431 32.841c-16.371 12.1-51.622 38.398-78.335 58.441a121404 121404 0 0 1-66.069 49.542c-9.625 7.206-19.964 14.882-22.975 17.059l-5.475 3.958 67.462.257 67.462.257 3.689-2.757c2.028-1.516 11.633-8.607 21.342-15.757 9.71-7.15 26.956-19.955 38.324-28.456 11.369-8.501 26.456-19.633 33.526-24.737 7.071-5.105 23.672-17.274 36.893-27.044a76494 76494 0 0 0 49.144-36.357 14869 14869 0 0 1 44.144-32.559c10.47-7.681 19.573-14.296 20.229-14.702.717-.443 7.463 3.784 16.963 10.631 8.675 6.252 26.572 19.243 39.772 28.869s34.125 24.879 46.5 33.895 35.1 25.597 50.5 36.845a34950 34950 0 0 0 55.5 40.436c15.125 10.991 31.07 22.616 35.433 25.832l7.933 5.847h69.317c38.124 0 69.317-.21 69.317-.466 0-.257-6.187-4.835-13.75-10.173s-22.975-16.54-34.25-24.892a16422 16422 0 0 0-47.5-35.004c-14.85-10.899-31.725-23.186-37.5-27.305s-16.072-11.618-22.883-16.667l-12.384-9.179.196-59.657.195-59.657h-79.095l-.265 30.571-.264 30.571-12-8.591c-6.6-4.726-16.123-11.62-21.163-15.321a18934 18934 0 0 0-24.888-18.23 23317 23317 0 0 1-38.337-28.124c-12.437-9.143-27.787-20.5-34.112-25.238s-11.725-8.602-12-8.588-13.841 10.021-30.147 22.238M301.303 440.077v56.995l85.009.255 85.008.256-.013 226.25-.013 226.25h124.005l.252-226.25.252-226.25 84.75-.256 84.75-.255V383.083h-464zm508 226.506v283.5h120.326l-.701-183-.7-183 2.287.002c1.77.002 2.966 1.304 5.284 5.75 1.647 3.162 6.977 12.723 11.844 21.248s18.104 31.025 29.418 50 25.067 41.925 30.564 51 19.746 32.7 31.664 52.5 34.662 57.825 50.54 84.5 35.452 59.3 43.497 72.5 15.264 25.013 16.043 26.25l1.415 2.25h130.606l-.268-283.5-.268-283.5h-119.803l.422 183.543.423 183.543-1.987-.293c-1.2-.177-3.237-2.47-5.146-5.793-1.738-3.025-9.13-15.85-16.427-28.5-7.298-12.65-18.766-32.225-25.487-43.5a99423 99423 0 0 0-29.531-49.499c-9.522-15.949-19.426-32.374-22.009-36.5-2.582-4.125-9.212-15.151-14.732-24.501s-16.453-27.575-24.295-40.5a19923 19923 0 0 1-26.009-43 28529 28529 0 0 1-31.81-53 33908 33908 0 0 1-22.585-37.75l-2.526-4.25H809.303zm523 .25v283.75l140.5-.257 140.5-.257V837.005l-78.75.121-78.75.121V383.083h-123.5z'
const LOGO_ACCENT_PATH =
  'M969.971 598.394h119.723V711.5H969.971zm684.139 602.636h119.723v113.106H1654.11z'
const LOGO_ACCENT_TRANSFORM = 'translate(13.303 -363.917)'

function BrandLogo({
  width,
  color = TEXT_PRIMARY,
  accent = ACCENT,
}: {
  width: number
  color?: string
  accent?: string
}) {
  const height = (width * 889.45) / 1485.833
  return (
    <Svg width={width} height={height} viewBox={LOGO_VIEWBOX}>
      <Path fill={color} fillRule="evenodd" d={LOGO_MAIN_PATH} />
      <Path fill={accent} d={LOGO_ACCENT_PATH} transform={LOGO_ACCENT_TRANSFORM} />
    </Svg>
  )
}

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: TEXT_PRIMARY,
    lineHeight: 1.4,
    paddingTop: 70,
    paddingHorizontal: 44,
    paddingBottom: 66,
  },

  watermark: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },

  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 44,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    backgroundColor: WHITE,
    zIndex: 10,
  },
  headerLogo: {
    marginRight: 10,
  },
  headerTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 13,
    color: TEXT_PRIMARY,
    letterSpacing: -0.3,
  },
  headerSub: {
    marginLeft: 'auto',
    fontSize: 7.5,
    color: TEXT_MUTED,
  },

  section: {
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 7,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingBottom: 5,
  },
  sectionAccent: {
    width: 3,
    height: 12,
    backgroundColor: ACCENT,
    marginRight: 7,
  },
  sectionTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 9.5,
    color: TEXT_PRIMARY,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },

  card: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 4,
    backgroundColor: SURFACE,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },

  row: {
    flexDirection: 'row',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_LIGHT,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  label: {
    width: 140,
    color: TEXT_MUTED,
    fontSize: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  value: {
    flex: 1,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_PRIMARY,
    fontSize: 9,
  },
  valueAccent: {
    color: ACCENT,
  },
  totalRow: {
    backgroundColor: ACCENT_SOFT,
    marginHorizontal: -12,
    paddingHorizontal: 12,
  },

  twoCol: {
    flexDirection: 'row',
    gap: 14,
  },
  column: {
    flex: 1,
  },

  badge: {
    display: 'flex',
    backgroundColor: ACCENT_SOFT,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
    color: ACCENT,
    marginRight: 6,
  },

  riskGrid: {
    flexDirection: 'row',
    gap: 7,
  },
  riskTile: {
    flex: 1,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 4,
    backgroundColor: WHITE,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  riskTileCurrent: {
    borderColor: ACCENT,
    backgroundColor: ACCENT_SOFT,
  },
  riskLabel: {
    fontSize: 7.5,
    color: TEXT_MUTED,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    fontWeight: 'bold',
  },
  riskRate: {
    marginTop: 4,
    fontFamily: 'Helvetica-Bold',
    fontSize: 14,
    color: ACCENT,
  },
  riskTileCurrentRate: {
    color: ACCENT,
  },
  riskPayment: {
    marginTop: 3,
    fontFamily: 'Helvetica-Bold',
    fontSize: 9,
    color: TEXT_PRIMARY,
  },

  ratioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  ratioPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 3,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
  },
  ratioLabel: {
    width: 50,
    fontSize: 8,
    color: TEXT_MUTED,
    fontWeight: 'bold',
  },
  ratioVal: {
    width: 40,
    fontFamily: 'Helvetica-Bold',
    fontSize: 9,
  },

  riskDetailCol: {
    paddingRight: 4,
  },
  riskDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_LIGHT,
  },
  riskDetailLabel: {
    fontSize: 8,
    color: TEXT_MUTED,
  },
  riskDetailValue: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    color: TEXT_PRIMARY,
  },
  riskDetailLast: {
    borderBottomWidth: 0,
  },

  riskBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  riskBarLabel: {
    width: 55,
    fontSize: 7,
    color: TEXT_MUTED,
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  riskBarTrack: {
    flex: 1,
    height: 10,
    backgroundColor: BORDER_LIGHT,
    borderRadius: 2,
    overflow: 'hidden',
  },
  riskBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  riskBarAmount: {
    width: 55,
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
    color: TEXT_PRIMARY,
    textAlign: 'right',
  },

  table: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 4,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: BORDER_LIGHT,
  },
  tableHeader: {
    backgroundColor: ACCENT_SOFT,
  },
  tableHeaderCell: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7,
    color: ACCENT,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    paddingVertical: 4,
    paddingHorizontal: 4,
    textAlign: 'right',
  },
  tableCell: {
    fontSize: 7.5,
    paddingVertical: 3,
    paddingHorizontal: 4,
    textAlign: 'right',
  },
  tableCellYear: {
    width: '10%',
    textAlign: 'left',
  },
  tableCellMoney: {
    width: '22.5%',
  },
  renewalRow: {
    backgroundColor: '#fff8e0',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_LIGHT,
  },
  renewalText: {
    fontSize: 7,
    color: '#92600e',
    fontStyle: 'italic',
  },
  termTotalRow: {
    backgroundColor: ACCENT_SOFT,
    marginHorizontal: 0,
  },
  termTotalCell: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    paddingVertical: 3,
    paddingHorizontal: 4,
    textAlign: 'right',
  },
  grandTotalRow: {
    backgroundColor: '#ebe2da',
    marginHorizontal: 0,
  },
  grandTotalCell: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    paddingVertical: 3,
    paddingHorizontal: 4,
    textAlign: 'right',
    color: ACCENT,
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 44,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  footerText: {
    fontSize: 7.5,
    color: TEXT_MUTED,
  },
})

function ratioStyle(val: number, limit: number) {
  if (val > limit) return { color: DANGER, bg: '#fce4e4' }
  if (val > limit - 4) return { color: WARNING, bg: '#fff0e0' }
  return { color: SUCCESS, bg: '#e3f0e3' }
}

function formatDate(date: Date) {
  return date.toLocaleString('en-CA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function frequencyLabel(value: Scenario['freq']) {
  return FREQ_OPTIONS.find((option) => option.value === value)?.label ?? value
}

function buyerProfileLabel(value: string) {
  return value === 'firstTime' ? 'First-time buyer' : 'Repeat buyer'
}

function downPaymentSourceLabel(value: string) {
  return value === 'nonTraditional' ? 'Non-traditional' : 'Traditional'
}

function AmortTable({ rows, termTotals, fullTotals, termYrs }: {
  rows: AmortizationRow[]
  termTotals: AmortizationResult['termTotals']
  fullTotals: AmortizationResult['fullTotals']
  termYrs: number
}) {
  const termRows = rows.filter((r) => r.inTerm)
  const laterRows = rows.filter((r) => !r.inTerm)

  return (
    <View style={styles.table}>
      <View style={[styles.tableRow, styles.tableHeader]}>
        <Text style={[styles.tableHeaderCell, styles.tableCellYear]}>Year</Text>
        <Text style={[styles.tableHeaderCell, styles.tableCellMoney]}>Total paid</Text>
        <Text style={[styles.tableHeaderCell, styles.tableCellMoney]}>Principal</Text>
        <Text style={[styles.tableHeaderCell, styles.tableCellMoney]}>Interest</Text>
        <Text style={[styles.tableHeaderCell, styles.tableCellMoney]}>Balance</Text>
      </View>
      {termRows.map((r) => (
        <View key={r.year} style={styles.tableRow} wrap={false}>
          <Text style={[styles.tableCell, styles.tableCellYear]}>{r.year}</Text>
          <Text style={[styles.tableCell, styles.tableCellMoney]}>{money(r.paid)}</Text>
          <Text style={[styles.tableCell, styles.tableCellMoney]}>{money(r.principal)}</Text>
          <Text style={[styles.tableCell, styles.tableCellMoney]}>{money(r.interest)}</Text>
          <Text style={[styles.tableCell, styles.tableCellMoney]}>{money(r.balance)}</Text>
        </View>
      ))}
      <View style={[styles.tableRow, styles.termTotalRow]} wrap={false}>
        <Text style={[styles.termTotalCell, styles.tableCellYear]}>Term ({termYrs}yr)</Text>
        <Text style={[styles.termTotalCell, styles.tableCellMoney]}>{money(termTotals.paid)}</Text>
        <Text style={[styles.termTotalCell, styles.tableCellMoney]}>{money(termTotals.principal)}</Text>
        <Text style={[styles.termTotalCell, styles.tableCellMoney]}>{money(termTotals.interest)}</Text>
        <Text style={[styles.termTotalCell, styles.tableCellMoney]}>{money(termTotals.balance)}</Text>
      </View>
      {laterRows.length > 0 && (
        <View style={styles.renewalRow} wrap={false}>
          <Text style={styles.renewalText}>
            ↔ Mortgage renews here — you&apos;ll choose a new rate based on what&apos;s available at that time.
          </Text>
        </View>
      )}
      {laterRows.map((r) => (
        <View key={r.year} style={styles.tableRow} wrap={false}>
          <Text style={[styles.tableCell, styles.tableCellYear]}>{r.year}</Text>
          <Text style={[styles.tableCell, styles.tableCellMoney]}>{money(r.paid)}</Text>
          <Text style={[styles.tableCell, styles.tableCellMoney]}>{money(r.principal)}</Text>
          <Text style={[styles.tableCell, styles.tableCellMoney]}>{money(r.interest)}</Text>
          <Text style={[styles.tableCell, styles.tableCellMoney]}>{money(r.balance)}</Text>
        </View>
      ))}
      <View style={[styles.tableRow, styles.grandTotalRow]} wrap={false}>
        <Text style={[styles.grandTotalCell, styles.tableCellYear]}>Grand total</Text>
        <Text style={[styles.grandTotalCell, styles.tableCellMoney]}>{money(fullTotals.paid)}</Text>
        <Text style={[styles.grandTotalCell, styles.tableCellMoney]}>{money(fullTotals.principal)}</Text>
        <Text style={[styles.grandTotalCell, styles.tableCellMoney]}>{money(fullTotals.interest)}</Text>
        <Text style={[styles.grandTotalCell, styles.tableCellMoney]}>{money(fullTotals.balance)}</Text>
      </View>
    </View>
  )
}

function RiskBarChart({ riskCases }: { riskCases: RiskCase[] }) {
  const maxP = Math.max(...riskCases.map((x) => x.payment), 1)

  function barColor(c: RiskCase) {
    if (c.color === 'up') return DANGER
    if (c.color === 'down') return SUCCESS
    if (c.color === 'current') return ACCENT
    return TEXT_MUTED
  }

  return (
    <View style={{ marginTop: 8 }}>
      {riskCases.map((c) => (
        <View key={c.label} style={styles.riskBarRow}>
          <Text style={styles.riskBarLabel}>{c.label}</Text>
          <View style={styles.riskBarTrack}>
            <View style={[styles.riskBarFill, { width: `${Math.max(4, (c.payment / maxP) * 100)}%`, backgroundColor: barColor(c) }]} />
          </View>
          <Text style={styles.riskBarAmount}>{money(c.payment)}/mo</Text>
        </View>
      ))}
    </View>
  )
}

export default function MortgageReportPDF({
  property,
  scenario,
  closingCosts,
  monthlyCosts,
  ratios,
  riskCases,
  amortResult,
  generatedAt,
  buyerProfile,
  downPaymentSource,
  isNewBuild,
  propertyType,
}: Props) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.watermark} fixed>
          <BrandLogo width={340} color={WATERMARK} accent={WATERMARK} />
        </View>

        <View style={styles.header} fixed>
          <View style={styles.headerLogo}>
            <BrandLogo width={38} />
          </View>
          <Text style={styles.headerTitle}>Mortgage Report</Text>
          <Text style={styles.headerSub}>{BRAND_NAME} — {formatDate(generatedAt)}</Text>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.column}>
            <View style={styles.section} wrap={false}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>Property</Text>
              </View>
              <View style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.label}>Purchase price</Text>
                  <Text style={styles.value}>{money(property.purchasePrice)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>City</Text>
                  <Text style={styles.value}>{property.city}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Service level</Text>
                  <Text style={styles.value}>{property.serviceLevel}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Assessed value</Text>
                  <Text style={styles.value}>{money(property.assessedValue)}</Text>
                </View>
                <View style={styles.rowLast}>
                  <Text style={styles.label}>Annual tax</Text>
                  <Text style={styles.value}>{money(property.annualPropertyTax)}</Text>
                </View>
              </View>
            </View>
          </View>
          <View style={styles.column}>
            <View style={styles.section} wrap={false}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>Scenario & Buyer</Text>
              </View>
              <View style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.label}>Scenario</Text>
                  <Text style={styles.value}>
                    <Text style={styles.badge}>{scenario.pctDown.toFixed(0)}%</Text>
                    {scenario.label}
                  </Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Down payment</Text>
                  <Text style={styles.value}>
                    {money(scenario.down)} ({pct(scenario.pctDown)})
                  </Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Rate</Text>
                  <Text style={styles.value}>{pct(scenario.rate)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Term</Text>
                  <Text style={styles.value}>{scenario.term} years</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Amortization</Text>
                  <Text style={styles.value}>{scenario.amort} years</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Frequency</Text>
                  <Text style={styles.value}>{frequencyLabel(scenario.freq)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Buyer profile</Text>
                  <Text style={styles.value}>{buyerProfileLabel(buyerProfile)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Down payment source</Text>
                  <Text style={styles.value}>{downPaymentSourceLabel(downPaymentSource)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Property type</Text>
                  <Text style={styles.value}>{propertyType === 'condo' ? 'Condo' : 'House'}</Text>
                </View>
                <View style={styles.rowLast}>
                  <Text style={styles.label}>New construction</Text>
                  <Text style={styles.value}>{isNewBuild ? 'Yes' : 'No'}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section} wrap={false}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>Mortgage Breakdown</Text>
          </View>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Base mortgage</Text>
              <Text style={styles.value}>{money(scenario.base)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>CMHC premium</Text>
              <Text style={styles.value}>{money(scenario.insurance)}</Text>
            </View>
            <View style={[styles.row, styles.rowLast, styles.totalRow]}>
              <Text style={styles.label}>Total mortgage</Text>
              <Text style={[styles.value, styles.valueAccent]}>{money(scenario.total)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.column}>
            <View style={styles.section} wrap={false}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>Cash To Close</Text>
              </View>
              <View style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.label}>Down payment</Text>
                  <Text style={styles.value}>{money(closingCosts.downPayment)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Deed registration</Text>
                  <Text style={styles.value}>{money(closingCosts.deedRegistration)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Mortgage registration</Text>
                  <Text style={styles.value}>{money(closingCosts.mortgageRegistration)}</Text>
                </View>
                {closingCosts.hst > 0 && (
                  <View style={styles.row}>
                    <Text style={styles.label}>HST on new build</Text>
                    <Text style={styles.value}>{money(closingCosts.hst)}</Text>
                  </View>
                )}
                <View style={styles.row}>
                  <Text style={styles.label}>Legal fees</Text>
                  <Text style={styles.value}>{money(closingCosts.legalFees)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Title insurance</Text>
                  <Text style={styles.value}>{money(closingCosts.titleInsurance)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Inspection</Text>
                  <Text style={styles.value}>{money(closingCosts.inspection)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Appraisal</Text>
                  <Text style={styles.value}>{money(closingCosts.appraisal)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Other allowance</Text>
                  <Text style={styles.value}>{money(closingCosts.otherAllowance)}</Text>
                </View>
                {closingCosts.condoCertificate > 0 && (
                  <View style={styles.row}>
                    <Text style={styles.label}>Condo certificate</Text>
                    <Text style={styles.value}>{money(closingCosts.condoCertificate)}</Text>
                  </View>
                )}
                <View style={[styles.row, styles.rowLast, styles.totalRow]}>
                  <Text style={styles.label}>Cash needed</Text>
                  <Text style={[styles.value, styles.valueAccent]}>
                    {money(closingCosts.total)}
                  </Text>
                </View>
              </View>
            </View>
          </View>
          <View style={styles.column}>
            <View style={styles.section} wrap={false}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>Monthly Costs</Text>
              </View>
              <View style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.label}>Mortgage payment</Text>
                  <Text style={styles.value}>{money(monthlyCosts.mortgagePayment)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Property tax</Text>
                  <Text style={styles.value}>{money(monthlyCosts.propertyTax)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Utilities</Text>
                  <Text style={styles.value}>{money(monthlyCosts.utilities)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Insurance</Text>
                  <Text style={styles.value}>{money(monthlyCosts.insurance)}</Text>
                </View>
                {monthlyCosts.condoFees > 0 && (
                  <View style={styles.row}>
                    <Text style={styles.label}>Condo fees</Text>
                    <Text style={styles.value}>{money(monthlyCosts.condoFees)}</Text>
                  </View>
                )}
                <View style={styles.row}>
                  <Text style={styles.label}>Other debt</Text>
                  <Text style={styles.value}>{money(monthlyCosts.otherDebt)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Phone</Text>
                  <Text style={styles.value}>{money(monthlyCosts.phone)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Cable</Text>
                  <Text style={styles.value}>{money(monthlyCosts.cable)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Internet</Text>
                  <Text style={styles.value}>{money(monthlyCosts.internet)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Other monthly</Text>
                  <Text style={styles.value}>{money(monthlyCosts.otherMonthly)}</Text>
                </View>
                <View style={[styles.row, styles.rowLast, styles.totalRow]}>
                  <Text style={styles.label}>Total</Text>
                  <Text style={[styles.value, styles.valueAccent]}>
                    {money(monthlyCosts.total)}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section} wrap={false}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>Qualifying Ratios</Text>
          </View>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Annual income</Text>
              <Text style={styles.value}>{money(ratios ? ratios.monthlyIncome * 12 : 0)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Stress rate</Text>
              <Text style={styles.value}>{pct(scenario.stressRate)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>GDS</Text>
              <View style={styles.ratioRow}>
                {ratios && <Text style={styles.ratioVal}>{pct(ratios.gds)}</Text>}
                {ratios && (
                  <View
                    style={[
                      styles.ratioPill,
                      {
                        backgroundColor: ratioStyle(ratios.gds, 39).bg,
                        color: ratioStyle(ratios.gds, 39).color,
                      },
                    ]}
                  >
                    <Text>{ratios.gds <= 39 ? '\u2713 Under 39%' : '\u2717 Over 39%'}</Text>
                  </View>
                )}
              </View>
            </View>
            <View style={styles.rowLast}>
              <Text style={styles.label}>TDS</Text>
              <View style={styles.ratioRow}>
                {ratios && <Text style={styles.ratioVal}>{pct(ratios.tds)}</Text>}
                {ratios && (
                  <View
                    style={[
                      styles.ratioPill,
                      {
                        backgroundColor: ratioStyle(ratios.tds, 44).bg,
                        color: ratioStyle(ratios.tds, 44).color,
                      },
                    ]}
                  >
                    <Text>{ratios.tds <= 44 ? '\u2713 Under 44%' : '\u2717 Over 44%'}</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section} wrap={false}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>Interest Rate Risk</Text>
          </View>
          <View style={styles.card}>
            <View style={styles.twoCol}>
              <View style={styles.riskDetailCol}>
                <View style={styles.riskDetailRow}>
                  <Text style={styles.riskDetailLabel}>Mortgage today</Text>
                  <Text style={styles.riskDetailValue}>{money(scenario.total)}</Text>
                </View>
                <View style={styles.riskDetailRow}>
                  <Text style={styles.riskDetailLabel}>Principal paid (term)</Text>
                  <Text style={styles.riskDetailValue}>{money(amortResult.termTotals.principal)}</Text>
                </View>
                <View style={styles.riskDetailRow}>
                  <Text style={styles.riskDetailLabel}>Balance at term end</Text>
                  <Text style={styles.riskDetailValue}>{money(amortResult.termTotals.balance)}</Text>
                </View>
                <View style={[styles.riskDetailRow, styles.riskDetailLast]}>
                  <Text style={styles.riskDetailLabel}>Remaining amortization</Text>
                  <Text style={styles.riskDetailValue}>{Math.max(1, scenario.amort - scenario.term)} yr</Text>
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.riskGrid}>
                  {riskCases.map((riskCase) => (
                    <View
                      key={riskCase.label}
                      style={[
                        styles.riskTile,
                        riskCase.color === 'current' ? styles.riskTileCurrent : {},
                      ]}
                    >
                      <Text style={styles.riskLabel}>{riskCase.label}</Text>
                      <Text
                        style={[
                          styles.riskRate,
                          riskCase.color === 'current' ? styles.riskTileCurrentRate : {},
                        ]}
                      >
                        {riskCase.rate.toFixed(2)}%
                      </Text>
                      <Text style={styles.riskPayment}>{money(riskCase.payment)}/mo</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
            <RiskBarChart riskCases={riskCases} />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>Amortization Schedule</Text>
          </View>
          <View style={styles.card}>
            <AmortTable
              rows={amortResult.rows}
              termTotals={amortResult.termTotals}
              fullTotals={amortResult.fullTotals}
              termYrs={scenario.term}
            />
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>{BRAND_NAME}</Text>
          <Text
            style={styles.footerText}
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  )
}
