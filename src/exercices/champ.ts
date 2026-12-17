/** Champ de réponse tapée, partagé par la saisie libre et la phrase à trous. */
import { h } from '../dom.ts'

/**
 * Un champ + « Vérifier » + « Je ne sais pas ».
 * Le clavier du téléphone ne corrige pas automatiquement (autocorrect off) : on veut voir ses propres fautes.
 */
export function champReponse(placeholder: string, valider: (texte: string) => void): HTMLElement {
  const champ = h('input', {
    type: 'text',
    class: 'champ',
    lang: 'es',
    placeholder,
    autocomplete: 'off',
    autocapitalize: 'off',
    autocorrect: 'off',
    spellcheck: 'false',
    enterkeyhint: 'done',
    'aria-label': 'Ta réponse en espagnol',
  })
  const terminer = (texte: string) => {
    champ.disabled = true
    zone.querySelectorAll('button').forEach((b) => (b.disabled = true))
    valider(texte)
  }
  const zone = h(
    'form',
    {
      class: 'formulaire-reponse',
      onsubmit: (e: Event) => {
        e.preventDefault()
        if (champ.value.trim()) terminer(champ.value)
      },
    },
    champ,
    h('div', { class: 'deux-boutons' },
      h('button', { class: 'bouton principal', type: 'submit' }, 'Vérifier'),
      h('button', { class: 'bouton', type: 'button', onclick: () => terminer('') }, 'Je ne sais pas'),
    ),
  )
  // Le focus est donné après l'insertion dans la page.
  requestAnimationFrame(() => champ.focus())
  return zone
}

/**
 * Montre la bonne orthographe en surlignant les lettres qui diffèrent de ce qui a été tapé
 * (comparaison lettre à lettre quand les longueurs sont égales, ce qui est le cas d'un accent oublié).
 */
export function orthographeSurlignee(attendue: string, tapee: string): HTMLElement {
  const a = [...attendue]
  const t = [...tapee.trim()]
  // On aligne par la fin : l'article éventuellement omis est au début.
  const decalage = a.length - t.length
  return h(
    'span',
    { class: 'orthographe', lang: 'es' },
    a.map((c, i) => {
      const tc = t[i - decalage]
      const differe = tc !== undefined && tc.toLowerCase() !== c.toLowerCase()
      return differe ? h('mark', {}, c) : c
    }),
  )
}
