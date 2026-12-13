import React from "react";
import styles from "./index.module.css";
import Container from "@/components/frontend/layout/Container";
import HeroTitle from "@/components/frontend/ui/HeroTitle";
import { ArrowRightIcon } from "@/icons/ArrowRightIcon";

export default function HeroSection() {
  return (
    <div className={styles.heroSection}>
      <Container>
        <div className={styles.heroInner}>
          <div className={styles.heroContent}>
            <HeroTitle
              title="Find your place in St. John's."
              description="Explore homes for sale in St. John's, Mount Pearl, Paradise, and Conception Bay South."
              actions={[
                {
                  label: "Browse homes",
                  href: "/listing",
                  variant: "light",
                  className: styles.heroAction,
                  rightIcon: <ArrowRightIcon size={16} />,
                  animateArrow: true,
                },
              ]}
            />
            <p className={styles.heroNote}>
              Local guidance for your next move across Newfoundland.
            </p>
          </div>
        </div>
      </Container>
    </div>
  );
}
