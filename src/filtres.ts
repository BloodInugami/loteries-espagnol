/**
 * Filtres communs à la liste et à la révision : thème, variante régionale, registre, pièges.
 * Ils sont mémorisés dans le navigateur pour être retrouvés à la visite suivante.
 */
import type { Mot, Registre } from './donnees/types.ts'

export interface Filtres {
  theme: string | null
  variante: string | null
  registre: Registre | null
  piegesSeulement: boolean
}

const CLE = 'filtres'
export const filtresVides: Filtres = { theme: null, variante: null, registre: null, piegesSeulement: false }

export function lireFiltres(): Filtres {
  try {
    return { ...filtresVides, ...JSON.parse(localStorage.getItem(CLE) ?? '{}') }
  } catch {
    return { ...filtresVides }
  }
}

export function enregistrerFiltres(f: Filtres): void {
  localStorage.setItem(CLE, JSON.stringify(f))
}

/**
 * Applique les filtres. Pour la variante, « ES » garde les mots marqués ES ;
 * « LATAM » garde les mots marqués LATAM ou un pays d'Amérique latine.
 */
export function filtrer(mots: Mot[], f: Filtres): Mot[] {
  return mots.filter(
    (m) =>
      (!f.theme || m.themeId === f.theme) &&
      (!f.variante || correspondVariante(m.variantes, f.variante)) &&
      (!f.registre || m.registre === f.registre) &&
      (!f.piegesSeulement || m.attention !== null),
  )
}

export function correspondVariante(variantes: string[], choisie: string): boolean {
  if (variantes.includes(choisie)) return true
  if (choisie === 'LATAM') return variantes.some((v) => v !== 'ES')
  return false
}
