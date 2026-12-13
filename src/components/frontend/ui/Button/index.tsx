import Link from "next/link";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";
import { forwardRef } from "react";

import styles from "./index.module.css";

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "ghost" | "danger" | "dark" | "light";
export type ButtonSize = "sm" | "md" | "lg" | "icon";
export type ButtonShadow = "none" | "sm" | "md" | "lg" | "xl";
export type ButtonWidth = string;

type SharedProps = {
  children?: ReactNode;
  className?: string;
  animateArrow?: boolean;
  fullWidth?: boolean;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  shadow?: ButtonShadow;
  size?: ButtonSize;
  variant?: ButtonVariant;
  width?: ButtonWidth;
};

type NativeButtonProps = SharedProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    href?: never;
  };

type LinkButtonProps = SharedProps &
  Omit<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    "className" | "children" | "href"
  > & {
    href: string;
  };

export type ButtonProps = NativeButtonProps | LinkButtonProps;

const shadowClassNames: Record<ButtonShadow | "default", string> = {
  default: styles.shadowDefault,
  none: styles.shadowNone,
  sm: styles.shadowSm,
  md: styles.shadowMd,
  lg: styles.shadowLg,
  xl: styles.shadowXl,
};

function getClassName({
  className,
  animateArrow,
  fullWidth,
  isLoading,
  shadow,
  size,
  variant,
}: Pick<
  SharedProps,
  | "animateArrow"
  | "className"
  | "fullWidth"
  | "isLoading"
  | "shadow"
  | "size"
  | "variant"
>) {
  return [
    styles.button,
    styles[variant ?? "primary"],
    shadowClassNames[shadow ?? "default"],
    styles[size ?? "md"],
    fullWidth ? styles.fullWidth : "",
    isLoading ? styles.loading : "",
    animateArrow ? styles.animateArrow : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    children,
    className,
    animateArrow,
    fullWidth = false,
    isLoading = false,
    leftIcon,
    rightIcon,
    shadow,
    size = "md",
    variant = "primary",
    width,
    ...props
  },
  ref,
) {
  const style = width ? ({ width } as React.CSSProperties) : undefined;
  const buttonClassName = getClassName({
    className,
    animateArrow,
    fullWidth,
    isLoading,
    shadow,
    size,
    variant,
  });
  const content = (
    <>
      {isLoading ? (
        <span className={styles.spinner} aria-hidden="true" />
      ) : (
        leftIcon
      )}
      {children ? <span className={styles.label}>{children}</span> : null}
      {rightIcon ? (
        <span className={animateArrow ? styles.animatedArrow : undefined}>
          {rightIcon}
        </span>
      ) : null}
    </>
  );

  if ("href" in props && props.href) {
    const { href, ...linkProps } = props;

    return (
      <Link
        className={buttonClassName}
        href={href}
        style={style}
        aria-disabled={isLoading || linkProps["aria-disabled"]}
        {...linkProps}
      >
        {content}
      </Link>
    );
  }

  const buttonProps = props as Omit<NativeButtonProps, keyof SharedProps>;

  return (
    <button
      className={buttonClassName}
      style={style}
      disabled={isLoading || buttonProps.disabled}
      ref={ref}
      type="button"
      {...buttonProps}
    >
      {content}
    </button>
  );
});

export default Button;
