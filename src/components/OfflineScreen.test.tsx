import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { OfflineScreen } from './OfflineScreen'

function goOffline(offline: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(!offline)
  act(() => {
    window.dispatchEvent(new Event(offline ? 'offline' : 'online'))
  })
}

describe('OfflineScreen', () => {
  afterEach(() => vi.restoreAllMocks())

  it('não mostra nada com internet', () => {
    render(<OfflineScreen />)
    expect(screen.queryByText('Sem internet')).not.toBeInTheDocument()
  })

  it('aparece quando a internet cai e some quando volta', () => {
    render(<OfflineScreen />)
    goOffline(true)
    expect(screen.getByRole('alert')).toHaveTextContent('Sem internet')
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
    goOffline(false)
    expect(screen.queryByText('Sem internet')).not.toBeInTheDocument()
  })
})
