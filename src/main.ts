/** Point d'entrée : déclare les écrans et affiche celui qui correspond au hash. */
import './style.css'
import { accentChoisi, choisirAccent, type Accent } from './audio.ts'
import { h } from './dom.ts'
import { accueil } from './ecrans/accueil.ts'
import { fiche } from './ecrans/fiche.ts'
import { liste } from './ecrans/liste.ts'
import { reviser } from './ecrans/reviser.ts'
import { afficher, aller, route } from './routeur.ts'

route(/^\/$/, accueil)
route(/^\/liste(?:\/([^/]+))?$/, liste)
route(/^\/mot\/([^/]+)$/, fiche)
route(/^\/reviser$/, reviser)
// Ancienne adresse des flashcards (étape 2) : redirigée vers la révision.
route(/^\/flashcards$/, () => {
  aller('/reviser')
  return document.createElement('main')
})

// En-tête commun : retour à l'accueil et choix de l'accent pour l'audio.
const entete = h(
  'header',
  {},
  h('a', { href: '#/', class: 'logo' }, '🎟️ Vocabulario del juego'),
  h(
    'select',
    {
      'aria-label': 'Accent de la voix',
      onchange: (e: Event) => choisirAccent((e.target as HTMLSelectElement).value as Accent),
    },
    h('option', { value: 'es-ES', selected: accentChoisi() === 'es-ES' }, '🇪🇸 es-ES'),
    h('option', { value: 'es-MX', selected: accentChoisi() === 'es-MX' }, '🇲🇽 es-MX'),
  ),
)
const contenu = h('div', { id: 'contenu' })
document.querySelector('#app')!.replaceChildren(entete, contenu)

window.addEventListener('hashchange', () => afficher(contenu))
afficher(contenu)
