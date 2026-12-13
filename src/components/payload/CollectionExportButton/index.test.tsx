import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import CollectionExportButton from './index'

const mockUsePathname = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  usePathname: mockUsePathname,
}))

vi.mock('./AdvancedExportDialog', () => ({
  default: ({
    collectionSlug,
    open,
    onOpenChange,
  }: {
    collectionSlug: string
    open: boolean
    onOpenChange: (open: boolean) => void
  }) =>
    open ? (
      <div data-testid="advanced-export-dialog">
        <span>Advanced Export for {collectionSlug}</span>
        <button onClick={() => onOpenChange(false)}>Close</button>
      </div>
    ) : null,
}))

const mockUseSelection = vi.hoisted(() =>
  vi.fn(() => ({
    count: 0,
    selectedIDs: [],
    selectAll: 'none' as const,
  })),
)

const mockUseListQuery = vi.hoisted(() =>
  vi.fn(() => ({
    query: { where: undefined, sort: undefined },
  })),
)

const mockUseTableColumns = vi.hoisted(() =>
  vi.fn(() => ({
    columns: [],
  })),
)

vi.mock('@payloadcms/ui', () => ({
  Button: ({
    buttonStyle,
    children,
    el,
    extraButtonProps = {},
    margin,
    onClick,
    size,
    url,
  }: {
    buttonStyle?: string
    children?: ReactNode
    el?: string
    extraButtonProps?: Record<string, unknown>
    margin?: boolean
    onClick?: () => void
    size?: string
    url?: string
  }) => {
    const className = [
      'btn',
      buttonStyle ? `btn--style-${buttonStyle}` : '',
      size ? `btn--size-${size}` : '',
      margin === false ? 'btn--no-margin' : '',
    ]
      .filter(Boolean)
      .join(' ')

    const { onClick: extraOnClick, title, style, ...rest } = extraButtonProps as Record<string, unknown>

    const clickHandler = onClick || extraOnClick as (() => void) | undefined

    const commonProps = {
      className,
      title: typeof title === 'string' ? title : undefined,
      style: style as React.CSSProperties | undefined,
      onClick: clickHandler,
      ...rest,
    }

    if (el === 'anchor') {
      return <a href={url} {...commonProps}>{children}</a>
    }

    if (el === 'div') {
      return <div {...commonProps}>{children}</div>
    }

    return <button {...commonProps}>{children}</button>
  },
  useSelection: mockUseSelection,
  useListQuery: mockUseListQuery,
  useTableColumns: mockUseTableColumns,
}))

function renderWithHeaderTarget(path = '/admin/collections/clients') {
  mockUsePathname.mockReturnValue(path)
  document.body.innerHTML = `
    <main>
      <div class="collection-list collection-list--clients">
        <header class="list-header">
          <div class="list-header__title-actions"></div>
        </header>
      </div>
    </main>
  `

  return render(<CollectionExportButton />)
}

describe('CollectionExportButton', () => {
  it('portals the main Export Excel button into the collection title actions', async () => {
    renderWithHeaderTarget()

    const label = await screen.findByTitle('Export clients to Excel')
    const titleActions = document.querySelector(
      '.collection-list--clients .list-header__title-actions',
    )

    expect(label.textContent).toBe('Export Excel')
    expect(label.classList.contains('btn')).toBe(true)
    expect(label.classList.contains('btn--style-pill')).toBe(true)
    expect(label.classList.contains('btn--size-small')).toBe(true)
    expect(titleActions?.contains(label)).toBe(true)
  })

  it('renders the chevron button that opens the advanced dialog', async () => {
    renderWithHeaderTarget()

    const arrowBtn = await screen.findByTitle('Advanced export options')

    expect(arrowBtn).toBeTruthy()
    expect(arrowBtn.classList.contains('btn')).toBe(true)
  })

  it('opens the advanced dialog when the chevron is clicked', async () => {
    renderWithHeaderTarget()

    const arrowBtn = await screen.findByTitle('Advanced export options')
    fireEvent.click(arrowBtn)

    const dialog = await screen.findByTestId('advanced-export-dialog')
    expect(dialog).toBeTruthy()
    expect(dialog.textContent).toContain('Advanced Export for clients')
  })

  it('closes the advanced dialog', async () => {
    renderWithHeaderTarget()

    const arrowBtn = await screen.findByTitle('Advanced export options')
    fireEvent.click(arrowBtn)

    const closeBtn = await screen.findByRole('button', { name: 'Close' })
    fireEvent.click(closeBtn)

    expect(screen.queryByTestId('advanced-export-dialog')).toBeNull()
  })

  it('does not render outside collection routes', () => {
    mockUsePathname.mockReturnValue('/admin')

    const { container } = render(<CollectionExportButton />)

    expect(container.textContent).toBe('')
  })

  it('does not render when the list header target is missing', () => {
    mockUsePathname.mockReturnValue('/admin/collections/clients')
    document.body.innerHTML = '<main />'

    const { container } = render(<CollectionExportButton />)

    expect(container.textContent).toBe('')
    expect(screen.queryByRole('link', { name: 'Export Excel' })).toBeNull()
  })
})
