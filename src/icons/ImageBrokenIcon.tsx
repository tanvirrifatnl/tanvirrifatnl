import type { SVGProps } from 'react'

export const ImageBrokenIcon = ({ size = 18, className, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
    <rect x="3" y="4.5" width="18" height="15" rx="1.5" />
    <path d="M3 16l5-5 4 4 3-3 6 6" />
    <path d="M3 3l18 18" />
  </svg>
)
