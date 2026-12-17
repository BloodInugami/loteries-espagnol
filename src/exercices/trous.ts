/**
 * Phrase à trous : une phrase d'exemple dont le terme est masqué ; on tape la forme manquante.
 * La traduction française de la phrase sert d'indice.
 */
import { h } from '../dom.ts'
import { comparer } from '../revision/normaliser.ts'
import { trouverTrou, type Trou } from '../revision/trous.ts'
import type { Exemple, Mot } from '../donnees/types.ts'
import { corrige } from './flashcard.ts'
import { champReponse, orthographeSurlignee } from './champ.ts'
import type { Exercice } from './commun.ts'

function exemplesATrous(m: Mot): { exemple: Exemple; trou: Trou }[] {
  return m.exemples.flatMap((exemple) => {
    const trou = trouverTrou(exemple.es, m.terme)
    return trou ? [{ exemple, trou }] : []
  })
}

export const trous: Exercice = {
  mode: 'trous',
  libelle: 'Phrase à trous',
  possible: (m) => exemplesATrous(m).length > 0,
  afficher(m, _tous, fini) {
    const choix = exemplesATrous(m)
    const { exemple, trou } = choix[Math.floor(Math.random() * choix.length)]
    const suite = h('div', {})
    const blanc = h('span', { class: 'blanc' }, '…')

    const valider = (texte: string) => {
      const r = comparer(texte, [trou.forme])
      let verdict: HTMLElement
      let note: 1 | 2 | 3 = 1
      if (r.verdict === 'exact') {
        verdict = h('p', { class: 'verdict juste' }, '✓ Exact')
        note = 3
      } else if (r.verdict === 'accents') {
        verdict = h('p', { class: 'verdict presque' }, '≈ Accepté, attention à l’orthographe : ', orthographeSurlignee(trou.forme, texte))
        note = 2
      } else if (texte && comparer(texte, [m.terme]).verdict !== 'faux') {
        // Bon mot, mais pas accordé ou conjugué comme dans la phrase.
        verdict = h('p', { class: 'verdict presque' }, '≈ Bon mot, mais la phrase demande la forme ', h('strong', { lang: 'es' }, trou.forme))
        note = 2
      } else {
        verdict = h('p', { class: 'verdict faux' }, '✗ Il fallait : ', h('strong', { lang: 'es' }, trou.forme))
      }
      blanc.textContent = trou.forme
      blanc.classList.add('rempli')
      suite.replaceChildren(verdict, corrige(m, 'fr-es'))
      fini({ notePropose: note, saisie: texte })
    }

    return h(
      'div',
      {},
      h(
        'article',
        { class: 'carte' },
        h('p', { class: 'consigne' }, 'Complète la phrase'),
        h('p', { class: 'phrase-trou', lang: 'es' }, trou.avant, blanc, trou.apres),
        h('p', { class: 'fr' }, exemple.fr),
      ),
      champReponse('mot manquant', valider),
      suite,
    )
  },
}
