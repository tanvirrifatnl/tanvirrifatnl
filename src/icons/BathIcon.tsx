import type { SVGProps } from 'react'

export const BathIcon = ({ size = 18, className, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
    <path d="M5 11V6a3 3 0 0 1 6 0" />
    <path d="M4 11h17v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3Z" />
    <path d="M8 21v-2" />
    <path d="M17 21v-2" />
  </svg>
)
