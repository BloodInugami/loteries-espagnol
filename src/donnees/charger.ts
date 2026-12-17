/**
 * Charge tous les fichiers de vocabulaire de /data.
 * import.meta.glob les intègre au build : pas de requête réseau, pas de chemin à préfixer,
 * et ils sont disponibles hors ligne. Un nouveau fichier data/xxx.json est pris en compte tout seul.
 */
import type { FichierTheme, Mot, Theme } from './types.ts'

const fichiers = import.meta.glob<FichierTheme>('/data/*.json', { eager: true, import: 'default' })

/** Ordre d'affichage des thèmes (celui du cahier des charges). Un thème absent de la liste se place à la fin. */
const ORDRE = ['loterias', 'apuestas', 'casino', 'prediccion', 'regulacion', 'economia']
const rang = (chemin: string) => {
  const i = ORDRE.indexOf(fichiers[chemin].theme.id)
  return i === -1 ? ORDRE.length : i
}
const chemins = Object.keys(fichiers).sort((a, b) => rang(a) - rang(b) || a.localeCompare(b))

export const themes: Theme[] = chemins.map((chemin) => fichiers[chemin].theme)

/** Tous les mots intégrés, avec leur thème. */
export const motsIntegres: Mot[] = chemins.flatMap((chemin) => {
  const f = fichiers[chemin]
  return f.entrees.map((e) => ({ ...e, themeId: f.theme.id, origine: 'integre' as const }))
})

export function themeDe(id: string): Theme | undefined {
  return themes.find((t) => t.id === id)
}
