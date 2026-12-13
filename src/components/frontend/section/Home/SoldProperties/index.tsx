import Button from '@/components/frontend/ui/Button'
import PropertyCard from '@/components/frontend/ui/PropertyCard/PropertyCard'
import type { PropertyCardData } from '@/components/frontend/ui/PropertyCard/PropertyCard'
import Title from '@/components/frontend/ui/Title'
import { ArrowTopRightIcon } from '@/icons'
import Container from '@/components/frontend/layout/Container'
import styles from './index.module.css'

type SoldPropertiesProps = {
  properties: PropertyCardData[]
}

export default function SoldProperties({ properties }: SoldPropertiesProps) {
  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.wrapper}>
          <Title
            title="Sold Properties"
            subtitle="Homes we've successfully sold — proof of our market expertise."
            eyebrow="Past sales"
            className={styles.title}
          />

          {properties.length === 0 ? (
            <p className={styles.emptyMessage}>No sold properties yet!</p>
          ) : (
            <>
              <div className={styles.grid}>
                {properties.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    href={`/sold-properties/${property.slug}`}
                  />
                ))}
              </div>

              <div className={styles.footer}>
                <Button
                  href="/sold-properties"
                  size="md"
                  variant="secondary"
                  rightIcon={<ArrowTopRightIcon size={20} />}
                >
                  View All Sold Homes
                </Button>
              </div>
            </>
          )}
        </div>
      </Container>
    </section>
  )
}
