import type { ReactNode } from "react";
import Button from "@/components/frontend/ui/Button";
import type { ButtonVariant } from "@/components/frontend/ui/Button";
import Eyebrow from "@/components/frontend/ui/Eyebrow";
import styles from "./index.module.css";

export type HeroAction = {
  label: string;
  href: string;
  variant?: ButtonVariant;
  className?: string;
  rightIcon?: ReactNode;
  animateArrow?: boolean;
};

export type HeroTitleProps = {
  eyebrow?: string;
  eyebrowVariant?: "default" | "light";
  title: string;
  description?: string;
  variant?: "invert" | "normal";
  actions?: HeroAction[];
  className?: string;
};

export default function HeroTitle({
  eyebrow,
  eyebrowVariant = "default",
  title,
  description,
  variant = "invert",
  actions,
  className,
}: HeroTitleProps) {
  return (
    <div className={`${styles.wrapper} ${className ?? ""}`}>
      {eyebrow && <Eyebrow variant={eyebrowVariant}>{eyebrow}</Eyebrow>}
      <h1
        className={`${styles.title} ${variant === "normal" ? styles.titleNormal : ""}`}
      >
        {title}
      </h1>
      {description && (
        <p
          className={`${styles.description} ${variant === "normal" ? styles.descriptionNormal : ""}`}
        >
          {description}
        </p>
      )}
      {actions && actions.length > 0 && (
        <div className={styles.actions}>
          {actions.map((action) => (
            <Button
              width="fit-content"
              key={action.label}
              href={action.href}
              variant={action.variant ?? "primary"}
              size="lg"
              className={action.className}
              rightIcon={action.rightIcon}
              animateArrow={action.animateArrow}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
