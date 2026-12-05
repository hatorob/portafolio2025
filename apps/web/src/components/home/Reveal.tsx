import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import './Reveal.scss'

/** Aparición suave al entrar en pantalla. Sin IntersectionObserver el contenido se ve de inmediato; con movimiento reducido no se anima (ver SCSS). */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const node = ref.current
    if (visible || !node) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setVisible(true); observer.disconnect() }
    }, { rootMargin: '0px 0px -10% 0px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [visible])

  return <div ref={ref} className={`reveal ${visible ? 'reveal--visible' : ''} ${className ?? ''}`.trim()}>{children}</div>
}
