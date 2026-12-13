import type { SVGProps } from 'react'

export const MoonIcon = ({ size = 20, className, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M20.99 12.79A9 9 0 1111.21 3 7 7 0 0020.99 12.79z" />
  </svg>
)
