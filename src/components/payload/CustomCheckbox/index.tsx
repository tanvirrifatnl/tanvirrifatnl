'use client'

import React, { useCallback, useId } from 'react'
import type { CheckboxFieldClientComponent, Validate } from 'payload'
import {
  FieldDescription,
  FieldError,
  FieldLabel,
  RenderCustomComponent,
  fieldBaseClass,
  useField,
  withCondition,
} from '@payloadcms/ui'
import { CheckboxCheckIcon } from '@/icons'
import styles from './checkbox.module.css'

interface CustomCheckboxProps {
  checked?: boolean
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  disabled?: boolean
  name?: string
  value?: string
  id?: string
  required?: boolean
  className?: string
  label?: React.ReactNode
}

export const CustomCheckbox: React.FC<CustomCheckboxProps> = ({
  checked = false,
  onChange,
  disabled = false,
  name,
  value,
  id,
  required = false,
  className = '',
  label,
}) => {
  const generatedId = useId()
  const uniqueId = id || `checkbox-${generatedId}`

  return (
    <div className={`${styles.checkboxWrapper} ${className}`}>
      <input
        type="checkbox"
        id={uniqueId}
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        required={required}
        className={styles.checkboxInput}
        aria-label={typeof label === 'string' ? label : name}
      />
      <label htmlFor={uniqueId} className={styles.checkboxLabel}>
        <span className={styles.checkboxBox}>
          <CheckboxCheckIcon className={styles.checkboxIcon} />
        </span>
        {label && (
          <span className={styles.labelText}>
            {label}
            {required && <span className={styles.required}>*</span>}
          </span>
        )}
      </label>
    </div>
  )
}

const CustomCheckboxFieldComponent: CheckboxFieldClientComponent = (props) => {
  const {
    checked: checkedFromProps,
    disableFormData,
    field,
    field: { admin: { className, description } = {}, label, localized, required } = {},
    id,
    onChange: onChangeFromProps,
    path: pathFromProps,
    readOnly,
    validate,
  } = props

  const memoizedValidate = useCallback<Validate>(
    (value, options) => {
      if (typeof validate === 'function') {
        return validate(Boolean(value), {
          ...(options as object),
          required,
        } as Parameters<NonNullable<typeof validate>>[1])
      }

      return true
    },
    [required, validate],
  )

  const {
    customComponents: { Description, Error, Label } = {},
    disabled,
    path,
    setValue,
    showError,
    value,
  } = useField<boolean>({
    disableFormData,
    potentiallyStalePath: pathFromProps,
    validate: memoizedValidate,
  })

  const checked = checkedFromProps ?? Boolean(value)
  const fieldID = id || `field-${path.replace(/\./g, '__')}`
  const isDisabled = Boolean(readOnly || disabled)

  const handleChange = () => {
    if (isDisabled) return

    const nextValue = !checked
    setValue(nextValue)
    onChangeFromProps?.(nextValue)
  }

  return (
    <div
      className={[
        fieldBaseClass,
        'checkbox',
        styles.payloadCheckboxField,
        className,
        showError && 'error',
        checked && 'checkbox--checked',
        isDisabled && 'read-only',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <RenderCustomComponent
        CustomComponent={Error}
        Fallback={<FieldError path={path} showError={showError} />}
      />
      <CustomCheckbox
        checked={checked}
        disabled={isDisabled}
        id={fieldID}
        label={typeof label === 'string' ? label : undefined}
        name={path}
        onChange={handleChange}
        required={required}
      />
      {typeof label !== 'string' && (
        <RenderCustomComponent
          CustomComponent={Label}
          Fallback={
            <FieldLabel label={label} localized={localized} path={path} required={required} />
          }
        />
      )}
      <RenderCustomComponent
        CustomComponent={Description}
        Fallback={<FieldDescription description={description} path={path} />}
      />
    </div>
  )
}

export default withCondition(CustomCheckboxFieldComponent)
