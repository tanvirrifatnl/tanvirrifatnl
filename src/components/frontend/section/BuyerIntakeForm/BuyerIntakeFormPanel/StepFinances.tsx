import Input from '@/components/frontend/ui/Input'
import Button from '@/components/frontend/ui/Button'
import styles from './index.module.css'
import type { FormErrs } from './useBifsForm'

type Props = {
  preApproved: 'yes' | 'no' | null
  sfAmt: string
  setSfAmt: (v: string) => void
  duAmt: string
  setDuAmt: (v: string) => void
  errs: FormErrs
  clearErr: (k: string) => void
  onContinue: () => void
  onBack: () => void
  onEnterNext: (e: React.KeyboardEvent) => void
}

export default function StepFinances({
  preApproved, sfAmt, setSfAmt, duAmt, setDuAmt,
  errs, clearErr,
  onContinue, onBack, onEnterNext,
}: Props) {
  return (
    <div>
      <div className={styles.card}>
        <div className={styles.cardTitle}>Financial Readiness</div>
        {preApproved === 'no' && (
          <div className={styles.inlineInfoShow}>
            You may leave these fields blank and update them later if needed.
          </div>
        )}
        <div className={styles.field}>
          <Input
            error={errs.sfAmt ? 'Please enter a valid amount.' : undefined}
            label="Pre-approval amount — single family ($)"
            onChange={(e) => { setSfAmt(e.target.value); clearErr('sfAmt') }}
            onKeyDown={onEnterNext}
            type="number"
            value={sfAmt}
          />
        </div>
        <div className={styles.field}>
          <Input
            error={errs.duAmt ? 'Please enter a valid amount.' : undefined}
            label="Pre-approval amount — 2-unit home ($)"
            onChange={(e) => { setDuAmt(e.target.value); clearErr('duAmt') }}
            onKeyDown={onEnterNext}
            type="number"
            value={duAmt}
          />
        </div>
      </div>
      <div className={styles.btnRow}>
        <Button onClick={onBack} variant="outline">Back</Button>
        <Button onClick={onContinue} variant="primary">Continue</Button>
      </div>
    </div>
  )
}
