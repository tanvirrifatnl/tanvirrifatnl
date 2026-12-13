'use client'

import * as SelectPrimitive from '@radix-ui/react-select'
import { ChevronIcon } from '@/icons'
import styles from './TimeRangePicker.module.css'

type TimeRangePickerProps = {
  value: string
  onChange: (value: string) => void
}

const HOURS = Array.from({ length: 12 }, (_, i) => {
  const v = i + 1
  return { value: String(v), label: String(v) }
})

const MINUTES = ['00', '15', '30', '45'] as const
const PERIODS = ['AM', 'PM'] as const

function to24(hour12: number, period: string) {
  if (period === 'AM') return hour12 === 12 ? 0 : hour12
  return hour12 === 12 ? 12 : hour12 + 12
}

function parseValue(value: string) {
  const [h, m] = value.split(':')
  const hNum = parseInt(h, 10) || 9
  const mStr = m?.padStart(2, '0').slice(0, 2) || '00'
  const period = hNum >= 12 ? 'PM' : 'AM'
  const h12 = hNum === 0 ? 12 : hNum > 12 ? hNum - 12 : hNum
  return { hour12: h12, minute: mStr, period }
}

export default function TimeRangePicker({ value, onChange }: TimeRangePickerProps) {
  const { hour12, minute, period } = parseValue(value)

  function setHour(newHour: string) {
    const h24 = to24(Number(newHour), period)
    onChange(`${String(h24).padStart(2, '0')}:${minute}:00`)
  }

  function setMinute(newMinute: string) {
    const h24 = to24(hour12, period)
    onChange(`${String(h24).padStart(2, '0')}:${newMinute}:00`)
  }

  function setPeriod(newPeriod: string) {
    const h24 = to24(hour12, newPeriod)
    onChange(`${String(h24).padStart(2, '0')}:${minute}:00`)
  }

  return (
    <div className={styles.root}>
      <SelectPrimitive.Root value={String(hour12)} onValueChange={setHour}>
        <SelectPrimitive.Trigger className={styles.trigger} aria-label="Hour">
          <SelectPrimitive.Value />
          <SelectPrimitive.Icon className={styles.chevron}>
            <ChevronIcon size={12} />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content className={styles.content} position="popper" sideOffset={4}>
            <SelectPrimitive.Viewport className={styles.viewport}>
              {HOURS.map((h) => (
                <SelectPrimitive.Item key={h.value} value={h.value} className={styles.item}>
                  <SelectPrimitive.ItemText>{h.label}</SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>

      <span className={styles.separator}>:</span>

      <SelectPrimitive.Root value={minute} onValueChange={setMinute}>
        <SelectPrimitive.Trigger className={styles.trigger} aria-label="Minute">
          <SelectPrimitive.Value />
          <SelectPrimitive.Icon className={styles.chevron}>
            <ChevronIcon size={12} />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content className={styles.content} position="popper" sideOffset={4}>
            <SelectPrimitive.Viewport className={styles.viewport}>
              {MINUTES.map((m) => (
                <SelectPrimitive.Item key={m} value={m} className={styles.item}>
                  <SelectPrimitive.ItemText>{m}</SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>

      <SelectPrimitive.Root value={period} onValueChange={setPeriod}>
        <SelectPrimitive.Trigger className={`${styles.trigger} ${styles.triggerPeriod}`} aria-label="AM or PM">
          <SelectPrimitive.Value />
          <SelectPrimitive.Icon className={styles.chevron}>
            <ChevronIcon size={12} />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content className={styles.content} position="popper" sideOffset={4}>
            <SelectPrimitive.Viewport className={styles.viewport}>
              {PERIODS.map((p) => (
                <SelectPrimitive.Item key={p} value={p} className={styles.item}>
                  <SelectPrimitive.ItemText>{p}</SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  )
}
