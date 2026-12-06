// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Project } from './Project'

// jsdom no implementa <dialog>.showModal(): se simula con el atributo `open`.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new Event('close')) }
})
afterEach(cleanup)

const renderAt = (route: string) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[route]}>
        <Routes><Route path="/proyectos/:slug" element={<Project />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )

describe('detalle como caso de estudio', () => {
  it('muestra cabecera, ficha, secciones del caso, cifras resaltadas y stack con nombres canónicos', async () => {
    renderAt('/proyectos/chilling-time')
    expect(await screen.findByRole('heading', { level: 1, name: 'Chilling Time' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText('Proyecto profesional · 2025')).toBeInTheDocument()

    const ficha = screen.getByRole('complementary', { name: 'Ficha del proyecto' })
    expect(within(ficha).getByText('Chilling Time S.A.S.')).toBeInTheDocument()
    expect(within(ficha).getByText('Desarrollador full stack')).toBeInTheDocument()
    expect(within(ficha).getByText(/2025/)).toBeInTheDocument()
    expect(within(ficha).getByText('React')).toBeInTheDocument() // «react» guardado, «React» mostrado
    expect(within(ficha).getByText('Node.js')).toBeInTheDocument()

    expect(screen.getByRole('heading', { level: 2, name: 'El reto' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Qué hice' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Resultado' })).toBeInTheDocument()
    expect(screen.getByText('40 %').tagName).toBe('STRONG')
    expect(screen.getByRole('img', { name: 'Portada de Chilling Time' })).toHaveAttribute('fetchpriority', 'high')
    expect(screen.getByText('example.com')).toBeInTheDocument() // dominio en el marco de navegador
    expect(screen.getAllByRole('link', { name: /Ver sitio/ })[0]).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('anterior y siguiente dentro del mismo tipo, y la franja lleva al contacto', async () => {
    renderAt('/proyectos/chilling-time')
    const nav = await screen.findByRole('navigation', { name: 'Otros proyectos' })
    expect(within(nav).getByRole('link', { name: /Siguiente/ })).toHaveAttribute('href', '/proyectos/panel-de-pedidos')
    expect(within(nav).queryByRole('link', { name: /Anterior/ })).toBeNull()
    expect(await screen.findByRole('link', { name: 'Hablemos' })).toHaveAttribute('href', '/#contacto')
  })

  it('la galería abre una vista ampliada con flechas, pie de foto y cierre', async () => {
    renderAt('/proyectos/chilling-time')
    const open = await screen.findByRole('button', { name: 'Ampliar: Pantalla principal de Chilling Time' })
    await userEvent.click(open)
    const dialog = screen.getByRole('dialog', { name: 'Imagen 1 de 2' })
    expect(within(dialog).getByText('Inicio')).toBeInTheDocument()

    fireEvent.keyDown(dialog, { key: 'ArrowRight' })
    expect(screen.getByRole('dialog', { name: 'Imagen 2 de 2' })).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Imagen anterior' }))
    expect(screen.getByRole('dialog', { name: 'Imagen 1 de 2' })).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    expect(open).toHaveFocus()
  })

  it('un proyecto sencillo (solo título y descripción) se ve completo, sin secciones vacías', async () => {
    renderAt('/proyectos/panel-de-pedidos')
    expect(await screen.findByRole('heading', { level: 1, name: 'Panel de pedidos' })).toBeInTheDocument()
    expect(screen.getByText(/Panel interno para seguimiento/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'El reto' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Galería' })).toBeNull()
    expect(screen.queryByText('Cliente')).toBeNull()
    expect(screen.queryByRole('img', { name: /Portada de/ })).toBeNull()
  })
})
