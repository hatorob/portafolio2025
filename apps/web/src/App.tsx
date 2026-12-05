import { RouterProvider } from 'react-router-dom'
import './App.scss'
import { router } from './router'
import { SiteTheme } from './components/SiteTheme'

function App() {

  return (
    <>
      <SiteTheme />
      <RouterProvider router={router} />
    </>
  )
}

export default App