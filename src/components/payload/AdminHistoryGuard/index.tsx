'use client'

import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { useEffect } from 'react'

export default function AdminHistoryGuard({ children }: { children?: ReactNode }) {
  const router = useRouter()

  useEffect(() => {
    const refreshIfHistoryRestore = () => {
      const navigationEntry = performance.getEntriesByType('navigation')[0] as
        | PerformanceNavigationTiming
        | undefined

      if (navigationEntry?.type === 'back_forward') {
        router.refresh()
      }
    }

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        window.location.reload()
        return
      }

      refreshIfHistoryRestore()
    }

    refreshIfHistoryRestore()
    window.addEventListener('pageshow', handlePageShow)

    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [router])

  return children
}
