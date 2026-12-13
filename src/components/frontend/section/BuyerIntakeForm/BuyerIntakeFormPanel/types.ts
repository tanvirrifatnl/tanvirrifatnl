export const DAYS = [
  { key: 'mon' as const, label: 'Monday' },
  { key: 'tue' as const, label: 'Tuesday' },
  { key: 'wed' as const, label: 'Wednesday' },
  { key: 'thu' as const, label: 'Thursday' },
  { key: 'fri' as const, label: 'Friday' },
  { key: 'sat' as const, label: 'Saturday' },
  { key: 'sun' as const, label: 'Sunday' },
]

export const STEP_LABELS = ['Personal Details', 'Financial Readiness', 'Property Preferences', 'Showing Availability']

export type DayKey = (typeof DAYS)[number]['key']
export type TimesByDay = Record<DayKey, string[]>

export type BifsData = {
  id: number
  fullName?: string | null
  email?: string | null
  phone?: string | null
  married?: 'yes' | 'no' | null
  spouseName?: string | null
  spouseEmail?: string | null
  preApproved?: 'yes' | 'no' | null
  sfAmt?: number | null
  duAmt?: number | null
  propType?: 'sf' | 'du' | 'both' | null
  area?: 'sj' | 'mp' | 'par' | 'cbs' | 'sjmp' | 'all' | null
  bedrooms?: number | null
  washrooms?: number | null
  oil?: 'yes' | 'no' | null
  down?: 'yes' | 'no' | null
  availability?: Record<string, unknown> | null
  description?: string | null
  special?: string | null
  consent?: boolean | null
}

import type { PersonalInfo } from '@/lib/fetch-personal-info'

export type Props = {
  personalInfo?: PersonalInfo | null
  initialEmail?: string
  initialFullName?: string
  initialData?: BifsData | null
}

export const LABELS = {
  propType: {
    sf: 'Single family only',
    du: '2-unit only (separate kitchen)',
    both: 'Either single family or 2-unit',
  } as Record<string, string>,
  area: {
    sj: "St. John's",
    mp: 'Mount Pearl',
    par: 'Paradise',
    cbs: 'CBS',
    sjmp: "St. John's & Mount Pearl",
    all: 'All Areas',
  } as Record<string, string>,
}

export const YES_NO_OPTS = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
]

export const PROP_TYPE_OPTS = [
  { value: 'sf', label: 'Single family only' },
  { value: 'du', label: '2-unit only (separate kitchen)' },
  { value: 'both', label: 'Either single family or 2-unit' },
]

export const AREA_OPTS = [
  { value: 'sj', label: "St. John's only" },
  { value: 'mp', label: 'Mount Pearl only' },
  { value: 'par', label: 'Paradise only' },
  { value: 'cbs', label: 'CBS only' },
  { value: 'sjmp', label: "Both St. John's and Mount Pearl" },
  { value: 'all', label: 'All of the above' },
]

export function initialTimes(data?: BifsData | null): TimesByDay {
  if (data?.availability && typeof data.availability === 'object') {
    const map: Record<string, DayKey> = {
      availabilityMon: 'mon',
      availabilityTue: 'tue',
      availabilityWed: 'wed',
      availabilityThu: 'thu',
      availabilityFri: 'fri',
      availabilitySat: 'sat',
      availabilitySun: 'sun',
    }
    const out: TimesByDay = { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] }
    for (const [key, dayKey] of Object.entries(map)) {
      const raw = data.availability[key]
      if (raw && typeof raw === 'string' && raw.trim()) {
        out[dayKey] = raw.split(', ').map((s) => s.trim()).filter(Boolean)
      }
    }
    return out
  }
  return { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] }
}

export function fmtTime24to12(time24: string | null) {
  if (!time24) return ''
  const [hStr, mStr] = time24.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (isNaN(h) || isNaN(m)) return time24
  const period = h >= 12 ? 'PM' : 'AM'
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
  return `${h12}:${String(m).padStart(2, '0')} ${period}`
}
