import * as Popover from '@radix-ui/react-popover'
import TimeRangePicker from '@/components/frontend/ui/TimeRangePicker/TimeRangePicker'
import Textarea from '@/components/frontend/ui/Textarea'
import Button from '@/components/frontend/ui/Button'
import styles from './index.module.css'
import type { FormErrs } from './useBifsForm'
import type { DayKey, TimesByDay } from './types'
import { DAYS } from './types'

type Props = {
  times: TimesByDay
  removeTime: (day: DayKey, idx: number) => void
  startEditDay: (day: DayKey) => void
  confirmTimeEdit: () => void
  editingDay: DayKey | null
  setEditingDay: (v: DayKey | null) => void
  editFrom: string | null
  setEditFrom: (v: string | null) => void
  editTo: string | null
  setEditTo: (v: string | null) => void
  editNa: boolean
  setEditNa: (v: boolean) => void
  description: string
  setDescription: (v: string) => void
  special: string
  setSpecial: (v: string) => void
  consent: boolean
  setConsent: (v: boolean) => void
  errs: FormErrs
  clearErr: (k: string) => void
  submitError: string | null
  loading: boolean
  initialData: { id?: number } | null
  onBack: () => void
  onEnterNext: (e: React.KeyboardEvent) => void
}

export default function StepAvailability({
  times, removeTime, startEditDay, confirmTimeEdit,
  editingDay, setEditingDay,
  editFrom, setEditFrom, editTo, setEditTo, editNa, setEditNa,
  description, setDescription, special, setSpecial,
  consent, setConsent,
  errs, clearErr,
  submitError, loading, initialData,
  onBack, onEnterNext,
}: Props) {

  return (
    <div>
      <div className={styles.card}>
        <div className={styles.cardTitle}>Showing Availability <span className={styles.required}>*</span></div>
        <div className={styles.availGrid}>
          {DAYS.map(({ key, label }) => (
            <div
              className={`${styles.availDay} ${key === 'sun' ? styles.availDayFull : ''}`}
              key={key}
            >
              <label className={styles.dayLabel}>{label}</label>
              <div className={styles.timeList}>
                {times[key].map((time, idx) => (
                  <div className={styles.timeTag} key={`${time}-${idx}`}>
                    {time === 'NA' ? 'Not available' : time}
                    <button
                      className={styles.removeTime}
                      onClick={() => removeTime(key, idx)}
                      type="button"
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
              <Popover.Root open={editingDay === key} onOpenChange={(open) => {
                if (open) startEditDay(key)
                else setEditingDay(null)
              }}>
                <Popover.Trigger asChild>
                  <button className={styles.addTimeBtn} type="button">
                    {times[key].length === 0 ? 'Choose a time' : 'Add another slot'}
                  </button>
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Content className={styles.popoverContent} side="bottom" sideOffset={6}>
                      <div className={styles.popoverBody}>
                        {editNa ? null : (
                          <div className={styles.popoverSection}>
                            <div className={styles.editorRow}>
                              <span className={styles.editorLabel}>Start time</span>
                              <TimeRangePicker
                                value={editFrom ?? '09:00:00'}
                                onChange={(v) => setEditFrom(v)}
                              />
                            </div>
                            <div className={styles.editorRow}>
                              <span className={styles.editorLabel}>End time</span>
                              <TimeRangePicker
                                value={editTo ?? '17:00:00'}
                                onChange={(v) => setEditTo(v)}
                              />
                            </div>
                          </div>
                        )}
                        <label className={styles.naToggle}>
                          <input
                            checked={editNa}
                            onChange={(e) => setEditNa(e.target.checked)}
                            type="checkbox"
                          />
                          <span>Not available this day</span>
                        </label>
                      <div className={styles.editorActions}>
                        <Button onClick={() => setEditingDay(null)} size="sm" variant="outline">
                          Cancel
                        </Button>
                        <Button onClick={confirmTimeEdit} size="sm" variant="primary">
                          Confirm
                        </Button>
                      </div>
                    </div>
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardTitle}>Additional Details</div>
        <div className={styles.field}>
          <Textarea
            required
            error={errs.description ? 'Please describe what you are looking for.' : undefined}
            label="Property requirements"
            onChange={(e) => { setDescription(e.target.value); clearErr('description') }}
            onKeyDown={onEnterNext}
            placeholder="Share your property preferences, location, lifestyle, and timeline."
            value={description}
          />
        </div>
        <div className={styles.field}>
          <Textarea
            label="Special requests"
            onChange={(e) => setSpecial(e.target.value)}
            placeholder="Any other requests or important details..."
            value={special}
          />
        </div>
      </div>

      <div className={`${styles.card} ${errs.consent ? styles.cardErr : ''}`}>
        <div className={styles.cardTitle}>Consent & Privacy</div>
        <div className={styles.consentText}>
          By submitting this form, you agree to the collection and use of your personal information for real estate services, including property assessment and communication.
        </div>
        <label className={styles.consentCheck}>
          <span className={`${styles.checkboxCustom} ${consent ? styles.checkboxCustomChecked : ''}`}>
            {consent && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
            <input
              checked={consent}
              className={styles.checkboxNative}
              onChange={(e) => { setConsent(e.target.checked); clearErr('consent') }}
              type="checkbox"
            />
          </span>
          <span className={styles.consentLabel}>I agree to the terms above.<span className={styles.required}>*</span></span>
        </label>
        {errs.consent && (
          <div className={styles.consentErr}>
            Please agree to submit the form.
          </div>
        )}
      </div>

      <div className={styles.btnRow}>
        <Button onClick={onBack} variant="outline">Back</Button>
        <Button disabled={loading} type="submit" variant="primary">
          {loading
            ? 'Submitting...'
            : initialData?.id
              ? 'Update application'
              : 'Submit application'}
        </Button>
      </div>
    </div>
  )
}
