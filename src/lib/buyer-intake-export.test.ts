import { describe, expect, it } from 'vitest'

import { BUYER_INTAKE_EXPORT_COLUMNS, mapBuyerIntakeRecord } from './buyer-intake-export'

describe('buyer intake export layout', () => {
  it('uses the canonical business-first column order', () => {
    expect(BUYER_INTAKE_EXPORT_COLUMNS.map((column) => column.header)).toEqual([
      'Client Status', 'Full Name', 'Email', 'Phone', 'Spouse Name', 'Spouse Email',
      'Marital Status', 'Pre-Approved', 'Pre-Approval Single Family ($)',
      'Pre-Approval 2-Unit ($)', 'Property Type', 'Area Preference', 'Bedrooms',
      'Washrooms', 'Oil Heating OK', 'Less Than 20pct Down', 'Description',
      'Special Requests', 'Availability - Monday', 'Availability - Tuesday',
      'Availability - Wednesday', 'Availability - Thursday', 'Availability - Friday',
      'Availability - Saturday', 'Availability - Sunday', 'Submission Status',
      'Consent', 'Todo Status', 'Follow-up Count', 'Follow-up Sent At', 'Client ID',
      'Submission ID', 'Created At', 'Updated At',
    ])
  })

  it('renders readable labels, text phones, and consistent missing availability', () => {
    const row = mapBuyerIntakeRecord({
      id: 42,
      client: { id: 9, leadStatus: 'new' },
      fullName: 'Test Buyer',
      email: 'buyer@example.com',
      phone: '07099866998',
      married: 'no',
      preApproved: 'yes',
      propType: 'du',
      area: 'sj',
      bedrooms: 5,
      washrooms: 2,
      oil: 'no',
      down: 'yes',
      description: 'Two-unit home',
      consent: false,
      availability: { availabilityMon: '' },
      createdAt: '2026-07-04T00:00:00.000Z',
      updatedAt: '2026-07-04T00:00:00.000Z',
    } as never)

    expect(row).toMatchObject({
      clientStatus: 'New Client',
      phone: '07099866998',
      married: 'No',
      preApproved: 'Yes',
      propType: '2-unit only (separate entry & separate kitchen)',
      area: "St. John's only",
      availabilityMon: 'Not set',
      availabilitySun: 'Not set',
      clientId: 9,
      id: 42,
      consent: true,
    })
  })
})
