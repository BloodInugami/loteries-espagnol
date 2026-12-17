/**
 * QCM : quatre propositions, dont trois distracteurs pris dans le même thème.
 * Le sens (ES → FR ou FR → ES) est tiré au hasard à chaque question.
 */
import { h } from '../dom.ts'
import { boutonAudio, termeComplet } from '../presentation.ts'
import type { Mot } from '../donnees/types.ts'
import { corrige } from './flashcard.ts'
import { distracteurs, melanger, type Exercice } from './commun.ts'

export const qcm: Exercice = {
  mode: 'qcm',
  libelle: 'QCM',
  possible: (m, tous) => distracteurs(m, tous).length === 3,
  afficher(m, tous, fini) {
    const sens = Math.random() < 0.5 ? 'es-fr' : 'fr-es'
    const texte = (x: Mot) => (sens === 'es-fr' ? x.traductions[0] : termeComplet(x))
    const options = melanger([m, ...distracteurs(m, tous)])
    const suite = h('div', {})

    const boutons = options.map((x) =>
      h(
        'button',
        {
          class: 'option',
          type: 'button',
          lang: sens === 'es-fr' ? 'fr' : 'es',
          onclick: () => {
            const juste = x.id === m.id
            boutons.forEach((b, i) => {
              b.disabled = true
              if (options[i].id === m.id) b.classList.add('juste')
            })
            if (!juste) boutons[options.indexOf(x)].classList.add('faux')
            suite.replaceChildren(
              h('p', { class: juste ? 'verdict juste' : 'verdict faux' }, juste ? '✓ Bonne réponse' : '✗ Ce n’est pas ça'),
              corrige(m, sens),
            )
            fini({ notePropose: juste ? 3 : 1, saisie: texte(x) })
          },
        },
        texte(x),
      ),
    )

    const question =
      sens === 'es-fr'
        ? h('p', { class: 'recto', lang: 'es' }, termeComplet(m), ' ', boutonAudio(termeComplet(m)))
        : h('p', { class: 'recto' }, m.traductions.join(' ; '))

    return h(
      'div',
      {},
      h('article', { class: 'carte' }, h('p', { class: 'consigne' }, sens === 'es-fr' ? 'Que veut dire…' : 'Comment dit-on en espagnol…'), question),
      h('div', { class: 'options' }, boutons),
      suite,
    )
  },
}
