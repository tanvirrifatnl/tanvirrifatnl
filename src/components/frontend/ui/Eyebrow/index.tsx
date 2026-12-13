import styles from './index.module.css'

type EyebrowProps = {
  children: React.ReactNode
  className?: string
  variant?: 'default' | 'light'
}

export default function Eyebrow({ children, className, variant = 'default' }: EyebrowProps) {
  return (
    <span className={`${styles.base} ${styles[variant]} ${className ?? ''}`}>
      {children}
    </span>
  )
}
