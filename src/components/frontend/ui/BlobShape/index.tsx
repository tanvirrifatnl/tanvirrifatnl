import styles from './index.module.css'

type Props = {
  className?: string
}

export default function BlobShape({ className }: Props) {
  return (
    <div className={`${styles.blob} ${className ?? ''}`} aria-hidden="true">
      <div className={styles.inner} />
    </div>
  )
}
