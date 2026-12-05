import { useState } from 'react'
import './Sistema.scss'
import { Button, Card, Chip, Field, Input, Modal, Pill, Section, SectionHeader, Select, StatusBlock, Textarea, Toast } from '../../components/ui'

/** Galería de los componentes base. Solo existe en desarrollo (la ruta no se registra en producción). */
export function Sistema() {
  const [modal, setModal] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [activo, setActivo] = useState('Profesionales')

  return (
    <main className="sistema">
      <Section etiqueta="sis-botones">
        <SectionHeader id="sis-botones" nivel={1} kicker="// sistema" titulo="Componentes base" subtitulo="Galería de desarrollo del rediseño." />
        <div className="sistema__fila sistema__fila--grande">
          <Button>Ver proyectos</Button>
          <Button variante="secundario">Descargar CV</Button>
          <Button variante="fantasma">Ver todos</Button>
          <Button href="#sis-botones">Como enlace</Button>
          <Button cargando>Enviando</Button>
          <Button onClick={() => setModal(true)}>Abrir modal</Button>
          <Button variante="secundario" onClick={() => setAviso('Correo copiado')}>Copiar correo</Button>
        </div>
      </Section>
      <Section etiqueta="sis-etiquetas">
        <SectionHeader id="sis-etiquetas" titulo="Etiquetas y estados" />
        <div className="sistema__fila">
          <Pill tono="senal">Disponible</Pill>
          <Pill tono="aviso">En pausa</Pill>
          <Pill>Neutro</Pill>
          <Chip>React</Chip>
          {['Profesionales', 'Académicos'].map((t) => (
            <Chip key={t} activo={activo === t} alPulsar={() => setActivo(t)}>{t}</Chip>
          ))}
        </div>
        <div className="sistema__aparte">
          <Card as="article"><p>Tarjeta sobre superficie.</p></Card>
        </div>
      </Section>
      <Section etiqueta="sis-formulario">
        <SectionHeader id="sis-formulario" titulo="Formularios" />
        <div className="sistema__formulario">
          <Field etiqueta="Nombre" ayuda="Como aparece en la portada." requerido><Input /></Field>
          <Field etiqueta="Correo" error="Escribe un correo válido."><Input type="email" /></Field>
          <Field etiqueta="Tipo"><Select><option>Profesional</option><option>Académico</option></Select></Field>
          <Field etiqueta="Descripción"><Textarea /></Field>
        </div>
      </Section>
      <Section etiqueta="sis-estados">
        <SectionHeader id="sis-estados" titulo="Estados de carga" />
        <div className="sistema__columna">
          <StatusBlock estado="cargando" />
          <StatusBlock estado="vacio" />
          <StatusBlock estado="error" alReintentar={() => setAviso('Reintentando…')} />
        </div>
      </Section>
      <Modal abierto={modal} alCerrar={() => setModal(false)} titulo="Un modal nativo">
        <p>Escape, clic fuera o el botón lo cierran.</p>
        <Button variante="secundario" onClick={() => setModal(false)}>Cerrar</Button>
      </Modal>
      <Toast mensaje={aviso} alCerrar={() => setAviso(null)} />
    </main>
  )
}
