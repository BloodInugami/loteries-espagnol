/** Petit utilitaire pour créer des éléments HTML sans framework. */
type Enfant = Node | string | null | undefined | false

export function h<K extends keyof HTMLElementTagNameMap>(
  balise: K,
  attributs: Record<string, string | boolean | ((e: Event) => void)> = {},
  ...enfants: (Enfant | Enfant[])[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(balise)
  for (const [cle, valeur] of Object.entries(attributs)) {
    if (typeof valeur === 'function') el.addEventListener(cle.replace(/^on/, ''), valeur)
    else if (valeur === true) el.setAttribute(cle, '')
    else if (valeur !== false) el.setAttribute(cle, valeur)
  }
  for (const enfant of enfants.flat()) {
    if (enfant === null || enfant === undefined || enfant === false) continue
    el.append(enfant)
  }
  return el
}
