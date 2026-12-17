/**
 * Routeur par hash (#/liste, #/mot/xxx…). Le hash évite les erreurs 404 de GitHub Pages
 * quand on recharge une page : le serveur ne voit jamais que /loteries-espagnol/.
 */
export type Ecran = (params: string[]) => HTMLElement | Promise<HTMLElement>

const routes: [RegExp, Ecran][] = []

export function route(motif: RegExp, ecran: Ecran): void {
  routes.push([motif, ecran])
}

export function aller(chemin: string): void {
  location.hash = '#' + chemin
}

/** Décode un morceau d'adresse ; un « % » mal formé est gardé tel quel au lieu de tout bloquer. */
function decoder(p: string): string {
  try {
    return decodeURIComponent(p)
  } catch {
    return p
  }
}

/** Numéro de la dernière navigation : un écran lent à charger ne doit pas remplacer un écran plus récent. */
let navigation = 0

export async function afficher(conteneur: HTMLElement): Promise<void> {
  const numero = ++navigation
  const chemin = location.hash.slice(1) || '/'
  for (const [motif, ecran] of routes) {
    const m = chemin.match(motif)
    if (m) {
      // Un groupe facultatif absent reste vide (et pas le texte « undefined »).
      const params = m.slice(1).map((p) => (p === undefined ? '' : decoder(p)))
      const contenu = await ecran(params)
      if (numero !== navigation) return
      conteneur.replaceChildren(contenu)
      window.scrollTo(0, 0)
      return
    }
  }
  aller('/')
}
