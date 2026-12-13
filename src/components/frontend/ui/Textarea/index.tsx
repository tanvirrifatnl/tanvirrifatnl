'use client'

import { forwardRef } from 'react'
import styles from './index.module.css'

type Props = {
  label?: string
  error?: string
} & React.TextareaHTMLAttributes<HTMLTextAreaElement>

const Textarea = forwardRef<HTMLTextAreaElement, Props>(
  ({ label, error, className, id, required, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className={styles.wrapper}>
        {label && (
          <label className={styles.label} htmlFor={inputId}>
            {label}
            {required && <span className={styles.required}>*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          required={required}
          className={`${styles.textarea}${className ? ' ' + className : ''}`}
          {...props}
        />
        {error && <span className={styles.error}>{error}</span>}
      </div>
    )
  },
)

Textarea.displayName = 'Textarea'

export default Textarea
