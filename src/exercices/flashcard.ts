/** Flashcards : on se teste de tête, on retourne la carte, puis on se note soi-même. */
import { h } from '../dom.ts'
import type { Mot } from '../donnees/types.ts'
import { badges, boutonAudio, genreLisible, termeComplet } from '../presentation.ts'
import type { Exercice } from './commun.ts'

type Sens = 'es-fr' | 'fr-es'

function recto(m: Mot, sens: Sens): HTMLElement {
  if (sens === 'es-fr') {
    return h('div', {}, h('p', { class: 'recto', lang: 'es' }, termeComplet(m), ' ', boutonAudio(termeComplet(m))), badges(m))
  }
  // FR → ES : la traduction, avec la nature du mot (genre, catégorie) et la variante comme indices.
  return h(
    'div',
    {},
    h('p', { class: 'recto' }, m.traductions.join(' ; ')),
    h('p', { class: 'nature' }, `${genreLisible(m)} · ${m.variantes.join(', ')}`),
  )
}

/** Le dos de la carte, aussi utilisé comme corrigé par les autres exercices. */
export function corrige(m: Mot, sens: Sens): HTMLElement {
  const exemple = m.exemples[0]
  return h(
    'div',
    { class: 'verso' },
    sens === 'es-fr'
      ? h('p', { class: 'traduction' }, m.traductions.join(' ; '))
      : h('p', { class: 'traduction', lang: 'es' }, termeComplet(m), ' ', boutonAudio(termeComplet(m))),
    sens === 'es-fr' ? h('p', { class: 'nature' }, genreLisible(m)) : badges(m),
    m.attention && h('div', { class: 'attention' }, '⚠ ', m.attention),
    h('p', { lang: 'es', class: 'exemple-court' }, exemple.es, ' ', boutonAudio(exemple.es)),
    h('p', { class: 'fr exemple-court' }, exemple.fr),
    h('a', { href: `#/mot/${encodeURIComponent(m.id)}`, target: '_blank' }, 'Fiche complète ↗'),
  )
}

function flashcard(sens: Sens): Exercice['afficher'] {
  return (m, _tous, fini) => {
    const dos = corrige(m, sens)
    dos.hidden = true
    const bouton = h(
      'button',
      {
        class: 'bouton principal',
        onclick: () => {
          dos.hidden = false
          bouton.remove()
          fini({ notePropose: null })
        },
      },
      'Voir la réponse',
    )
    return h('div', {}, h('article', { class: 'carte' }, recto(m, sens), dos), bouton)
  }
}

export const flashEsFr: Exercice = {
  mode: 'flash-es-fr',
  libelle: 'Flashcards ES → FR',
  possible: () => true,
  afficher: flashcard('es-fr'),
}

export const flashFrEs: Exercice = {
  mode: 'flash-fr-es',
  libelle: 'Flashcards FR → ES',
  possible: () => true,
  afficher: flashcard('fr-es'),
}
