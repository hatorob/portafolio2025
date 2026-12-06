// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import type { SiteContent } from '../../../core/domain/entities'
import { Hero } from './Hero'

afterEach(cleanup)

const site = { terminalCommand: '$ traceroute --carrera', heroKicker: 'k', heroHeadline: 'h', heroIntro: 'i', heroPrimaryCtaLabel: 'Ver', seoTitle: 'Nombre' } as unknown as SiteContent
const terminal = [{ number: '01', text: 'Primera', last: false }, { number: '02', text: 'Actual', last: true }]

describe('Hero: terminal', () => {
  it('deja el texto completo a lectores de pantalla desde el primer render y oculta la capa animada', () => {
    const { container } = render(<Hero site={site} photoUrl="" cvUrl="" terminal={terminal} />)
    const lector = container.querySelector('.portada__terminal > .visually-hidden')
    expect(lector).toHaveTextContent('$ traceroute --carrera')
    expect(lector).toHaveTextContent('01 Primera')
    expect(lector).toHaveTextContent('02 Actual ✓')
    expect(container.querySelector('.portada__pantalla')).toHaveAttribute('aria-hidden', 'true')
  })
})
