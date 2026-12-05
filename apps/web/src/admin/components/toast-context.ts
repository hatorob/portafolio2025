import { createContext, useContext } from 'react'

export const ToastContext = createContext<(message: string) => void>(() => undefined)

/** Avisa al administrador de algo que salió bien («Proyecto guardado»). Los errores se muestran en el propio formulario. */
export const useToast = () => useContext(ToastContext)
