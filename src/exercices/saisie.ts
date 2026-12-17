/**
 * Saisie libre FR → ES : on voit la traduction, on tape le mot espagnol.
 * Accents et ñ manquants : réponse acceptée, mais on montre la bonne orthographe (note proposée : difficile).
 */
import { h } from '../dom.ts'
import { genreLisible, termeComplet } from '../presentation.ts'
import { comparer } from '../revision/normaliser.ts'
import { corrige } from './flashcard.ts'
import { champReponse, orthographeSurlignee } from './champ.ts'
import { traductionsCommunes, type Exercice } from './commun.ts'

export const saisie: Exercice = {
  mode: 'saisie',
  libelle: 'Saisie libre',
  possible: () => true,
  afficher(m, tous, fini) {
    const suite = h('div', {})
    const valider = (texte: string) => {
      const r = comparer(texte, [m.terme, termeComplet(m)])
      let verdict: HTMLElement
      let note: 1 | 2 | 3 = 1
      if (r.verdict === 'exact') {
        verdict = h('p', { class: 'verdict juste' }, '✓ Exact')
        note = 3
      } else if (r.verdict === 'accents') {
        verdict = h('p', { class: 'verdict presque' }, '≈ Accepté, attention à l’orthographe : ', orthographeSurlignee(m.terme, texte))
        note = 2
      } else {
        // Un autre mot de même sens (« premio mayor » pour « gros lot ») est accepté.
        const synonyme = tous.find((x) => x.id !== m.id && traductionsCommunes(x, m) && comparer(texte, [x.terme]).verdict !== 'faux')
        if (synonyme) {
          verdict = h('p', { class: 'verdict juste' }, `✓ « ${termeComplet(synonyme)} » convient aussi. Mot attendu ici : `, h('strong', { lang: 'es' }, termeComplet(m)))
          note = 3
        } else {
          verdict = h('p', { class: 'verdict faux' }, texte ? `✗ Tu as écrit « ${texte} ».` : '✗ Réponse :')
        }
      }
      suite.replaceChildren(verdict, corrige(m, 'fr-es'))
      fini({ notePropose: note, saisie: texte })
    }
    return h(
      'div',
      {},
      h(
        'article',
        { class: 'carte' },
        h('p', { class: 'consigne' }, 'Écris en espagnol'),
        h('p', { class: 'recto' }, m.traductions.join(' ; ')),
        h('p', { class: 'nature' }, `${genreLisible(m)} · ${m.variantes.join(', ')}`),
      ),
      champReponse('mot espagnol (article facultatif)', valider),
      suite,
    )
  },
}
