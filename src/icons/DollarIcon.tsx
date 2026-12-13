import type { SVGProps } from 'react'

export const DollarIcon = ({ size = 18, className, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
    <line x1="12" y1="2" x2="12" y2="22" />
    <path d="M17 7.5a3.5 3.5 0 0 0-3.2-2.5h-3.6a3.5 3.5 0 0 0 0 7h2.6a3.5 3.5 0 0 1 0 7H8.2A3.5 3.5 0 0 1 7 16.5" />
  </svg>
)
