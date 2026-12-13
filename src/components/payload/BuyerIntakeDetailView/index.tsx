import type { BuyerIntakeFormSubmission } from '@/payload-types'
import { FieldCopy, SectionCopyButton, CopyAllButton, PDFExportButton } from './CopyButtons'
import styles from './index.module.css'
import BuyerIntakeSheetActions from '@/components/payload/BuyerIntakeSheetActions'

const LABELS: Record<string, Record<string, string>> = {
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
  leadStatus: {
    new: 'New',
    bif_submitted: 'BIFS Submitted',
    contacted: 'Contacted',
    nurturing: 'Nurturing',
    closed: 'Closed',
    archived: 'Archived',
  },
  submissionStatus: {
    submitted: 'Submitted',
    reviewed: 'Reviewed',
    approved: 'Approved',
    rejected: 'Rejected',
  },
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
const DAY_FIELDS = DAYS.map((d) => `availability${d}` as const)

function formatDate(iso?: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString()
}

type FieldDef = {
  label: string
  value: React.ReactNode
}

function displayValue(value: React.ReactNode): string {
  return value === null || value === undefined || value === '' ? '—' : String(value)
}

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  const display = displayValue(value)
  return (
    <div className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <FieldCopy display={display} label={label} />
    </div>
  )
}

function Section({ title, fields }: { title: string; fields: FieldDef[] }) {
  const sectionText = fields
    .map((f) => {
      const d = displayValue(f.value)
      return d === '—' ? null : `${f.label}: ${d}`
    })
    .filter(Boolean)
    .join('\n')

  return (
    <div className={styles.section}>
      <h3 className={styles.sectionTitle}>
        <span className={styles.sectionTitleText}>{title}</span>
        <SectionCopyButton title={title} sectionText={sectionText} />
      </h3>
      <div className={styles.sectionBody}>
        {fields.map((f) => (
          <Field key={f.label} label={f.label} value={f.value} />
        ))}
      </div>
    </div>
  )
}

export default function BuyerIntakeDetailView({
  doc,
}: {
  doc: BuyerIntakeFormSubmission
}) {
  const clientInfoFields: FieldDef[] = [
    { label: 'Full Legal Name', value: doc.fullName },
    { label: 'Email', value: doc.email },
    { label: 'Phone', value: doc.phone },
    { label: 'Married', value: LABELS.married[doc.married] ?? doc.married },
    { label: 'Spouse Name', value: doc.spouseName },
    { label: 'Spouse Email', value: doc.spouseEmail },
  ]

  const preApprovalFields: FieldDef[] = [
    { label: 'Pre-Approved', value: LABELS.preApproved[doc.preApproved] ?? doc.preApproved },
    { label: 'Single Family Amount', value: doc.sfAmt ? `$${doc.sfAmt.toLocaleString()}` : undefined },
    { label: '2-Unit Amount', value: doc.duAmt ? `$${doc.duAmt.toLocaleString()}` : undefined },
  ]

  const propReqFields: FieldDef[] = [
    { label: 'Property Type', value: LABELS.propType[doc.propType] ?? doc.propType },
    { label: 'Area Preference', value: doc.areaExpanded ?? (LABELS.area[doc.area] ?? doc.area) },
    { label: 'Bedrooms', value: doc.bedrooms },
    { label: 'Washrooms', value: doc.washrooms },
    { label: 'Oil Heating OK', value: LABELS.oil[doc.oil] ?? doc.oil },
    { label: 'Less Than 20% Down', value: LABELS.down[doc.down] ?? doc.down },
  ]

  const availabilityFields: FieldDef[] = DAY_FIELDS.map((f) => ({
    label: f.replace('availability', ''),
    value: doc.availability?.[f],
  }))

  const additionalFields: FieldDef[] = [
    { label: 'What are you looking for?', value: doc.description },
    { label: 'Special Requests', value: doc.special },
    ...((doc.client as any)?.leadStatus
      ? [
          {
            label: 'Lead Status',
            value:
              LABELS.leadStatus[(doc.client as any).leadStatus] ?? (doc.client as any).leadStatus,
          },
        ]
      : []),
    ...(doc.submissionStatus
      ? [
          {
            label: 'Submission Status',
            value: LABELS.submissionStatus[doc.submissionStatus] ?? doc.submissionStatus,
          },
        ]
      : []),
  ]

  const metadataFields: FieldDef[] = [
    { label: 'Created', value: formatDate(doc.createdAt) },
    { label: 'Updated', value: formatDate(doc.updatedAt) },
  ]

  const toSectionData = (title: string, fields: FieldDef[]) => ({
    title,
    fields: fields.map((f) => ({ label: f.label, display: displayValue(f.value) })),
  })

  const sections = [
    toSectionData('Client Info', clientInfoFields),
    toSectionData('Pre-Approval', preApprovalFields),
    toSectionData('Property Requirements', propReqFields),
    toSectionData('Availability', availabilityFields),
    toSectionData('Additional Details', additionalFields),
    toSectionData('Metadata', metadataFields),
  ]

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.headerTitle}>Submission Summary</h2>
        <div className={styles.headerActions}>
          <BuyerIntakeSheetActions id={doc.id} />
          <PDFExportButton sections={sections} createdAt={doc.createdAt} clientName={doc.fullName} />
          <CopyAllButton sections={sections} createdAt={doc.createdAt} />
        </div>
      </div>

      <Section title="Client Info" fields={clientInfoFields} />
      <Section title="Pre-Approval" fields={preApprovalFields} />
      <Section title="Property Requirements" fields={propReqFields} />
      <Section title="Availability" fields={availabilityFields} />
      <Section title="Additional Details" fields={additionalFields} />
      <Section title="Metadata" fields={metadataFields} />
    </div>
  )
}
