/** Statistiques : mots vus, maîtrisés, à revoir, série de jours. Fonctions pures, testées. */
import type { Mot } from '../donnees/types.ts'
import type { Reponse } from '../stockage/db.ts'
import { aRevoirAujourdhui } from './file.ts'
import { estMaitrise, type EtatCarte } from './fsrs.ts'

/** Jour local au format AAAA-MM-JJ. */
export function jour(d: Date): string {
  const z = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}

/**
 * Nombre de jours consécutifs avec au moins une réponse, jusqu'à aujourd'hui.
 * Une série dont le dernier jour est hier compte encore (on a jusqu'à ce soir pour la prolonger).
 */
export function serieDeJours(dates: string[], maintenant: Date): number {
  const jours = new Set(dates.map((d) => jour(new Date(d))))
  const curseur = new Date(maintenant)
  if (!jours.has(jour(curseur))) curseur.setDate(curseur.getDate() - 1)
  let n = 0
  while (jours.has(jour(curseur))) {
    n++
    curseur.setDate(curseur.getDate() - 1)
  }
  return n
}

export interface StatsTheme {
  total: number
  vus: number
  maitrises: number
}

export interface Stats {
  vus: number
  maitrises: number
  aRevoir: number
  serie: number
  reponses: number
  /** Part des réponses notées « bien » ou « facile ». */
  reussite: number | null
  parTheme: Map<string, StatsTheme>
}

export function calculerStats(mots: Mot[], cartes: Map<string, EtatCarte>, reponses: Reponse[], maintenant: Date): Stats {
  // On ne compte que les cartes des mots qui existent encore (un mot retiré du vocabulaire ne compte plus).
  const ids = new Set(mots.map((m) => m.id))
  const utiles = [...cartes.values()].filter((c) => ids.has(c.idMot))
  const parTheme = new Map<string, StatsTheme>()
  for (const m of mots) {
    const t = parTheme.get(m.themeId) ?? { total: 0, vus: 0, maitrises: 0 }
    t.total++
    const c = cartes.get(m.id)
    if (c) t.vus++
    if (c && estMaitrise(c)) t.maitrises++
    parTheme.set(m.themeId, t)
  }
  const reussies = reponses.filter((r) => r.note >= 3).length
  return {
    vus: utiles.length,
    maitrises: utiles.filter(estMaitrise).length,
    aRevoir: aRevoirAujourdhui(utiles, maintenant),
    serie: serieDeJours(reponses.map((r) => r.date), maintenant),
    reponses: reponses.length,
    reussite: reponses.length ? reussies / reponses.length : null,
    parTheme,
  }
}
