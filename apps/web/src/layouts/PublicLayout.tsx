import { Outlet } from 'react-router-dom'
import { Footer } from '../components/home/Footer'
import { Header } from '../components/home/Header'
import './PublicLayout.scss'

export const PublicLayout = () => {
  return (
    <div className="sitio">
      <a className="sitio__saltar" href="#contenido">Saltar al contenido</a>
      <Header />
      <main id="contenido" className="sitio__principal">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
