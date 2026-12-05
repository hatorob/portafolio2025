// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { container } from '../../core/infraestructure/container'
import { Blog } from './Blogs/Blog'
import { Blogs } from './Blogs/Blogs'
import { Login } from './Login/Login'
import { NotFound } from './NotFound/NotFound'
import { Project } from './Projects/Project'
import { Projects } from './Projects/Projects'

// Sin VITE_DATA_SOURCE los tests usan los repositorios de ejemplo (en memoria), no la API.
const renderAt = (route: string) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path="/proyectos" element={<Projects />} />
          <Route path="/proyectos/:slug" element={<Project />} />
          <Route path="/blogs" element={<Blogs />} />
          <Route path="/blogs/:slug" element={<Blog />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

afterEach(cleanup)

describe('lista de proyectos', () => {
  it('muestra los publicados con un solo h1 y filtra por tipo y por título', async () => {
    renderAt('/proyectos')
    expect(await screen.findByText('Chilling Time')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.queryByText('Proyecto en borrador')).toBeNull()

    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'ACADEMIC')
    expect(screen.queryByText('Chilling Time')).toBeNull()
    expect(screen.getByText('Country App')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Buscar por título'), 'zzz')
    expect(await screen.findByText('No hay proyectos que coincidan.')).toBeInTheDocument()
  })

  it('las tecnologías del filtro salen de los propios proyectos', async () => {
    renderAt('/proyectos')
    await screen.findByText('Chilling Time')
    const options = screen.getByLabelText('Tecnología').querySelectorAll('option')
    expect(options.length).toBeGreaterThan(1)
  })
})

describe('detalle de proyecto y de artículo', () => {
  it('un proyecto publicado se abre por su slug', async () => {
    renderAt('/proyectos')
    const link = (await screen.findAllByRole('link', { name: 'Ver proyecto →' }))[0]!
    await userEvent.click(link)
    expect(await screen.findByRole('link', { name: '← Todos los proyectos' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('un slug que no existe (o que es un borrador) muestra la 404', async () => {
    renderAt('/proyectos/no-existe')
    expect(await screen.findByRole('heading', { level: 1, name: 'No encontré lo que buscas' })).toBeInTheDocument()
    cleanup()
    renderAt('/blogs/no-existe')
    expect(await screen.findByText(/no existe o todavía no está publicado/)).toBeInTheDocument()
  })

  it('el blog lista y abre un artículo', async () => {
    renderAt('/blogs')
    const entry = (await screen.findAllByRole('link', { name: /min/ }))[0]!
    await userEvent.click(entry)
    expect(await screen.findByRole('link', { name: '← Todos los artículos' })).toBeInTheDocument()
  })

  it('una ruta desconocida muestra la 404 con enlace al inicio', async () => {
    renderAt('/cualquier-cosa')
    expect(await screen.findByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
  })
})

describe('login', () => {
  it('un error de inicio de sesión se muestra en la página, no en un alert', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined)
    vi.spyOn(container.auth, 'login').mockRejectedValueOnce(new Error('Credenciales inválidas'))
    renderAt('/login')
    await userEvent.type(screen.getByLabelText(/Correo/), 'a@b.co')
    await userEvent.type(screen.getByLabelText(/Contraseña/), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciales inválidas')
    expect(alertSpy).not.toHaveBeenCalled()
  })
})
