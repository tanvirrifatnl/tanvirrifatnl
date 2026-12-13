'use client'

import { forwardRef, type ReactNode } from 'react'
import styles from './index.module.css'

type Props = {
  label?: string
  error?: string
  leftIcon?: ReactNode
  rightElement?: ReactNode
} & React.InputHTMLAttributes<HTMLInputElement>

const Input = forwardRef<HTMLInputElement, Props>(
  ({ label, error, className, id, leftIcon, rightElement, required, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className={styles.wrapper}>
        {label && (
          <label className={styles.label} htmlFor={inputId}>
            {label}
            {required && <span className={styles.required}>*</span>}
          </label>
        )}
        <div className={styles.inputWrap}>
          {leftIcon && <span className={styles.leftIcon}>{leftIcon}</span>}
          <input
            ref={ref}
            id={inputId}
            required={required}
            className={`${styles.input}${leftIcon ? ' ' + styles.hasLeftIcon : ''}${rightElement ? ' ' + styles.hasRightElement : ''}${className ? ' ' + className : ''}`}
            {...props}
          />
          {rightElement && <span className={styles.rightElement}>{rightElement}</span>}
        </div>
        {error && <span className={styles.error}>{error}</span>}
      </div>
    )
  },
)

Input.displayName = 'Input'

export default Input
