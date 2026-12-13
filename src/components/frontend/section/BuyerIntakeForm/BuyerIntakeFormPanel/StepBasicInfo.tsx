import Input from '@/components/frontend/ui/Input'
import Button from '@/components/frontend/ui/Button'
import RadioGroup from '@/components/frontend/ui/RadioGroup'
import styles from './index.module.css'
import type { FormErrs } from './useBifsForm'
import { YES_NO_OPTS } from './types'

type Props = {
  fullName: string
  setFullName: (v: string) => void
  email: string
  setEmail: (v: string) => void
  phone: string
  setPhone: (v: string) => void
  married: 'yes' | 'no' | null
  setMarried: (v: 'yes' | 'no') => void
  spouseName: string
  setSpouseName: (v: string) => void
  spouseEmail: string
  setSpouseEmail: (v: string) => void
  preApproved: 'yes' | 'no' | null
  setPreApproved: (v: 'yes' | 'no') => void
  errs: FormErrs
  clearErr: (k: string) => void
  onContinue: () => void
  onEnterNext: (e: React.KeyboardEvent) => void
}

export default function StepBasicInfo({
  fullName, setFullName,
  email, setEmail,
  phone, setPhone,
  married, setMarried,
  spouseName, setSpouseName,
  spouseEmail, setSpouseEmail,
  preApproved, setPreApproved,
  errs, clearErr,
  onContinue, onEnterNext,
}: Props) {
  return (
    <div>
      <div className={styles.card}>
        <div className={styles.cardTitle}>Personal Details</div>
        <div className={styles.field}>
          <Input
            required
            error={errs.fullName ? 'Please provide your full legal name.' : undefined}
            label="Full legal name"
            onChange={(e) => { setFullName(e.target.value); clearErr('fullName') }}
            onKeyDown={onEnterNext}
            placeholder="e.g. John Michael Smith"
            value={fullName}
          />
        </div>
        <div className={styles.field}>
          <Input
            required
            error={errs.email ? 'Please provide a valid email address.' : undefined}
            label="Email address"
            onChange={(e) => { setEmail(e.target.value); clearErr('email') }}
            onKeyDown={onEnterNext}
            placeholder="you@example.com"
            type="email"
            value={email}
          />
        </div>
        <div className={styles.field}>
          <Input
            required
            error={errs.phone ? 'Please provide your phone number.' : undefined}
            label="Phone number"
            onChange={(e) => { setPhone(e.target.value); clearErr('phone') }}
            onKeyDown={onEnterNext}
            placeholder="+1 (709) 000-0000"
            type="tel"
            value={phone}
          />
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardTitle}>Marital Status</div>
        <div className={styles.field}>
          <RadioGroup
            required
            error={errs.married ? 'Please select an option.' : undefined}
            label="Marital status"
            name="married"
            onChange={(v) => { setMarried(v as 'yes' | 'no'); clearErr('married') }}
            options={YES_NO_OPTS}
            value={married ?? ''}
          />
        </div>
        {married === 'yes' && (
          <>
            <div className={styles.field}>
              <Input
                required
                error={errs.spouseName ? "Please provide your spouse's name." : undefined}
                label="Spouse's full name"
                onChange={(e) => { setSpouseName(e.target.value); clearErr('spouseName') }}
                onKeyDown={onEnterNext}
                value={spouseName}
              />
            </div>
            <div className={styles.field}>
              <Input
                required
                error={errs.spouseEmail ? 'Please provide a valid email address.' : undefined}
                label="Spouse's email"
                onChange={(e) => { setSpouseEmail(e.target.value); clearErr('spouseEmail') }}
                onKeyDown={onEnterNext}
                type="email"
                value={spouseEmail}
              />
            </div>
          </>
        )}
      </div>

      <div className={styles.card}>
        <div className={styles.cardTitle}>Pre-Approval Details</div>
        <div className={styles.field}>
          <RadioGroup
            required
            error={errs.preApproved ? 'Please select an option.' : undefined}
            label="Pre-approval status"
            name="preApproved"
            onChange={(v) => { setPreApproved(v as 'yes' | 'no'); clearErr('preApproved') }}
            options={YES_NO_OPTS}
            value={preApproved ?? ''}
          />
        </div>
      </div>

      <div className={styles.btnRow}>
        <span />
        <Button onClick={onContinue} variant="primary">Continue</Button>
      </div>
    </div>
  )
}
