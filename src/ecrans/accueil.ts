/** Écran d'accueil : thèmes disponibles et accès aux exercices. */
import { themes } from '../donnees/charger.ts'
import { h } from '../dom.ts'
import { tousLesMots } from '../mots.ts'

export function accueil(): HTMLElement {
  const mots = tousLesMots()
  return h(
    'main',
    {},
    h('h1', {}, 'Vocabulaire du jeu'),
    h('p', { class: 'intro' }, 'Loteries, paris, casino, prediction markets et régulation, en espagnol.'),
    h(
      'nav',
      { class: 'actions' },
      h('a', { class: 'bouton principal', href: '#/flashcards' }, 'Flashcards'),
      h('a', { class: 'bouton', href: '#/liste' }, 'Tous les mots'),
    ),
    h('h2', {}, 'Thèmes'),
    h(
      'ul',
      { class: 'themes' },
      themes.map((t) => {
        const nb = mots.filter((m) => m.themeId === t.id).length
        return h(
          'li',
          {},
          h('a', { href: `#/liste/${t.id}` }, h('strong', {}, t.titre_es), h('span', {}, `${t.titre_fr} · ${nb} mots`)),
        )
      }),
    ),
  )
}
