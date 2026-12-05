-- Textos iniciales del sitio (los del mockup "Del cable al código"). ON CONFLICT DO NOTHING: si ya existe la fila,
-- no se pisa nada de lo que se haya editado desde el panel. Los puntos "●" y el prefijo de sección los pinta la web.
INSERT INTO "site_content" (
    "id", "hero_kicker", "hero_available", "hero_availability_label", "hero_headline", "hero_headline_highlight",
    "hero_intro", "hero_primary_cta_label", "hero_secondary_cta_label", "terminal_command", "stats", "sections",
    "footer_text", "seo_title", "seo_description", "og_image_key", "accent", "updated_at"
) VALUES (
    1,
    '// Ingeniero de software · Full Stack',
    true,
    'Disponible para proyectos',
    'Modernizo sistemas legacy',
    'sin detener la operación.',
    'Empecé en telecomunicaciones y redes; hoy construyo aplicaciones web de punta a punta. Entiendo un sistema desde el cable hasta el código.',
    'Ver proyectos',
    'Descargar CV',
    '$ traceroute alejandro',
    $json$[
      {"value": "6+", "label": "años en tecnología"},
      {"value": "3", "label": "migraciones de sistemas legacy"},
      {"value": "9", "label": "roles, de redes a full stack"},
      {"value": "PHP · Node · React", "label": "stack principal"}
    ]$json$::jsonb,
    $json${
      "experience": {"visible": true, "navLabel": "<Experiencia />", "kicker": "$ traceroute --carrera", "title": "Experiencia", "titleHighlight": "", "subtitle": "Cada salto de mi carrera, como la ruta de un paquete por la red. Toca uno para ver qué hice ahí."},
      "projects": {"visible": true, "navLabel": "<Proyectos />", "kicker": "$ ls ./proyectos", "title": "Proyectos", "titleHighlight": "", "subtitle": ""},
      "skills": {"visible": true, "navLabel": "<Habilidades />", "kicker": "$ cat stack.json", "title": "Habilidades", "titleHighlight": "", "subtitle": ""},
      "blog": {"visible": true, "navLabel": "<Blog />", "kicker": "$ tail -n 2 blog.log", "title": "Blog", "titleHighlight": "", "subtitle": ""},
      "contact": {"visible": true, "navLabel": "Hablemos", "kicker": "Respondo en menos de 24 horas", "title": "¿Tienes un sistema que nadie se atreve a tocar? Hablemos.", "titleHighlight": "Hablemos.", "subtitle": "Migraciones, integraciones, APIs y aplicaciones web a medida. Cuéntame qué necesitas y te propongo un camino."}
    }$json$::jsonb,
    'Hecho en mi propio servidor',
    'Alejandro Toro · Ingeniero de software Full Stack',
    'Modernizo sistemas legacy sin detener la operación. Aplicaciones web de punta a punta, desde el cable hasta el código.',
    NULL,
    '#2DD4F0',
    CURRENT_TIMESTAMP
) ON CONFLICT ("id") DO NOTHING;
