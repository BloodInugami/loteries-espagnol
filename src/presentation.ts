/** Éléments d'affichage partagés entre les écrans (terme avec article, badges, bouton audio). */
import { audioDisponible, prononcer } from './audio.ts'
import { h } from './dom.ts'
import { VARIANTES_CONNUES, type Entree } from './donnees/types.ts'

/** « el décimo », « la quiniela », « tocar »… */
export function termeComplet(e: Pick<Entree, 'article' | 'terme'>): string {
  return e.article ? `${e.article} ${e.terme}` : e.terme
}

const GENRES: Record<string, string> = { m: 'masc.', f: 'fém.', 'm/f': 'masc. et fém.' }

export function genreLisible(e: Entree): string {
  return e.genre ? GENRES[e.genre] : e.categorie
}

export function boutonAudio(texte: string, etiquette = 'Écouter'): HTMLElement | null {
  if (!audioDisponible) return null
  return h(
    'button',
    {
      class: 'audio',
      type: 'button',
      'aria-label': `${etiquette} : ${texte}`,
      title: etiquette,
      onclick: (ev: Event) => {
        ev.stopPropagation()
        prononcer(texte)
      },
    },
    '🔊',
  )
}

export function badges(e: Entree): HTMLElement {
  return h(
    'div',
    { class: 'badges' },
    e.variantes.map((v) => h('span', { class: 'badge variante', title: VARIANTES_CONNUES[v] ?? v }, v)),
    h('span', { class: 'badge registre' }, e.registre),
    e.attention && h('span', { class: 'badge piege' }, '⚠ piège'),
    e.confiance === 'a_verifier' && h('span', { class: 'badge verifier', title: 'Usage ou sens à confirmer' }, 'à vérifier'),
  )
}
