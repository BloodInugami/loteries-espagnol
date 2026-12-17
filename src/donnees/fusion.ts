import type { Mot } from './types.ts'

/** Fusion : la version perso d'un mot remplace l'intégrée ; les mots nouveaux s'ajoutent à la fin. */
export function fusionnerMots(integres: Mot[], persos: Mot[]): Mot[] {
  const parId = new Map(persos.map((m) => [m.id, m]))
  const resultat = integres.map((m) => parId.get(m.id) ?? m)
  const connus = new Set(integres.map((m) => m.id))
  return [...resultat, ...persos.filter((m) => !connus.has(m.id))]
}
