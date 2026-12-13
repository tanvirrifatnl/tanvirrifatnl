'use client'

import * as SelectPrimitive from '@radix-ui/react-select'
import { ChevronIcon, CheckIcon } from '@/icons'
import styles from './index.module.css'

const PLACEHOLDER_VALUE = '__placeholder__'

type Option = {
  value: string
  label: string
}

type Props = {
  label?: string
  options: Option[]
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  error?: string
  required?: boolean
}

export default function Select({ label, options, value, onChange, placeholder, error, required }: Props) {
  const internalValue = value || PLACEHOLDER_VALUE

  const items = placeholder
    ? [{ value: PLACEHOLDER_VALUE, label: placeholder }, ...options]
    : options

  function handleChange(next: string) {
    if (next === PLACEHOLDER_VALUE) return
    onChange?.(next)
  }

  return (
    <div className={styles.wrapper}>
      {label && (
        <label className={styles.label}>
          {label}
          {required && <span className={styles.required}>*</span>}
        </label>
      )}
      <SelectPrimitive.Root value={internalValue} onValueChange={handleChange}>
        <SelectPrimitive.Trigger className={styles.trigger} aria-label={label}>
          <SelectPrimitive.Value
            className={`${styles.value}${!value ? ' ' + styles.valuePlaceholder : ''}`}
          />
          <SelectPrimitive.Icon className={styles.chevron}>
            <ChevronIcon size={14} />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content className={styles.content} position="popper" sideOffset={4}>
            <SelectPrimitive.ScrollUpButton className={styles.scrollButton}>
              <ChevronIcon size={12} />
            </SelectPrimitive.ScrollUpButton>
            <SelectPrimitive.Viewport className={styles.viewport}>
              {items.map((option) => {
                const isPlaceholder = option.value === PLACEHOLDER_VALUE
                return (
                  <SelectPrimitive.Item
                    key={option.value}
                    value={option.value}
                    className={`${styles.item}${isPlaceholder ? ' ' + styles.itemPlaceholder : ''}`}
                  >
                    <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                    {isPlaceholder ? (
                      <span className={styles.itemIndicator} />
                    ) : (
                      <SelectPrimitive.ItemIndicator className={styles.itemIndicator}>
                        <CheckIcon size={14} />
                      </SelectPrimitive.ItemIndicator>
                    )}
                  </SelectPrimitive.Item>
                )
              })}
            </SelectPrimitive.Viewport>
            <SelectPrimitive.ScrollDownButton className={styles.scrollButton}>
              <ChevronIcon size={12} />
            </SelectPrimitive.ScrollDownButton>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {error && <span className={styles.error}>{error}</span>}
    </div>
  )
}
