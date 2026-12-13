import type { SVGProps } from 'react'

export const HomeIcon = ({
  size = 20,
  className,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 61 60"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
    className={className}
  >
    <path
      d="M17.81 43.2q0-.8.6-1.4t1.2-.6h20.8q.6 0 1.2.6t.6 1.4-.6 1.3-1.2.5h-20.8q-.6 0-1.2-.5t-.6-1.3m20.2-38.6q-3.4-2.8-8-2.8t-8 2.8l-15 11.6q-2.4 2-3.8 4.6a11.6 11.6 0 0 0-1.4 5.6v18.8q0 3.4 1.8 6.4t4.8 4.8 6.6 1.8h30q3.6 0 6.6-1.8t4.8-4.8 1.8-6.4V26.4q0-3-1.4-5.6t-3.8-4.6zm-13.8 3q2.6-2 5.8-2t5.8 2l15 11.6a11.4 11.4 0 0 1 2.6 3.3q1 1.9 1 3.9v18.8q0 3.8-2.8 6.5t-6.6 2.7h-30q-3.8 0-6.6-2.7t-2.8-6.5V26.4q0-2 1-3.9a11.4 11.4 0 0 1 2.6-3.3z"
      fill="var(--text-primary)"
    />
  </svg>
)
