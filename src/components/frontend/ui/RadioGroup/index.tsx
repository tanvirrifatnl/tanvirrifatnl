'use client'

import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import styles from './index.module.css'

type Option = {
  value: string
  label: string
}

type Props = {
  label?: string
  options: Option[]
  value?: string
  onChange?: (value: string) => void
  error?: string
  name?: string
  variant?: 'row' | 'col'
  required?: boolean
}

export default function RadioGroup({
  label,
  options,
  value,
  onChange,
  error,
  name,
  variant = 'row',
  required,
}: Props) {
  return (
    <div className={styles.wrapper}>
      {label && <label className={styles.label}>{label}{required && <span className={styles.required}>*</span>}</label>}
      <RadioGroupPrimitive.Root
        className={`${styles.group} ${variant === 'col' ? styles.groupCol : ''}`}
        value={value ?? ''}
        onValueChange={onChange}
        name={name}
      >
        {options.map((opt) => (
          <RadioGroupPrimitive.Item
            key={opt.value}
            value={opt.value}
            className={`${styles.item}${value === opt.value ? ' ' + styles.itemSelected : ''}`}
            id={`${name}-${opt.value}`}
          >
            <span className={styles.indicator}>
              <RadioGroupPrimitive.Indicator className={styles.dot} />
            </span>
            <span className={styles.itemLabel}>{opt.label}</span>
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
      {error && <span className={styles.error}>{error}</span>}
    </div>
  )
}
