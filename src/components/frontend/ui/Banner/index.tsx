import Button from "@/components/frontend/ui/Button";
import Container from "@/components/frontend/layout/Container";
import Eyebrow from "@/components/frontend/ui/Eyebrow";
import styles from "./index.module.css";
import { ArrowRightIcon } from "@/icons/ArrowRightIcon";

export type ContactInfo = {
  label: string;
  value: string;
};

export type ContactCTABannerVariant =
  "split" | "centered" | "card" | "minimal" | "overlay";

export type ContactCTABannerProps = {
  variant?: ContactCTABannerVariant;
  eyebrow?: string;
  title: string;
  description: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  contactInfo?: ContactInfo[];
  bgImage?: string;
  className?: string;
  ctaButtonArrow?: boolean;
};

const VARIANT_CLASS: Record<ContactCTABannerVariant, string> = {
  split: styles.variantSplit,
  centered: styles.variantCentered,
  card: styles.variantCard,
  minimal: styles.variantMinimal,
  overlay: styles.variantOverlay,
};

export default function Banner({
  variant = "split",
  eyebrow = "Let's talk",
  title,
  description,
  primaryCtaLabel,
  primaryCtaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
  contactInfo,
  bgImage,
  className,
}: ContactCTABannerProps) {
  const contacts = contactInfo ?? [];
  const hasContacts = contacts.length > 0;
  const isOverlay = variant === "overlay";

  return (
    <section
      data-variant={variant}
      className={`${styles.section} ${VARIANT_CLASS[variant]} ${className ?? ""}`}
      style={
        isOverlay && bgImage
          ? { backgroundImage: `url(${bgImage})` }
          : undefined
      }
    >
      <Container>
        <div className={styles.inner}>
          <div className={styles.textCol}>
            {eyebrow && (
              <div className={isOverlay ? styles.glassEyebrow : ""}>
                <Eyebrow>{eyebrow}</Eyebrow>
              </div>
            )}
            <h2 className={styles.title}>{title}</h2>
            <p className={styles.description}>{description}</p>

            <div className={styles.ctaRow}>
              <Button
                href={primaryCtaHref}
                variant="light"
                size="lg"
                width="fit-content"
                className={styles.ctaAction}
                animateArrow
                rightIcon={<ArrowRightIcon size={16} />}
              >
                {primaryCtaLabel}
              </Button>
              {secondaryCtaLabel && secondaryCtaHref ? (
                <Button
                  href={secondaryCtaHref}
                  variant="light"
                  size="lg"
                  width="fit-content"
                  className={styles.ctaAction}
                  animateArrow
                  rightIcon={<ArrowRightIcon size={16} />}
                >
                  {secondaryCtaLabel}
                </Button>
              ) : null}
            </div>
          </div>

          {/* Contact info is hidden on overlay variant to keep the hero clean */}
          {hasContacts && !isOverlay && (
            <div className={styles.contactCol}>
              {contacts.map((item) => (
                <div className={styles.contactItem} key={item.label}>
                  <span className={styles.contactLabel}>{item.label}</span>
                  <span className={styles.contactValue}>{item.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
