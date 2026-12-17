/**
 * Point d'accès unique au vocabulaire. Pour l'instant : les mots intégrés de /data.
 * (À l'étape 6, les mots ajoutés ou modifiés dans l'interface viendront s'y fusionner.)
 */
import { motsIntegres } from './donnees/charger.ts'
import type { Mot } from './donnees/types.ts'

export function tousLesMots(): Mot[] {
  return motsIntegres
}

export function motParId(id: string): Mot | undefined {
  return tousLesMots().find((m) => m.id === id)
}
