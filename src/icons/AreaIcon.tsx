import type { SVGProps } from 'react'

export const AreaIcon = ({ size = 18, className, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
    <path d="M4 4h7" />
    <path d="M4 4v7" />
    <path d="M20 20h-7" />
    <path d="M20 20v-7" />
    <path d="M4 20h7" />
    <path d="M4 20v-7" />
    <path d="M20 4h-7" />
    <path d="M20 4v7" />
  </svg>
)
