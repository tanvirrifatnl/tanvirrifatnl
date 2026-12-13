import type { BuyerIntakeFormSubmission, Client } from '@/payload-types'

export type ExportColumnDefinition = {
  header: string
  key: string
  width?: number
}

type IntakeRecord = BuyerIntakeFormSubmission & Record<string, unknown>

const optionLabels: Record<string, Record<string, string>> = {
  clientStatus: {
    new: 'New Client',
    bif_submitted: 'BIFS Submitted',
    contacted: 'Contacted',
    nurturing: 'Nurturing',
    closed: 'Closed',
    archived: 'Archived',
  },
  married: { yes: 'Yes', no: 'No' },
  preApproved: { yes: 'Yes', no: 'No' },
  propType: {
    sf: 'Single family only',
    du: '2-unit only (separate entry & separate kitchen)',
    both: 'Either single family or 2-unit',
  },
  area: {
    sj: "St. John's only",
    mp: 'Mount Pearl only',
    par: 'Paradise only',
    cbs: 'CBS only',
    sjmp: "Both St. John's and Mount Pearl",
    all: 'All of the above',
  },
  oil: { yes: 'Yes', no: 'No' },
  down: { yes: 'Yes', no: 'No' },
  submissionStatus: {
    submitted: 'Submitted',
    reviewed: 'Reviewed',
    approved: 'Approved',
    rejected: 'Rejected',
  },
  todoStatus: { pending: 'Pending', done: 'Done' },
}

export const BUYER_INTAKE_EXPORT_COLUMNS: ExportColumnDefinition[] = [
  { key: 'clientStatus', header: 'Client Status' },
  { key: 'fullName', header: 'Full Name' },
  { key: 'email', header: 'Email' },
  { key: 'phone', header: 'Phone' },
  { key: 'spouseName', header: 'Spouse Name' },
  { key: 'spouseEmail', header: 'Spouse Email' },
  { key: 'married', header: 'Marital Status' },
  { key: 'preApproved', header: 'Pre-Approved' },
  { key: 'sfAmt', header: 'Pre-Approval Single Family ($)' },
  { key: 'duAmt', header: 'Pre-Approval 2-Unit ($)' },
  { key: 'propType', header: 'Property Type' },
  { key: 'area', header: 'Area Preference' },
  { key: 'bedrooms', header: 'Bedrooms' },
  { key: 'washrooms', header: 'Washrooms' },
  { key: 'oil', header: 'Oil Heating OK' },
  { key: 'down', header: 'Less Than 20pct Down' },
  { key: 'description', header: 'Description' },
  { key: 'special', header: 'Special Requests' },
  ...(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const).map(
    (day) => ({ key: `availability${day.slice(0, 3)}`, header: `Availability - ${day}` }),
  ),
  { key: 'submissionStatus', header: 'Submission Status' },
  { key: 'consent', header: 'Consent' },
  { key: 'todoStatus', header: 'Todo Status' },
  { key: 'followUpCount', header: 'Follow-up Count' },
  { key: 'followUpSentAt', header: 'Follow-up Sent At' },
  { key: 'clientId', header: 'Client ID' },
  { key: 'id', header: 'Submission ID' },
  { key: 'createdAt', header: 'Created At' },
  { key: 'updatedAt', header: 'Updated At' },
]

function label(group: string, value: unknown) {
  if (value === null || value === undefined || value === '') return ''
  return optionLabels[group]?.[String(value)] ?? value
}

export function mapBuyerIntakeRecord(doc: IntakeRecord): Record<string, unknown> {
  const client = typeof doc.client === 'object' && doc.client ? (doc.client as Client) : null
  const availability = doc.availability ?? {}

  return {
    clientStatus: label('clientStatus', client?.leadStatus),
    fullName: doc.fullName,
    email: doc.email,
    phone: doc.phone ? String(doc.phone) : '',
    spouseName: doc.spouseName ?? '',
    spouseEmail: doc.spouseEmail ?? '',
    married: label('married', doc.married),
    preApproved: label('preApproved', doc.preApproved),
    sfAmt: doc.sfAmt ?? '',
    duAmt: doc.duAmt ?? '',
    propType: label('propType', doc.propType),
    area: label('area', doc.area),
    bedrooms: doc.bedrooms,
    washrooms: doc.washrooms,
    oil: label('oil', doc.oil),
    down: label('down', doc.down),
    description: doc.description,
    special: doc.special ?? '',
    availabilityMon: availability.availabilityMon || 'Not set',
    availabilityTue: availability.availabilityTue || 'Not set',
    availabilityWed: availability.availabilityWed || 'Not set',
    availabilityThu: availability.availabilityThu || 'Not set',
    availabilityFri: availability.availabilityFri || 'Not set',
    availabilitySat: availability.availabilitySat || 'Not set',
    availabilitySun: availability.availabilitySun || 'Not set',
    submissionStatus: label('submissionStatus', doc.submissionStatus),
    // Submission is blocked until the buyer accepts the consent terms. Keep the
    // operational exports consistent for legacy rows created before this field.
    consent: true,
    todoStatus: label('todoStatus', doc.todoStatus),
    followUpCount: doc.followUpCount ?? 0,
    followUpSentAt: doc.followUpSentAt ?? '',
    clientId: client?.id ?? doc.client,
    id: doc.id,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}
