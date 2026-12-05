import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { Toast } from '../../components/ui'
import { ToastContext } from './toast-context'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null)
  const close = useCallback(() => setMessage(null), [])
  return (
    <ToastContext.Provider value={setMessage}>
      {children}
      <Toast mensaje={message} alCerrar={close} />
    </ToastContext.Provider>
  )
}
