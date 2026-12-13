import type { SVGProps } from 'react'

export const CarIcon = ({ size = 18, className, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
    <path d="m5 12 1.6-4.2A2.8 2.8 0 0 1 9.2 6h5.6a2.8 2.8 0 0 1 2.6 1.8L19 12" />
    <path d="M4 12h16v5H4z" />
    <path d="M6.5 17v1.5" />
    <path d="M17.5 17v1.5" />
    <path d="M7.5 14.5h.01" />
    <path d="M16.5 14.5h.01" />
  </svg>
)
