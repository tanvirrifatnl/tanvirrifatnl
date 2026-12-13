import type { SVGProps } from 'react'

export const UserProfileIcon = ({
  size = 24,
  className,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    className={className}
    {...props}
  >
    <path
      data-profile-body
      d="M9 15h6a5 5 0 0 1 5 5 1 1 0 0 1-1 1H5a1 1 0 0 1-1-1 5 5 0 0 1 5-5"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    />
    <circle
      data-profile-head
      cx="12"
      cy="7"
      r="4"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    />
  </svg>
)
