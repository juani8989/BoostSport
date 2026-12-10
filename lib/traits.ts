/** "Cómo soy": traits an athlete picks for their profile. Institutions see them on each athlete's card. */
export type Trait = { id: string; emoji: string; label: string }
export type TraitGroup = { id: string; title: string; hint: string; traits: Trait[] }

export const MAX_TRAITS = 12

export const traitGroups: TraitGroup[] = [
  {
    id: 'soy',
    title: 'Cómo soy',
    hint: 'Tu forma de ser',
    traits: [
      { id: 'onda', emoji: '😄', label: 'Buena onda' },
      { id: 'reservado', emoji: '🤫', label: 'Reservado/a' },
      { id: 'divertido', emoji: '😂', label: 'Divertido/a' },
      { id: 'sociable', emoji: '🗣️', label: 'Sociable' },
      { id: 'tranqui', emoji: '🧘', label: 'Tranqui' },
      { id: 'intenso', emoji: '⚡', label: 'Intenso/a' },
      { id: 'optimista', emoji: '🌞', label: 'Optimista' },
      { id: 'humilde', emoji: '🙏', label: 'Humilde' },
      { id: 'serio', emoji: '🧐', label: 'Serio/a' },
      { id: 'curioso', emoji: '🔍', label: 'Curioso/a' },
      { id: 'creativo', emoji: '🎨', label: 'Creativo/a' },
      { id: 'autentico', emoji: '💯', label: 'Auténtico/a' },
      { id: 'empatico', emoji: '💛', label: 'Empático/a' },
      { id: 'responsable', emoji: '✅', label: 'Responsable' },
      { id: 'puntual', emoji: '⏰', label: 'Puntual' },
      { id: 'agradecido', emoji: '🤲', label: 'Agradecido/a' },
    ],
  },
  {
    id: 'compito',
    title: 'Cómo compito',
    hint: 'Lo que mostrás cuando entrenás y competís',
    traits: [
      { id: 'enfocado', emoji: '🎯', label: 'Enfocado/a' },
      { id: 'competidor', emoji: '🔥', label: 'Muy competitivo/a' },
      { id: 'disciplinado', emoji: '📏', label: 'Disciplinado/a' },
      { id: 'resiliente', emoji: '💪', label: 'Resiliente' },
      { id: 'constante', emoji: '🔁', label: 'Constante' },
      { id: 'ambicioso', emoji: '🚀', label: 'Ambicioso/a' },
      { id: 'presion', emoji: '🧊', label: 'Frío/a bajo presión' },
      { id: 'estratega', emoji: '♟️', label: 'Estratega' },
      { id: 'explosivo', emoji: '💥', label: 'Explosivo/a' },
      { id: 'sacrificado', emoji: '🏋️', label: 'Sacrificado/a' },
      { id: 'finales', emoji: '🏆', label: 'Se agranda en las finales' },
      { id: 'perfeccionista', emoji: '🔬', label: 'Perfeccionista' },
      { id: 'juegolimpio', emoji: '🤜', label: 'Juego limpio' },
    ],
  },
  {
    id: 'equipo',
    title: 'Con los demás',
    hint: 'Cómo sos en un equipo o un evento',
    traits: [
      { id: 'lider', emoji: '📣', label: 'Líder' },
      { id: 'equipo', emoji: '🤝', label: 'Suma al equipo' },
      { id: 'ensena', emoji: '🧑‍🏫', label: 'Le gusta enseñar' },
      { id: 'motivador', emoji: '🙌', label: 'Motivador/a' },
      { id: 'companero', emoji: '🫶', label: 'Buen compañero/a' },
      { id: 'comunicativo', emoji: '💬', label: 'Comunicativo/a' },
      { id: 'solidario', emoji: '❤️', label: 'Solidario/a' },
      { id: 'chicos', emoji: '🧒', label: 'Le gusta estar con chicos' },
      { id: 'mentor', emoji: '🧭', label: 'Mentor/a' },
      { id: 'organizado', emoji: '🗂️', label: 'Organizado/a' },
    ],
  },
  {
    id: 'publico',
    title: 'Frente al público',
    hint: 'Cámaras, redes y escenario',
    traits: [
      { id: 'camara', emoji: '🎥', label: 'Le gustan las cámaras' },
      { id: 'carisma', emoji: '✨', label: 'Carismático/a' },
      { id: 'orador', emoji: '🎤', label: 'Habla bien en público' },
      { id: 'entrevistas', emoji: '🎙️', label: 'Da entrevistas' },
      { id: 'redes', emoji: '📱', label: 'Activo/a en redes' },
      { id: 'contenido', emoji: '🎬', label: 'Crea contenido' },
      { id: 'fotogenico', emoji: '📸', label: 'Fotogénico/a' },
      { id: 'fans', emoji: '✍️', label: 'Cercano/a con los fans' },
      { id: 'idiomas', emoji: '🌐', label: 'Habla otros idiomas' },
    ],
  },
  {
    id: 'gusta',
    title: 'Lo que me gusta',
    hint: 'Fuera de la competencia',
    traits: [
      { id: 'viajar', emoji: '✈️', label: 'Viajar' },
      { id: 'musica', emoji: '🎧', label: 'Música' },
      { id: 'leer', emoji: '📚', label: 'Leer' },
      { id: 'naturaleza', emoji: '🌲', label: 'Naturaleza' },
      { id: 'cocina', emoji: '🥗', label: 'Cocina saludable' },
      { id: 'gaming', emoji: '🎮', label: 'Videojuegos' },
      { id: 'estudiar', emoji: '🎓', label: 'Estudiar' },
      { id: 'voluntariado', emoji: '🤲', label: 'Voluntariado' },
      { id: 'moda', emoji: '👟', label: 'Moda' },
      { id: 'mascotas', emoji: '🐶', label: 'Mascotas' },
      { id: 'arte', emoji: '🖌️', label: 'Arte' },
      { id: 'tecnologia', emoji: '💻', label: 'Tecnología' },
      { id: 'planeta', emoji: '🌎', label: 'Cuidar el planeta' },
      { id: 'familia', emoji: '👨‍👩‍👧', label: 'Familia' },
      { id: 'otrosdeportes', emoji: '⚽', label: 'Probar otros deportes' },
    ],
  },
]

export const traitById = new Map(traitGroups.flatMap((g) => g.traits).map((t) => [t.id, t]))

/** Keeps known ids only, without repeats, up to the limit. */
export const cleanTraits = (ids: unknown): string[] =>
  Array.isArray(ids) ? [...new Set(ids.filter((i): i is string => typeof i === 'string' && traitById.has(i)))].slice(0, MAX_TRAITS) : []
