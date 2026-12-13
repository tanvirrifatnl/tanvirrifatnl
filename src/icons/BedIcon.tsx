import type { SVGProps } from 'react'

export const BedIcon = ({ size = 18, className, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
    <path d="M3 11V5h2v4h6V6.5A2.5 2.5 0 0 1 13.5 4H18a3 3 0 0 1 3 3v4" />
    <path d="M3 20v-7h18v7" />
    <path d="M3 16h18" />
  </svg>
)
