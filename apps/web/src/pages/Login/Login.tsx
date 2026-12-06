import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { container } from '../../../core/infraestructure/container'
import { Button, Field, Input } from '../../components/ui'
import './Login.scss'

export const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const checkUser = async () => {
      try {
        if (await container.auth.getCurrentUser()) navigate('/admin')
      } catch {
        // no hay sesión, todo normal
      }
    }
    checkUser()
  }, [navigate])

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await container.auth.login(email, password)
      navigate('/admin')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="acceso">
      <form className="acceso__formulario" onSubmit={handleLogin}>
        <h1 className="acceso__titulo">Iniciar sesión</h1>
        <Field etiqueta="Correo" requerido>
          <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field etiqueta="Contraseña" requerido error={error}>
          <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Button type="submit" cargando={loading}>{loading ? 'Entrando…' : 'Ingresar'}</Button>
      </form>
    </main>
  )
}
