/** Point d'entrée : déclare les écrans, charge les mots personnels, puis affiche l'écran du hash. */
import './style.css'
import { h } from './dom.ts'
import { accueil } from './ecrans/accueil.ts'
import { editer } from './ecrans/editer.ts'
import { fiche } from './ecrans/fiche.ts'
import { liste } from './ecrans/liste.ts'
import { reviser } from './ecrans/reviser.ts'
import { sauvegarde } from './ecrans/sauvegarde.ts'
import { stats } from './ecrans/stats.ts'
import { definirMotsPerso } from './mots.ts'
import { afficher, aller, route } from './routeur.ts'
import { lireMotsPerso } from './stockage/db.ts'

route(/^\/$/, accueil)
route(/^\/liste(?:\/([^/]+))?$/, liste)
route(/^\/mot\/([^/]+)$/, fiche)
route(/^\/reviser$/, reviser)
route(/^\/stats$/, stats)
route(/^\/sauvegarde$/, sauvegarde)
route(/^\/ajouter$/, () => editer([]))
route(/^\/editer\/([^/]+)$/, editer)
// Ancienne adresse des flashcards (étape 2) : redirigée vers la révision.
route(/^\/flashcards$/, () => {
  aller('/reviser')
  return document.createElement('main')
})

// En-tête commun avec la navigation principale ; le lien de l'écran courant est mis en évidence.
const liens: [string, string][] = [
  ['#/reviser', 'Réviser'],
  ['#/liste', 'Mots'],
  ['#/stats', 'Stats'],
  ['#/sauvegarde', 'Sauvegarde'],
]
const nav = h('nav', { class: 'nav', 'aria-label': 'Navigation principale' }, liens.map(([href, texte]) => h('a', { href }, texte)))
const marquerLienActif = () => {
  for (const a of nav.querySelectorAll('a')) {
    const actif = location.hash.startsWith(a.getAttribute('href')!)
    a.classList.toggle('actif', actif)
    if (actif) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
}
const entete = h('header', {}, h('a', { href: '#/', class: 'logo' }, '🎟️ Vocabulario del juego'), nav)
const contenu = h('div', { id: 'contenu' })
document.querySelector('#app')!.replaceChildren(entete, contenu)

const rafraichir = () => {
  marquerLienActif()
  return afficher(contenu)
}
window.addEventListener('hashchange', rafraichir)

// Les mots ajoutés ou modifiés doivent être chargés avant le premier affichage.
lireMotsPerso()
  .then(definirMotsPerso)
  .catch((e) => console.error('Lecture des mots personnels impossible', e))
  .finally(rafraichir)
