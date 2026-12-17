/**
 * Construit la file d'une séance de révision :
 * d'abord les mots dont l'échéance est passée (les plus en retard en premier),
 * puis des mots nouveaux, dans la limite du quota quotidien.
 */
import type { Mot } from '../donnees/types.ts'
import type { EtatCarte } from './fsrs.ts'

/** Même jour calendaire, à l'heure locale. */
export function memeJour(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

/** Fin de la journée locale : un mot dû avant minuit compte dans « à revoir aujourd'hui ». */
export function finDeJournee(d: Date): Date {
  const f = new Date(d)
  f.setHours(23, 59, 59, 999)
  return f
}

export interface File {
  aRevoir: Mot[]
  nouveaux: Mot[]
  /** Nouveaux mots déjà commencés aujourd'hui (pour afficher le quota restant). */
  nouveauxDuJour: number
}

export function construireFile(
  mots: Mot[],
  cartes: Map<string, EtatCarte>,
  maintenant: Date,
  nouveauxParJour: number,
): File {
  const aRevoir = mots
    .filter((m) => {
      const c = cartes.get(m.id)
      return c !== undefined && new Date(c.due) <= maintenant
    })
    .sort((a, b) => cartes.get(a.id)!.due.localeCompare(cartes.get(b.id)!.due))

  // Le quota de nouveaux mots est global (tous thèmes), pas seulement dans les filtres.
  let nouveauxDuJour = 0
  for (const c of cartes.values()) if (memeJour(new Date(c.premiere), maintenant)) nouveauxDuJour++
  const restant = Math.max(0, nouveauxParJour - nouveauxDuJour)
  const nouveaux = mots.filter((m) => !cartes.has(m.id)).slice(0, restant)

  return { aRevoir, nouveaux, nouveauxDuJour }
}

/** Nombre de mots dus d'ici la fin de la journée. */
export function aRevoirAujourdhui(cartes: Iterable<EtatCarte>, maintenant: Date): number {
  const limite = finDeJournee(maintenant)
  let n = 0
  for (const c of cartes) if (new Date(c.due) <= limite) n++
  return n
}
