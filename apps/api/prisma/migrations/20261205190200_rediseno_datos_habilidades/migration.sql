-- Grupos de habilidades iniciales (los del mockup) y un grupo "Otras" con las habilidades actuales del perfil que no
-- coincidan con ninguna, para no perder ninguna. Solo se ejecuta si todavía no hay grupos (no pisa lo editado).
-- La comparación ignora mayúsculas y signos: "nodejs" (clave de icono) equivale a "Node.js".
-- Profile.skills no se toca: se elimina en una migración posterior.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "skill_group") THEN
        RETURN;
    END IF;

    INSERT INTO "skill_group" ("id", "name", "order", "items", "updated_at")
    SELECT gen_random_uuid(), v.name, v.ord, v.items, CURRENT_TIMESTAMP
    FROM (VALUES
        ('Backend', 0, ARRAY['PHP', 'Laravel', 'CodeIgniter', 'Node.js', 'Python', 'GraphQL', 'API REST']),
        ('Frontend', 1, ARRAY['React', 'Next.js', 'Vue.js', 'TypeScript', 'Zustand', 'Tailwind CSS']),
        ('Cloud e infraestructura', 2, ARRAY['AWS Lambda', 'AWS Amplify', 'Docker', 'Linux', 'Redes']),
        ('Datos y flujo de trabajo', 3, ARRAY['SQL', 'NoSQL', 'Prisma', 'Git', 'Scrum'])
    ) AS v(name, ord, items);

    INSERT INTO "skill_group" ("id", "name", "order", "items", "updated_at")
    SELECT gen_random_uuid(), 'Otras', 4, array_agg(x.skill ORDER BY lower(x.skill)), CURRENT_TIMESTAMP
    FROM (
        SELECT DISTINCT ON (lower(regexp_replace(s, '[^[:alnum:]]', '', 'g'))) s AS skill
        FROM "profile" p, unnest(p."skills") AS s
        WHERE btrim(s) <> ''
          AND NOT EXISTS (
              SELECT 1 FROM "skill_group" g, unnest(g."items") AS i
              WHERE lower(regexp_replace(i, '[^[:alnum:]]', '', 'g')) = lower(regexp_replace(s, '[^[:alnum:]]', '', 'g'))
          )
        ORDER BY lower(regexp_replace(s, '[^[:alnum:]]', '', 'g')), s
    ) x
    HAVING count(*) > 0;
END $$;
