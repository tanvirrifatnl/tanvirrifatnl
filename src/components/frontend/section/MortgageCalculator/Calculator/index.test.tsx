import { render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import Calculator from './index'

vi.mock('@react-pdf/renderer', () => {
  const Passthrough = ({ children }: { children?: ReactNode }) => <>{children}</>

  return {
    Document: Passthrough,
    Page: Passthrough,
    PDFDownloadLink: ({
      children,
      fileName,
    }: {
      children: (state: { loading: boolean }) => ReactNode
      fileName: string
    }) => (
      <a download={fileName} href="/mock-mortgage-report.pdf">
        {children({ loading: false })}
      </a>
    ),
    StyleSheet: {
      create: <T extends Record<string, unknown>>(styles: T) => styles,
    },
    Text: Passthrough,
    View: Passthrough,
  }
})

describe('Calculator', () => {
  it('renders a mortgage PDF download action for a valid selected scenario', async () => {
    render(<Calculator />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /download mortgage pdf/i })).toBeTruthy()
    })

    expect(screen.getByRole('link').getAttribute('download')).toBe('mortgage-report-scenario-1.pdf')
  })
})
