/**
 * Charge tous les fichiers de vocabulaire de /data.
 * import.meta.glob les intègre au build : pas de requête réseau, pas de chemin à préfixer,
 * et ils sont disponibles hors ligne. Un nouveau fichier data/xxx.json est pris en compte tout seul.
 */
import type { FichierTheme, Mot, Theme } from './types.ts'

const fichiers = import.meta.glob<FichierTheme>('/data/*.json', { eager: true, import: 'default' })

/** Thèmes dans l'ordre alphabétique de leur nom de fichier. */
export const themes: Theme[] = Object.keys(fichiers)
  .sort()
  .map((chemin) => fichiers[chemin].theme)

/** Tous les mots intégrés, avec leur thème. */
export const motsIntegres: Mot[] = Object.keys(fichiers)
  .sort()
  .flatMap((chemin) => {
    const f = fichiers[chemin]
    return f.entrees.map((e) => ({ ...e, themeId: f.theme.id, origine: 'integre' as const }))
  })

export function themeDe(id: string): Theme | undefined {
  return themes.find((t) => t.id === id)
}
