import { NavLink, useNavigate } from 'react-router-dom'
import { container } from '../../../core/infraestructure/container'
import { useAuthSession } from '../../hooks/auth/useAuthSession'
import { Button } from '../../components/ui'
import './AdminSidebar.scss'

const LINKS = [
  { to: '/admin', label: 'Inicio', end: true },
  { to: '/admin/sitio', label: 'Sitio' },
  { to: '/admin/perfil', label: 'Perfil' },
  { to: '/admin/habilidades', label: 'Habilidades' },
  { to: '/admin/experiencia', label: 'Experiencia' },
  { to: '/admin/proyectos', label: 'Proyectos' },
  { to: '/admin/blogs', label: 'Blog' },
]

/** Barra lateral del panel: el acento solo marca la página actual. En pantallas pequeñas pasa a ser una barra superior. */
export function AdminSidebar() {
  const navigate = useNavigate()
  const { user } = useAuthSession()

  const logout = async () => {
    try {
      await container.auth.logout()
    } finally {
      navigate('/login')
    }
  }

  if (!user) return null
  return (
    <aside className="barra-admin">
      <div className="barra-admin__marca">
        <img src="/LOGO.svg" alt="" width={51} height={33} />
        <span>Panel</span>
      </div>
      <nav aria-label="Administración" className="barra-admin__nav">
        {LINKS.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `barra-admin__enlace ${isActive ? 'barra-admin__enlace--activo' : ''}`}>
            {l.label}
          </NavLink>
        ))}
        <a className="barra-admin__enlace" href="/" target="_blank" rel="noopener noreferrer">Ver el sitio ↗</a>
      </nav>
      <div className="barra-admin__sesion">
        <span className="barra-admin__usuario">{user.email}</span>
        <Button variante="secundario" onClick={logout}>Salir</Button>
      </div>
    </aside>
  )
}
