import type { SVGProps } from 'react'

export const LinkIcon = ({ size = 18, className, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
    <path d="M9.6 14.4 14.4 9.6" />
    <path d="M12.8 6.3 14 5.1a4 4 0 0 1 5.7 5.7l-2.1 2.1a4 4 0 0 1-5.7 0" />
    <path d="M11.2 17.7 10 18.9a4 4 0 0 1-5.7-5.7l2.1-2.1a4 4 0 0 1 5.7 0" />
  </svg>
)
