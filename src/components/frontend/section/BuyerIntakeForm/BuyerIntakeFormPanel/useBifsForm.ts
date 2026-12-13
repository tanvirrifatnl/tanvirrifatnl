'use client'

import { useState } from 'react'
import type { DayKey, TimesByDay, Props } from './types'
import { initialTimes, fmtTime24to12 } from './types'

export type FormErrs = Partial<Record<string, boolean>>

export function useBifsForm({ initialEmail = '', initialFullName = '', initialData = null }: Props) {
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [step, setStep] = useState(1)

  const [fullName, setFullName] = useState(initialData?.fullName ?? initialFullName)
  const [email, setEmail] = useState(initialData?.email ?? initialEmail)
  const [phone, setPhone] = useState(initialData?.phone ?? '')
  const [married, setMarried] = useState<'yes' | 'no' | null>(initialData?.married ?? null)
  const [spouseName, setSpouseName] = useState(initialData?.spouseName ?? '')
  const [spouseEmail, setSpouseEmail] = useState(initialData?.spouseEmail ?? '')
  const [preApproved, setPreApproved] = useState<'yes' | 'no' | null>(initialData?.preApproved ?? null)
  const [sfAmt, setSfAmt] = useState(initialData?.sfAmt != null ? String(initialData.sfAmt) : '')
  const [duAmt, setDuAmt] = useState(initialData?.duAmt != null ? String(initialData.duAmt) : '')
  const [propType, setPropType] = useState<'sf' | 'du' | 'both' | null>(initialData?.propType ?? null)
  const [area, setArea] = useState<'sj' | 'mp' | 'par' | 'cbs' | 'sjmp' | 'all' | null>(initialData?.area ?? null)
  const [bedrooms, setBedrooms] = useState(initialData?.bedrooms != null ? String(initialData.bedrooms) : '')
  const [washrooms, setWashrooms] = useState(initialData?.washrooms != null ? String(initialData.washrooms) : '')
  const [oil, setOil] = useState<'yes' | 'no' | null>(initialData?.oil ?? null)
  const [down, setDown] = useState<'yes' | 'no' | null>(initialData?.down ?? null)
  const [times, setTimes] = useState<TimesByDay>(() => initialTimes(initialData))
  const [description, setDescription] = useState(initialData?.description ?? '')
  const [special, setSpecial] = useState(initialData?.special ?? '')
  const [consent, setConsent] = useState(initialData?.consent ?? false)
  const [errs, setErrs] = useState<FormErrs>({})

  const [editingDay, setEditingDay] = useState<DayKey | null>(null)
  const [editFrom, setEditFrom] = useState<string | null>('09:00:00')
  const [editTo, setEditTo] = useState<string | null>('17:00:00')
  const [editNa, setEditNa] = useState(false)

  const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

  function clearErr(key: string) {
    setErrs((p) => ({ ...p, [key]: false }))
  }

  function validateStep1(): boolean {
    const e: FormErrs = {}
    if (!fullName.trim()) e.fullName = true
    if (!isEmail(email)) e.email = true
    if (!phone.trim()) e.phone = true
    if (!married) e.married = true
    if (married === 'yes') {
      if (!spouseName.trim()) e.spouseName = true
      if (!isEmail(spouseEmail)) e.spouseEmail = true
    }
    if (!preApproved) e.preApproved = true
    setErrs(e)
    return Object.keys(e).length === 0
  }

  function validateStep2(): boolean {
    const e: FormErrs = {}
    if (preApproved === 'yes') {
      if (!sfAmt || Number.isNaN(Number(sfAmt)) || Number(sfAmt) <= 0) e.sfAmt = true
      if (!duAmt || Number.isNaN(Number(duAmt)) || Number(duAmt) <= 0) e.duAmt = true
    }
    setErrs(e)
    return Object.keys(e).length === 0
  }

  function validateStep3(): boolean {
    const e: FormErrs = {}
    if (!propType) e.propType = true
    if (!area) e.area = true
    if (!bedrooms || Number.isNaN(Number(bedrooms)) || Number(bedrooms) < 1) e.bedrooms = true
    if (!washrooms || Number.isNaN(Number(washrooms)) || Number(washrooms) < 1) e.washrooms = true
    if (!oil) e.oil = true
    if (!down) e.down = true
    setErrs(e)
    return Object.keys(e).length === 0
  }

  function validateStep4(): boolean {
    const e: FormErrs = {}
    if (!description.trim()) e.description = true
    if (!consent) e.consent = true
    setErrs(e)
    return Object.keys(e).length === 0
  }

  function goStep1() {
    if (validateStep1()) { setStep(2); scrollTop() }
  }

  function goStep2() {
    if (validateStep2()) { setStep(3); scrollTop() }
  }

  function goStep3() {
    if (validateStep3()) { setStep(4); scrollTop() }
  }

  async function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!validateStep4()) return

    const hasTime = Object.values(times).some((arr) => arr.length > 0)
    if (!hasTime) {
      setSubmitError('Please set your availability for at least one day.')
      return
    }

    try {
      setLoading(true)
      setSubmitError(null)

      const res = await fetch('/api/submit', {
        body: new FormData(e.currentTarget),
        method: 'POST',
      })

      const result = (await res.json()) as { message?: string; success?: boolean }

      if (result.success) {
        setSuccess(true)
        scrollTop()
        return
      }

      setSubmitError(result.message || 'Something went wrong. Please try again.')
    } catch {
      setSubmitError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function restartForm() {
    setSuccess(false)
    setSubmitError(null)
    setStep(1)
    setErrs({})
    setEditingDay(null)
    scrollTop()
  }

  function startEditDay(dayKey: DayKey) {
    setEditingDay(dayKey)
    const isNA = times[dayKey]?.length === 1 && times[dayKey][0] === 'NA'
    if (isNA) {
      setEditNa(true)
    } else {
      setEditFrom('09:00:00')
      setEditTo('17:00:00')
      setEditNa(false)
    }
  }

  function confirmTimeEdit() {
    if (!editingDay) return
    if (editNa) {
      setTimes((prev) => ({ ...prev, [editingDay]: ['NA'] }))
    } else {
      const from = fmtTime24to12(editFrom || '09:00:00')
      const to = fmtTime24to12(editTo || '17:00:00')
      const range = `${from} - ${to}`
      setTimes((prev) => {
        const currentDayArr = prev[editingDay] || []
        const filtered = currentDayArr.filter((time) => time !== 'NA')
        return { ...prev, [editingDay]: [...filtered, range] }
      })
    }
    setEditingDay(null)
  }

  function removeTime(dayKey: DayKey, index: number) {
    setTimes((prev) => {
      const newArr = [...prev[dayKey]]
      newArr.splice(index, 1)
      return { ...prev, [dayKey]: newArr }
    })
  }

  return {
    step, setStep,
    loading, success, submitError,
    errs, setErrs, clearErr,
    fullName, setFullName,
    email, setEmail,
    phone, setPhone,
    married, setMarried,
    spouseName, setSpouseName,
    spouseEmail, setSpouseEmail,
    preApproved, setPreApproved,
    sfAmt, setSfAmt,
    duAmt, setDuAmt,
    propType, setPropType,
    area, setArea,
    bedrooms, setBedrooms,
    washrooms, setWashrooms,
    oil, setOil,
    down, setDown,
    times, setTimes,
    description, setDescription,
    special, setSpecial,
    consent, setConsent,
    editingDay, setEditingDay, editFrom, setEditFrom, editTo, setEditTo, editNa, setEditNa,
    goStep1, goStep2, goStep3,
    handleFormSubmit, restartForm,
    startEditDay, confirmTimeEdit, removeTime,
    initialData,
  }
}
