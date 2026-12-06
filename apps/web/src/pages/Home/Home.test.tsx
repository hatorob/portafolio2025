// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { container } from '../../../core/infraestructure/container'
import { siteSeed } from '../../../core/infraestructure/mock/site'
import { Header } from '../../components/home/Header'
import { Home } from './Home'

// Sin VITE_DATA_SOURCE los tests usan los repositorios de ejemplo (en memoria), no la API.
const renderWithApp = (ui: React.ReactNode, route = '/') => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(async () => { await container.site.update(structuredClone(siteSeed)) })
afterEach(cleanup)

describe('Home', () => {
  it('tiene un solo h1 con el nombre del perfil y muestra las cifras del sitio', async () => {
    renderWithApp(<Home />)
    await screen.findByRole('heading', { level: 1, name: 'Héctor Alejandro Toro Bernal' })
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(await screen.findByText('años en tecnología')).toBeInTheDocument()
  })

  it('la experiencia numera de la más antigua a la actual; la actual empieza abierta y las demás se abren al pulsar', async () => {
    renderWithApp(<Home />)
    const buttons = await screen.findAllByRole('button', { expanded: true })
    expect(buttons.some((b) => /03/.test(b.textContent ?? ''))).toBe(true)
    const closed = (await screen.findAllByRole('button', { expanded: false })).find((b) => /01/.test(b.textContent ?? ''))!
    await userEvent.click(closed)
    expect(closed).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(closed)
    expect(closed).toHaveAttribute('aria-expanded', 'false')
  })

  it('el selector de proyectos cambia de tipo y marca el activo con aria-pressed', async () => {
    renderWithApp(<Home />)
    expect(await screen.findByText('Chilling Time')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Profesionales' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Académicos' }))
    expect(screen.getByRole('button', { name: 'Académicos' })).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByText('Country App')).toBeInTheDocument()
    expect(screen.queryByText('Chilling Time')).toBeNull()
  })

  it('los proyectos en borrador no se muestran', async () => {
    renderWithApp(<Home />)
    await screen.findByText('Chilling Time')
    expect(screen.queryByText('Proyecto en borrador')).toBeNull()
  })

  it('una sección oculta desde el panel desaparece de la página', async () => {
    await container.site.update({ sections: { ...siteSeed.sections, skills: { ...siteSeed.sections.skills, visible: false } } })
    renderWithApp(<Home />)
    await screen.findByText('Chilling Time')
    expect(screen.queryByRole('heading', { name: 'Habilidades' })).toBeNull()
  })

  it('Copiar correo copia el correo y avisa en una región aria-live', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    renderWithApp(<Home />)
    await userEvent.click(await screen.findByRole('button', { name: 'Copiar correo' }))
    expect(writeText).toHaveBeenCalledWith('contacto@example.com')
    const aviso = await screen.findByText('Correo copiado al portapapeles')
    expect(aviso).toHaveAttribute('aria-live', 'polite')
  })
})

describe('Header', () => {
  it('muestra las secciones visibles con su texto editable y el botón de contacto', async () => {
    renderWithApp(<Header />)
    const nav = await screen.findByRole('navigation', { name: 'Principal' })
    await waitFor(() => expect(within(nav).getByText('<Experiencia />')).toBeInTheDocument())
    expect(within(nav).getByRole('link', { name: 'Hablemos' })).toHaveAttribute('href', '/#contacto')
  })

  it('no muestra en el menú una sección oculta', async () => {
    await container.site.update({ sections: { ...siteSeed.sections, blog: { ...siteSeed.sections.blog, visible: false } } })
    renderWithApp(<Header />)
    await screen.findByText('<Experiencia />')
    expect(screen.queryByText('<Blog />')).toBeNull()
  })

  it('el botón de menú abre y cierra la navegación (aria-expanded)', async () => {
    renderWithApp(<Header />)
    const button = screen.getByRole('button', { name: 'Menú' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(button)
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-expanded', 'false')
  })
})
