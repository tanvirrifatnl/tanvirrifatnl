import type { SVGProps } from 'react'

export const TagIcon = ({ size = 20, className, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
    <path d="M20.6 13.3 13.3 20.6a2 2 0 0 1-2.8 0l-6.1-6.1A2 2 0 0 1 3.8 13V5A1.2 1.2 0 0 1 5 3.8h8a2 2 0 0 1 1.4.6l6.2 6.1a2 2 0 0 1 0 2.8Z" />
    <circle cx="8.2" cy="8.2" r="1.4" />
  </svg>
)
