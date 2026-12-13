/* eslint-disable @next/next/no-img-element */
import styles from './index.module.css'
import Container from '@/components/frontend/layout/Container'
import HeroTitle from '@/components/frontend/ui/HeroTitle'
import Title from '@/components/frontend/ui/Title'

export default function Story() {
  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.hero}>
          <div className={styles.heroCopy}>
            <HeroTitle
              eyebrow="Tanvir Rifat"
              eyebrowVariant="default"
              title="Real estate, without the runaround."
              description="Direct, informed guidance for buyers and sellers across St. John's, Mount Pearl, and the Avalon Peninsula."
              variant="normal"
            />
          </div>

          <figure className={styles.portrait}>
            <div className={styles.imageWrap}>
              <img
                src="/images/tanvir.jpeg"
                alt="Tanvir Rifat, real estate advisor in Newfoundland"
                className={styles.image}
                loading="eager"
              />
            </div>
            <figcaption className={styles.caption}>
              St. John&apos;s, Newfoundland &amp; Labrador
            </figcaption>
          </figure>
        </div>

        <div className={styles.story}>
          <div className={styles.storyHead}>
            <Title
              align="left"
              eyebrow="The approach"
              title="How I work."
            />
          </div>

          <div className={styles.body}>
            <p>
              I got into real estate because I was tired of watching good people get bad advice.
              Buyers overpaying. Sellers leaving money on the table. Deals stalling over details
              nobody explained. My job is to make sure none of that happens to you.
            </p>
            <p>
              I work across St. John&apos;s, Mount Pearl, and the Avalon Peninsula. I know which
              streets hold value, which listings are priced wrong, and which offers are worth
              walking away from. You get that read before you sign anything - not after.
            </p>
            <p>
              Away from the desk, you&apos;ll find me on the East Coast Trail or grabbing coffee on
              Water Street. If you want to talk about buying, selling, or just want a second
              opinion, reach out. No pressure. No pitch. Just straight answers.
            </p>
          </div>
        </div>

        <div className={styles.cta}>
          <div>
            <h3 className={styles.ctaTitle}>Ready when you are.</h3>
            <p className={styles.ctaText}>
              One conversation. No pressure, no pitch - just a clear read on where you stand.
            </p>
          </div>
          <a href="/contact" className={styles.ctaButton}>
            Let&apos;s talk
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </Container>
    </section>
  )
}
