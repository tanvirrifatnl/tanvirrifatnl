import type { SVGProps } from 'react'

export const CloseIcon = ({ size = 18, className, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className={className} {...props}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)
