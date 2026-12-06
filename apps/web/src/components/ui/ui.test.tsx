// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import { Button, Chip, Field, Input, SectionHeader, StatusBlock, Toast } from './index'

afterEach(cleanup)

describe('Button', () => {
  it('con href es un enlace; sin href, un botón de tipo button', () => {
    render(<><Button href="/x">Ir</Button><Button>Actuar</Button></>)
    expect(screen.getByRole('link', { name: 'Ir' })).toHaveAttribute('href', '/x')
    expect(screen.getByRole('button', { name: 'Actuar' })).toHaveAttribute('type', 'button')
  })
  it('cargando lo deshabilita y no dispara el clic', async () => {
    const alPulsar = vi.fn()
    render(<Button cargando onClick={alPulsar}>Enviar</Button>)
    const b = screen.getByRole('button', { name: 'Enviar' })
    expect(b).toBeDisabled()
    expect(b).toHaveAttribute('aria-busy', 'true')
    await userEvent.click(b)
    expect(alPulsar).not.toHaveBeenCalled()
  })
})

describe('Chip', () => {
  it('como botón expone aria-pressed y avisa al pulsar', async () => {
    const alPulsar = vi.fn()
    render(<Chip activo alPulsar={alPulsar}>Profesionales</Chip>)
    const b = screen.getByRole('button', { name: 'Profesionales' })
    expect(b).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(b)
    expect(alPulsar).toHaveBeenCalledOnce()
  })
})

describe('Field', () => {
  it('asocia etiqueta, ayuda y error con el control', () => {
    render(<Field etiqueta="Correo" ayuda="Tu correo" error="No válido" requerido><Input /></Field>)
    const campo = screen.getByLabelText(/Correo/)
    expect(campo).toBeRequired()
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(campo).toHaveAccessibleDescription('Tu correo No válido')
    expect(screen.getByRole('alert')).toHaveTextContent('No válido')
  })
})

describe('SectionHeader', () => {
  it('respeta el nivel de título pedido', () => {
    render(<SectionHeader nivel={3} titulo="Proyectos" />)
    expect(screen.getByRole('heading', { level: 3, name: 'Proyectos' })).toBeInTheDocument()
  })
})

describe('StatusBlock', () => {
  it('el error es un alert y ofrece Reintentar', async () => {
    const reintentar = vi.fn()
    render(<StatusBlock estado="error" alReintentar={reintentar} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(reintentar).toHaveBeenCalledOnce()
  })
  it('cargando es un status sin botón', () => {
    render(<StatusBlock estado="cargando" />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('Toast', () => {
  it('la región aria-live existe aunque no haya mensaje', () => {
    render(<Toast mensaje={null} alCerrar={() => {}} />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })
  it('se cierra solo tras la duración', () => {
    vi.useFakeTimers()
    const cerrar = vi.fn()
    render(<Toast mensaje="Hecho" alCerrar={cerrar} duracion={1000} />)
    vi.advanceTimersByTime(1000)
    expect(cerrar).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })
})
