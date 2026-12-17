/** Écran d'accueil : thèmes disponibles et accès aux exercices. */
import { themes } from '../donnees/charger.ts'
import { h } from '../dom.ts'
import { tousLesMots } from '../mots.ts'
import { aRevoirAujourdhui } from '../revision/file.ts'
import { lireCartes } from '../stockage/db.ts'

export async function accueil(): Promise<HTMLElement> {
  const mots = tousLesMots()
  const cartes = await lireCartes()
  const dus = aRevoirAujourdhui(cartes.values(), new Date())
  const vus = cartes.size
  return h(
    'main',
    {},
    h('h1', {}, 'Vocabulaire du jeu'),
    h('p', { class: 'intro' }, 'Loteries, paris, casino, prediction markets et régulation, en espagnol.'),
    h(
      'nav',
      { class: 'actions' },
      h('a', { class: 'bouton principal', href: '#/reviser' }, dus > 0 ? `Réviser · ${dus} à revoir aujourd’hui` : 'Réviser'),
      h('a', { class: 'bouton', href: '#/liste' }, 'Tous les mots'),
      h('div', { class: 'deux-boutons egaux' },
        h('a', { class: 'bouton', href: '#/stats' }, 'Statistiques'),
        h('a', { class: 'bouton', href: '#/sauvegarde' }, 'Sauvegarde'),
      ),
    ),
    h('p', { class: 'discret' }, `${vus} mot${vus > 1 ? 's' : ''} déjà vu${vus > 1 ? 's' : ''} sur ${mots.length}.`),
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
