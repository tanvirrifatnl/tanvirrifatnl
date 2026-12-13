import type { SVGProps } from 'react'

export const HeartIcon = ({
  size = 24,
  className,
  filled,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number; filled?: boolean }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    aria-hidden="true"
    stroke="currentColor"
    strokeWidth="2.25"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M20.8 4.6c-1.7-1.8-4.5-1.8-6.2 0L12 7.2 9.4 4.6c-1.7-1.8-4.5-1.8-6.2 0-1.8 1.9-1.8 4.9 0 6.7L12 20l8.8-8.7c1.8-1.8 1.8-4.8 0-6.7Z" />
  </svg>
)
