import Input from '@/components/frontend/ui/Input'
import Button from '@/components/frontend/ui/Button'
import RadioGroup from '@/components/frontend/ui/RadioGroup'
import styles from './index.module.css'
import type { FormErrs } from './useBifsForm'
import { YES_NO_OPTS, PROP_TYPE_OPTS, AREA_OPTS } from './types'

type Props = {
  propType: 'sf' | 'du' | 'both' | null
  setPropType: (v: 'sf' | 'du' | 'both') => void
  area: 'sj' | 'mp' | 'par' | 'cbs' | 'sjmp' | 'all' | null
  setArea: (v: 'sj' | 'mp' | 'par' | 'cbs' | 'sjmp' | 'all') => void
  bedrooms: string
  setBedrooms: (v: string) => void
  washrooms: string
  setWashrooms: (v: string) => void
  oil: 'yes' | 'no' | null
  setOil: (v: 'yes' | 'no') => void
  down: 'yes' | 'no' | null
  setDown: (v: 'yes' | 'no') => void
  errs: FormErrs
  clearErr: (k: string) => void
  onContinue: () => void
  onBack: () => void
  onEnterNext: (e: React.KeyboardEvent) => void
}

export default function StepPreferences({
  propType, setPropType,
  area, setArea,
  bedrooms, setBedrooms,
  washrooms, setWashrooms,
  oil, setOil,
  down, setDown,
  errs, clearErr,
  onContinue, onBack, onEnterNext,
}: Props) {
  return (
    <div>
      <div className={styles.card}>
        <div className={styles.cardTitle}>Property Preferences</div>
        <div className={styles.field}>
          <RadioGroup
            required
            error={errs.propType ? 'Please select an option.' : undefined}
            label="Property Type"
            name="propType"
            onChange={(v) => { setPropType(v as 'sf' | 'du' | 'both'); clearErr('propType') }}
            options={PROP_TYPE_OPTS}
            value={propType ?? ''}
            variant="col"
          />
        </div>
        <div className={styles.field}>
          <RadioGroup
            required
            error={errs.area ? 'Please select an option.' : undefined}
            label="Preferred Area"
            name="area"
            onChange={(v) => { setArea(v as 'sj' | 'mp' | 'par' | 'cbs' | 'sjmp' | 'all'); clearErr('area') }}
            options={AREA_OPTS}
            value={area ?? ''}
            variant="col"
          />
        </div>
        <div className={styles.field}>
          <Input
            required
            error={errs.bedrooms ? 'Please enter a valid number.' : undefined}
            label="Bedrooms"
            max="10"
            min="1"
            onChange={(e) => { setBedrooms(e.target.value); clearErr('bedrooms') }}
            onKeyDown={onEnterNext}
            placeholder="e.g. 3"
            type="number"
            value={bedrooms}
          />
        </div>
        <div className={styles.field}>
          <Input
            required
            error={errs.washrooms ? 'Please enter a valid number.' : undefined}
            label="Washrooms"
            max="10"
            min="1"
            onChange={(e) => { setWashrooms(e.target.value); clearErr('washrooms') }}
            onKeyDown={onEnterNext}
            placeholder="e.g. 2"
            type="number"
            value={washrooms}
          />
        </div>
        <div className={styles.field}>
          <RadioGroup
            required
            error={errs.oil ? 'Please select an option.' : undefined}
            label="Oil heating preference"
            name="oil"
            onChange={(v) => { setOil(v as 'yes' | 'no'); clearErr('oil') }}
            options={YES_NO_OPTS}
            value={oil ?? ''}
          />
        </div>
        <div className={styles.field}>
          <RadioGroup
            required
            error={errs.down ? 'Please select an option.' : undefined}
            label="Down payment amount"
            name="down"
            onChange={(v) => { setDown(v as 'yes' | 'no'); clearErr('down') }}
            options={YES_NO_OPTS}
            value={down ?? ''}
          />
          {down === 'yes' && (
            <div className={styles.inlineInfoWarn}>
              Important: One unit must be vacant on closing day.
            </div>
          )}
        </div>
      </div>
      <div className={styles.btnRow}>
        <Button onClick={onBack} variant="outline">Back</Button>
        <Button onClick={onContinue} variant="primary">Continue</Button>
      </div>
    </div>
  )
}
