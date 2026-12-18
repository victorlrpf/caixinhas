import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ProgressBar, ProgressRing } from './ProgressBar'

const fill = () => screen.getByRole('progressbar').firstElementChild as HTMLElement

describe('ProgressBar', () => {
  it('preenche a barra na porcentagem certa', () => {
    render(<ProgressBar percent={42.6} />)
    expect(fill().style.width).toBe('42.6%')
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '43')
  })

  it('não passa de 100% quando a meta é ultrapassada', () => {
    render(<ProgressBar percent={130} />)
    expect(fill().style.width).toBe('100%')
  })

  it('não fica negativa', () => {
    render(<ProgressBar percent={-10} />)
    expect(fill().style.width).toBe('0%')
  })
})

describe('ProgressRing', () => {
  it('mostra a porcentagem da meta', () => {
    render(<ProgressRing percent={25} />)
    expect(screen.getByText('25%')).toBeInTheDocument()
    expect(screen.getByText('da meta')).toBeInTheDocument()
  })

  it('mostra uma casa decimal abaixo de 10%', () => {
    render(<ProgressRing percent={2.46} />)
    expect(screen.getByText('2,5%')).toBeInTheDocument()
  })

  it('arredonda acima de 10%', () => {
    render(<ProgressRing percent={66.666} />)
    expect(screen.getByText('67%')).toBeInTheDocument()
  })
})
