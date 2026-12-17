/** Liste des mots, avec recherche et filtres. */
import { h } from '../dom.ts'
import { filtrer, lireFiltres } from '../filtres.ts'
import { tousLesMots } from '../mots.ts'
import { normaliser } from '../revision/normaliser.ts'
import { badges, termeComplet } from '../presentation.ts'
import { panneauFiltres } from './panneau-filtres.ts'

export function liste([themeParam]: string[]): HTMLElement {
  const filtres = lireFiltres()
  // Un lien « #/liste/loterias » impose le thème.
  if (themeParam) filtres.theme = themeParam
  let recherche = ''

  const resultats = h('ul', { class: 'mots' })
  const compteur = h('p', { class: 'compteur' })

  const rafraichir = () => {
    const q = normaliser(recherche)
    const mots = filtrer(tousLesMots(), filtres).filter(
      (m) => !q || normaliser([m.terme, ...m.traductions, ...m.tags].join(' ')).includes(q),
    )
    compteur.textContent = `${mots.length} mot${mots.length > 1 ? 's' : ''}`
    resultats.replaceChildren(
      ...mots.map((m) =>
        h(
          'li',
          {},
          h(
            'a',
            { href: `#/mot/${encodeURIComponent(m.id)}` },
            h('span', { class: 'terme' }, termeComplet(m)),
            h('span', { class: 'traduction' }, m.traductions.join(', ')),
            badges(m),
          ),
        ),
      ),
    )
  }
  rafraichir()

  return h(
    'main',
    {},
    h('div', { class: 'barre-fiche' }, h('h1', {}, 'Mots'), h('a', { class: 'bouton-petit', href: '#/ajouter' }, '+ Ajouter')),
    h('input', {
      type: 'search',
      class: 'recherche',
      placeholder: 'Chercher (espagnol ou français)',
      'aria-label': 'Chercher un mot',
      oninput: (e: Event) => {
        recherche = (e.target as HTMLInputElement).value
        rafraichir()
      },
    }),
    panneauFiltres(filtres, rafraichir),
    compteur,
    resultats,
  )
}
