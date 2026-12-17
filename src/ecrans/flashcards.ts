/**
 * Flashcards dans les deux sens, ES → FR et FR → ES (version sans révision espacée).
 * Les mots filtrés sont mélangés ; on retourne la carte, puis on passe à la suivante.
 * À l'étape 4, les quatre boutons de notation FSRS remplaceront « Suivante ».
 */
import { h } from '../dom.ts'
import { filtrer, lireFiltres } from '../filtres.ts'
import { tousLesMots } from '../mots.ts'
import { badges, boutonAudio, genreLisible, termeComplet } from '../presentation.ts'
import type { Mot } from '../donnees/types.ts'
import { panneauFiltres } from './panneau-filtres.ts'

export type Sens = 'es-fr' | 'fr-es'
const CLE_SENS = 'sens-flashcards'

function melanger<T>(liste: T[]): T[] {
  const copie = [...liste]
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copie[i], copie[j]] = [copie[j], copie[i]]
  }
  return copie
}

/** Face visible avant de retourner la carte. */
function recto(m: Mot, sens: Sens): HTMLElement {
  if (sens === 'es-fr') {
    return h(
      'div',
      {},
      h('p', { class: 'recto', lang: 'es' }, termeComplet(m), ' ', boutonAudio(termeComplet(m))),
      badges(m),
    )
  }
  // FR → ES : la traduction, plus la nature du mot (genre, catégorie) comme indice.
  return h(
    'div',
    {},
    h('p', { class: 'recto' }, m.traductions.join(' ; ')),
    h('p', { class: 'nature' }, `${genreLisible(m)} · ${m.variantes.join(', ')}`),
  )
}

/** Face cachée, révélée par « Voir la réponse ». */
function verso(m: Mot, sens: Sens): HTMLElement {
  const exemple = m.exemples[0]
  return h(
    'div',
    { class: 'verso', hidden: true },
    sens === 'es-fr'
      ? h('p', { class: 'traduction' }, m.traductions.join(' ; '))
      : h('p', { class: 'traduction', lang: 'es' }, termeComplet(m), ' ', boutonAudio(termeComplet(m))),
    sens === 'es-fr' ? h('p', { class: 'nature' }, genreLisible(m)) : badges(m),
    m.attention && h('div', { class: 'attention' }, '⚠ ', m.attention),
    h('p', { lang: 'es', class: 'exemple-court' }, exemple.es, ' ', boutonAudio(exemple.es)),
    h('p', { class: 'fr exemple-court' }, exemple.fr),
    h('a', { href: `#/mot/${encodeURIComponent(m.id)}` }, 'Fiche complète'),
  )
}

export function flashcards(): HTMLElement {
  const filtres = lireFiltres()
  let sens: Sens = localStorage.getItem(CLE_SENS) === 'fr-es' ? 'fr-es' : 'es-fr'
  const zone = h('div', { class: 'zone-carte' })
  let paquet: Mot[] = []
  let position = 0

  const demarrer = () => {
    paquet = melanger(filtrer(tousLesMots(), filtres))
    position = 0
    montrer()
  }

  const montrer = () => {
    if (paquet.length === 0) {
      zone.replaceChildren(h('p', {}, 'Aucun mot ne correspond aux filtres.'))
      return
    }
    if (position >= paquet.length) {
      zone.replaceChildren(
        h('p', { class: 'fin' }, `Paquet terminé : ${paquet.length} mots.`),
        h('button', { class: 'bouton principal', onclick: demarrer }, 'Recommencer'),
      )
      return
    }
    const m = paquet[position]
    const dos = verso(m, sens)
    const suivante = h(
      'button',
      { class: 'bouton principal', hidden: true, onclick: () => { position++; montrer() } },
      'Suivante',
    )
    const retourner = h(
      'button',
      {
        class: 'bouton principal',
        onclick: () => {
          dos.hidden = false
          retourner.hidden = true
          suivante.hidden = false
          suivante.focus()
        },
      },
      'Voir la réponse',
    )
    zone.replaceChildren(
      h('p', { class: 'progression' }, `${position + 1} / ${paquet.length}`),
      h('article', { class: 'carte' }, recto(m, sens), dos),
      retourner,
      suivante,
    )
  }

  // Sélecteur de sens : deux boutons, celui actif est mis en avant. Le choix est mémorisé.
  const choixSens = h('div', { class: 'choix-sens', role: 'group', 'aria-label': 'Sens des flashcards' })
  const dessinerChoix = () =>
    choixSens.replaceChildren(
      ...(
        [
          ['es-fr', 'ES → FR'],
          ['fr-es', 'FR → ES'],
        ] as [Sens, string][]
      ).map(([valeur, texte]) =>
        h(
          'button',
          {
            type: 'button',
            class: valeur === sens ? 'actif' : '',
            'aria-pressed': String(valeur === sens),
            onclick: () => {
              sens = valeur
              localStorage.setItem(CLE_SENS, sens)
              dessinerChoix()
              demarrer()
            },
          },
          texte,
        ),
      ),
    )
  dessinerChoix()

  demarrer()
  return h('main', {}, h('h1', {}, 'Flashcards'), choixSens, panneauFiltres(filtres, demarrer), zone)
}
