import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/space-grotesk/latin-700.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import App from './App.tsx'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { container } from '../core/infraestructure/container'
import { shouldRetryQuery } from './queryRetry'
import { applyStoredAccent } from './lib/theme'

// El último acento elegido se aplica antes de pintar, para que el color no cambie de golpe al llegar los datos.
applyStoredAccent();

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: shouldRetryQuery } } });

// Lo que se cargó con otros permisos no debe sobrevivir a un cambio de sesión: al cerrar sesión, los borradores
// que vio el administrador no pueden quedar en la caché de la parte pública (ni al revés).
container.auth.subscribe(() => void queryClient.resetQueries());

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <StrictMode>
      <App />
    </StrictMode>
  </QueryClientProvider>
)
