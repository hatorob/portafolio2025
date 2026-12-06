// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import type { SiteSection } from '../../../core/domain/entities'
import type { Hop } from '../../lib/home'
import { ExperienceSection } from './ExperienceSection'

afterEach(cleanup)

const section = { kicker: '$ traceroute --carrera', title: 'Experiencia', subtitle: '' } as unknown as SiteSection
const hop = (id: string, current: boolean) => ({
  number: '01', period: '2020',
  experience: { id, role: `Rol ${id}`, company: 'Acme', area: '', current, companyDescription: `Desc ${id}`, responsibilities: [`Tarea ${id}`], skills: [] },
}) as unknown as Hop

describe('ExperienceSection: despliegue', () => {
  it('mantiene el detalle en el DOM cerrado, sin foco ni lectores, y lo abre con el botón', async () => {
    const { container } = render(<ExperienceSection section={section} hops={[hop('a', true), hop('b', false)]} status="ready" onRetry={() => {}} />)
    const cerrado = container.querySelector('#salto-b')!
    expect(cerrado).toHaveTextContent('Tarea b')
    expect(cerrado).toHaveAttribute('inert')
    expect(container.querySelector('#salto-a')).not.toHaveAttribute('inert')

    const boton = screen.getByRole('button', { name: /Rol b/ })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(boton).toHaveAttribute('aria-controls', 'salto-b')
    await userEvent.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'true')
    expect(cerrado).not.toHaveAttribute('inert')
  })

  it('el kicker completo está disponible para lectores desde el primer render', () => {
    const { container } = render(<ExperienceSection section={section} hops={[hop('a', true)]} status="ready" onRetry={() => {}} />)
    expect(container.querySelector('.ui-cabecera__kicker > .visually-hidden')).toHaveTextContent('$ traceroute --carrera')
  })
})
