import type { GlobalConfig } from 'payload'

import { isAdminOrSuperuser } from '@/access/roles'

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL
const SECRET = process.env.REVALIDATION_SECRET

const cityOptions = [
  { label: "St. John's", value: 'stjohns' },
  { label: 'Mount Pearl', value: 'mountpearl' },
  { label: 'Paradise', value: 'paradise' },
  { label: 'Conception Bay South', value: 'cbs' },
  { label: 'Corner Brook', value: 'cornerbrook' },
]

const defaultMunicipalities = [
  {
    city: 'stjohns',
    label: "St. John's",
    source: "City of St. John's 2026 Tax Rates",
    lastVerified: '2026-06-16',
    millRates: { full: 9.1, partial: 8.6, none: 8.1 },
    waterSewerAnnual: { full: 700, partial: 350, none: 0 },
  },
  {
    city: 'mountpearl',
    label: 'Mount Pearl',
    source: 'Mount Pearl 2026 Schedule of Rates and Fees',
    lastVerified: '2026-06-16',
    millRates: { full: 7.7, partial: 7.7, none: 7.7 },
    waterSewerAnnual: { full: 625, partial: 312.5, none: 0 },
  },
  {
    city: 'paradise',
    label: 'Paradise',
    source: 'Town of Paradise 2026 Schedule of Taxes and Rates',
    lastVerified: '2026-06-16',
    millRates: { full: 7.4, partial: 7.4, none: 7.4 },
    waterSewerAnnual: { full: 625, partial: 312.5, none: 0 },
  },
  {
    city: 'cbs',
    label: 'Conception Bay South',
    source: 'Conception Bay South 2026 Budget at a Glance',
    lastVerified: '2026-06-16',
    millRates: { full: 7.6, partial: 7.6, none: 7.6 },
    waterSewerAnnual: { full: 665, partial: 332.5, none: 0 },
  },
  {
    city: 'cornerbrook',
    label: 'Corner Brook',
    source: 'Existing calculator default; official detail page blocked during verification',
    lastVerified: '2026-06-16',
    millRates: { full: 6.5, partial: 6.5, none: 6.5 },
    waterSewerAnnual: { full: 780, partial: 390, none: 0 },
  },
]

const makeServiceFields = () =>
  [
    {
      name: 'full',
      type: 'number',
      label: 'Water & sewer',
      min: 0,
      required: true,
    },
    {
      name: 'partial',
      type: 'number',
      label: 'Water or sewer only',
      min: 0,
      required: true,
    },
    {
      name: 'none',
      type: 'number',
      label: 'No water/sewer',
      min: 0,
      required: true,
    },
  ] satisfies NonNullable<GlobalConfig['fields']>

export const MortgageCalculatorSettings: GlobalConfig = {
  slug: 'mortgage-calculator-settings',
  dbName: 'mort_calc',
  label: 'Mortgage Calculator',
  admin: {
    group: 'Settings',
    description: 'Editable defaults for the public Newfoundland mortgage calculator.',
  },
  access: {
    read: () => true,
    update: isAdminOrSuperuser,
    readVersions: isAdminOrSuperuser,
  },
  hooks: {
    afterChange: [
      async () => {
        if (!SECRET || !SERVER_URL) return
        try {
          const response = await fetch(`${SERVER_URL}/api/revalidate?secret=${SECRET}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paths: ['/mortgage-calculator'], tags: ['mortgage-calculator'] }),
          })
          if (!response.ok) {
            throw new Error(`Revalidation endpoint failed (${response.status})`)
          }
        } catch (err) {
          console.error('Mortgage calculator revalidation failed', err)
        }
      },
    ],
  },
  versions: {
    max: 25,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Scenario Defaults',
          fields: [
            {
              name: 'defaultMortgageRate',
              type: 'number',
              label: 'Default mortgage rate (%)',
              min: 0,
              max: 25,
              defaultValue: 4.09,
              required: true,
              admin: {
                step: 0.01,
              },
            },
            {
              name: 'defaultTermYears',
              type: 'number',
              label: 'Default term (years)',
              min: 1,
              max: 10,
              defaultValue: 5,
              required: true,
            },
            {
              name: 'defaultAmortizationYears',
              type: 'number',
              label: 'Default amortization (years)',
              min: 5,
              max: 30,
              defaultValue: 25,
              required: true,
            },
            {
              name: 'scenarioSource',
              type: 'text',
              label: 'Scenario source note',
              defaultValue: 'Default planning assumptions; confirm current mortgage rates with a lender.',
            },
          ],
        },
        {
          label: 'Municipal Rates',
          fields: [
            {
              name: 'municipalities',
              dbName: 'munis',
              type: 'array',
              label: 'Municipal tax defaults',
              minRows: 1,
              defaultValue: defaultMunicipalities,
              fields: [
                {
                  name: 'city',
                  type: 'select',
                  label: 'City',
                  options: cityOptions,
                  required: true,
                },
                {
                  name: 'label',
                  type: 'text',
                  label: 'Display label',
                  required: true,
                },
                {
                  name: 'source',
                  type: 'text',
                  label: 'Source',
                },
                {
                  name: 'lastVerified',
                  type: 'date',
                  label: 'Last verified',
                  admin: {
                    date: {
                      pickerAppearance: 'dayOnly',
                    },
                  },
                },
                {
                  name: 'millRates',
                  type: 'group',
                  label: 'Mill rates',
                  fields: makeServiceFields(),
                },
                {
                  name: 'waterSewerAnnual',
                  type: 'group',
                  label: 'Annual water/sewer fees',
                  fields: makeServiceFields(),
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
