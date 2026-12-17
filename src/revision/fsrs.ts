/**
 * Révision espacée avec l'algorithme FSRS (bibliothèque ts-fsrs).
 * Chaque mot a une « carte » qui retient sa difficulté, sa stabilité en mémoire et sa prochaine échéance.
 * Les dates sont stockées en texte ISO, ce qui rend l'export JSON direct.
 */
import { createEmptyCard, fsrs, type Card, type Grade } from 'ts-fsrs'

/** Les quatre boutons : 1 = à revoir, 2 = difficile, 3 = bien, 4 = facile. */
export type Note = 1 | 2 | 3 | 4
export const NOTES: { note: Note; libelle: string }[] = [
  { note: 1, libelle: 'À revoir' },
  { note: 2, libelle: 'Difficile' },
  { note: 3, libelle: 'Bien' },
  { note: 4, libelle: 'Facile' },
]

export interface EtatCarte {
  idMot: string
  due: string
  stability: number
  difficulty: number
  scheduled_days: number
  learning_steps: number
  reps: number
  lapses: number
  /** 0 = nouvelle, 1 = en apprentissage, 2 = en révision, 3 = réapprentissage */
  state: number
  last_review: string | null
  /** Date de la première réponse : sert à limiter le nombre de mots nouveaux par jour. */
  premiere: string
}

// Sans « fuzz » : les intervalles sont reproductibles (utile pour les tests et pour comprendre).
const planificateur = fsrs({ enable_fuzz: false })

function versCarte(e: EtatCarte | undefined, maintenant: Date): Card {
  if (!e) return createEmptyCard(maintenant)
  return {
    due: new Date(e.due),
    stability: e.stability,
    difficulty: e.difficulty,
    scheduled_days: e.scheduled_days,
    learning_steps: e.learning_steps,
    reps: e.reps,
    lapses: e.lapses,
    state: e.state as Card['state'],
    last_review: e.last_review ? new Date(e.last_review) : undefined,
  }
}

function depuisCarte(idMot: string, c: Card, premiere: string): EtatCarte {
  return {
    idMot,
    due: c.due.toISOString(),
    stability: c.stability,
    difficulty: c.difficulty,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    last_review: c.last_review ? c.last_review.toISOString() : null,
    premiere,
  }
}

/** Applique une note et renvoie le nouvel état de la carte (carte absente = mot nouveau). */
export function noter(idMot: string, etat: EtatCarte | undefined, note: Note, maintenant = new Date()): EtatCarte {
  const resultat = planificateur.next(versCarte(etat, maintenant), maintenant, note as Grade)
  return depuisCarte(idMot, resultat.card, etat?.premiere ?? maintenant.toISOString())
}

/** Prochaine échéance pour chacune des quatre notes, pour l'afficher sous les boutons. */
export function apercu(idMot: string, etat: EtatCarte | undefined, maintenant = new Date()): Record<Note, Date> {
  const r = {} as Record<Note, Date>
  for (const { note } of NOTES) r[note] = new Date(noter(idMot, etat, note, maintenant).due)
  return r
}

/** « 10 min », « 3 h », « 4 j », « 2 mois » */
export function delaiLisible(de: Date, a: Date): string {
  const minutes = Math.max(1, Math.round((a.getTime() - de.getTime()) / 60000))
  if (minutes < 60) return `${minutes} min`
  const heures = Math.round(minutes / 60)
  if (heures < 24) return `${heures} h`
  const jours = Math.round(heures / 24)
  if (jours < 31) return `${jours} j`
  const mois = Math.round(jours / 30)
  if (mois < 12) return `${mois} mois`
  return `${(jours / 365).toFixed(1).replace('.', ',')} an${jours >= 730 ? 's' : ''}`
}

/** Un mot est « maîtrisé » quand FSRS estime qu'il tient au moins 21 jours en mémoire. */
export function estMaitrise(e: EtatCarte): boolean {
  return e.state === 2 && e.stability >= 21
}
