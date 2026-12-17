/**
 * Point d'accès unique au vocabulaire : les mots intégrés (data/*.json), auxquels s'ajoutent
 * les mots créés ou modifiés depuis l'interface (stockés dans IndexedDB).
 * Un mot modifié garde son identifiant : la version personnelle remplace la version intégrée.
 */
import { motsIntegres } from './donnees/charger.ts'
import { fusionnerMots } from './donnees/fusion.ts'
import type { Mot } from './donnees/types.ts'

let perso: Mot[] = []

let cache: Mot[] = motsIntegres

/** À appeler au démarrage et après chaque modification. */
export function definirMotsPerso(liste: Mot[]): void {
  perso = liste
  cache = fusionnerMots(motsIntegres, perso)
}

export function tousLesMots(): Mot[] {
  return cache
}

export function motParId(id: string): Mot | undefined {
  return cache.find((m) => m.id === id)
}

export function motIntegre(id: string): Mot | undefined {
  return motsIntegres.find((m) => m.id === id)
}

/** « ajouté » (n'existe pas dans data/), « modifié » (remplace un mot intégré), ou null. */
export function statutPerso(id: string): 'ajoute' | 'modifie' | null {
  if (!perso.some((m) => m.id === id)) return null
  return motIntegre(id) ? 'modifie' : 'ajoute'
}
