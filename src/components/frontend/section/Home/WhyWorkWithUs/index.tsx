import React from 'react'
import styles from './index.module.css'
import Container from '@/components/frontend/layout/Container'
import Title from '@/components/frontend/ui/Title'
import { PropertiesIcon, HomeIcon, ShieldCheckIcon } from '@/icons'

const features = [
  {
    title: 'Wide Range of Properties',
    text: 'We offer expert legal help for all related property items in Dubai.',
    icon: PropertiesIcon,
  },
  {
    title: 'Buy or Rent Homes',
    text: 'We sell your home at the best market price and very quickly as well.',
    icon: HomeIcon,
  },
  {
    title: 'Trusted by Thousands',
    text: 'We offer you free consultancy to get a loan for your new home.',
    icon: ShieldCheckIcon,
  },
]

export default function WhyWorkWithUs() {
  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.wrapper}>
          <Title
            title="Why You Should Work With Me?"
            subtitle="Expert guidance every step of the way - from search to sale."
            eyebrow="Why Me"
          />

          <div className={styles.grid}>
            {features.map((item, index) => {
              const Icon = item.icon
              return (
                <div className={styles.card} key={index}>
                  <div className={styles.iconWrapper}>
                    <Icon size={56} />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      </Container>
    </section>
  )
}
