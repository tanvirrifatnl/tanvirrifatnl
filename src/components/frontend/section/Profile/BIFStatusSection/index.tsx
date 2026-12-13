'use client'

import { FileTextIcon, CheckCircleIcon } from '@/icons'
import Button from '@/components/frontend/ui/Button'
import styles from './index.module.css'

type Props = {
  bifs: {
    id: number
    submissionStatus: string | null
    createdAt: string
  } | null
}

export default function BIFStatusSection({ bifs }: Props) {
  const hasSubmitted = Boolean(bifs)

  if (hasSubmitted) {
    const status =
      bifs!.submissionStatus === 'approved'
        ? 'Approved'
        : bifs!.submissionStatus === 'reviewed'
          ? 'Under Review'
          : bifs!.submissionStatus === 'rejected'
            ? 'Not Approved'
            : 'Submitted'

    return (
      <div className={styles.card}>
        <div className={styles.header}>
          <CheckCircleIcon className={styles.iconSuccess} />
          <div>
            <p className={styles.heading}>Buyer Intake Form</p>
            <p className={styles.status}>{status}</p>
          </div>
        </div>
        <p className={styles.description}>
          Your buyer intake form has been submitted. A team member will reach out
          to discuss your needs.
        </p>
        <Button href="/buyer-intake-form" variant="outline" size="sm" shadow="none">
          View submission
        </Button>
      </div>
    )
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <FileTextIcon className={styles.iconPending} />
        <div>
          <p className={styles.heading}>Buyer Intake Form</p>
          <p className={styles.status}>Not Submitted</p>
        </div>
      </div>
      <p className={styles.description}>
        Tell us what you are looking for and we will help find your perfect home.
      </p>
      <Button href="/buyer-intake-form" variant="primary" size="sm" shadow="none">
        Fill out form
      </Button>
    </div>
  )
}
