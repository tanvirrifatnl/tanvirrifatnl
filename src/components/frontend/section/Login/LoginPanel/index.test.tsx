import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import LoginPanel from './index'

vi.mock('next-auth/react', () => ({
  signIn: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}))

vi.mock('@/components/frontend/ui/BlobShape', () => ({
  default: () => <div data-testid="blob" />,
}))

describe('LoginPanel', () => {
  it('renders a forgot password link', () => {
    render(<LoginPanel redirectTo="/profile" />)

    const link = screen.getByRole('link', { name: 'Forgot password?' })
    expect(link.getAttribute('href')).toBe('/forgot-password')
  })
})
