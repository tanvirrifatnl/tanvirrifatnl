import styles from './index.module.css'
import Container from '@/components/frontend/layout/Container'
import HeroTitle from '@/components/frontend/ui/HeroTitle'

export default function Hero() {
  return (
    <section className={styles.section}>
      <div
        className={styles.imageWrapper}
        style={{ '--bg-image': 'url(/images/mortgage-cta.png)' } as React.CSSProperties}
      />
      <Container>
        <div className={styles.layout}>
          <HeroTitle
            eyebrow="Mortgage Calculator"
            title="Estimate your monthly mortgage payments."
            description="Plan your home purchase with confidence. Use our calculator to estimate monthly payments, explore different scenarios, and find a budget that works for you."
            variant="normal"
            actions={[
              { label: 'Calculate Now', href: '#calculator', variant: 'primary' },
            ]}
          />
        </div>
      </Container>
    </section>
  )
}
