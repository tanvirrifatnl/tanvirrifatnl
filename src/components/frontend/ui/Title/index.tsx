import Eyebrow from '@/components/frontend/ui/Eyebrow'
import styles from './index.module.css'

type TitleProps = {
  title: string
  subtitle?: string
  eyebrow?: string
  align?: 'center' | 'left' | 'right'
  className?: string
  bottomSpace?: string
}

export default function Title({ title, subtitle, eyebrow, align = 'center', className, bottomSpace }: TitleProps) {
  const alignClass = styles[`align${align.charAt(0).toUpperCase() + align.slice(1)}`]

  return (
    <div className={`${styles.wrapper} ${alignClass} ${className ?? ''}`} style={{ marginBottom: bottomSpace } as React.CSSProperties}>
      {eyebrow && <div className={styles.eyebrowSpacer}><Eyebrow>{eyebrow}</Eyebrow></div>}
      <h2 className={styles.title}>{title}</h2>
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
    </div>
  )
}
