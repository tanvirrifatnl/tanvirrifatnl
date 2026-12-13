'use client'

import { ReactLenis } from 'lenis/react'
import { type ReactNode, useState } from 'react'

type Props = {
  children: ReactNode
}

export default function SmoothScrollProvider({ children }: Props) {
  const [isTouchDevice] = useState(
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches
      : true,
  )

  return (
    <ReactLenis
      root
      options={{
        anchors: {},
        lerp: 0.1,
        smoothWheel: !isTouchDevice,
        syncTouch: !isTouchDevice,
        autoToggle: true,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
      }}
    >
      {children}
    </ReactLenis>
  )
}
