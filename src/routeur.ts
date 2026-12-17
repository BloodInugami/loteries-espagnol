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

export async function afficher(conteneur: HTMLElement): Promise<void> {
  const chemin = location.hash.slice(1) || '/'
  for (const [motif, ecran] of routes) {
    const m = chemin.match(motif)
    if (m) {
      // Un groupe facultatif absent reste vide (et pas le texte « undefined »).
      const params = m.slice(1).map((p) => (p === undefined ? '' : decodeURIComponent(p)))
      conteneur.replaceChildren(await ecran(params))
      window.scrollTo(0, 0)
      return
    }
  }
  aller('/')
}
