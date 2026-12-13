import type { SVGProps } from 'react'

export const ArrowRightIcon = ({
  size = 16,
  className,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    xmlns="http://www.w3.org/2000/svg"
    fill="currentColor"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M0 0h48v48H0z" fill="none" />
    <path d="M8 26h25.172l-14 14L22 42.828 40.828 24 22 5.172 19.172 8l14 14H8z" />
  </svg>
)
