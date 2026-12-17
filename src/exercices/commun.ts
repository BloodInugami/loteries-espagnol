/** Ce que partagent les exercices : leur forme, et quelques outils (tirage, mélange, comparaison). */
import type { Mot } from '../donnees/types.ts'
import type { Mode } from '../stockage/db.ts'
import type { Note } from '../revision/fsrs.ts'
import { normaliser } from '../revision/normaliser.ts'

export interface Resultat {
  /** Note proposée automatiquement (null pour les flashcards : c'est à l'utilisateur de juger). */
  notePropose: Note | null
  saisie?: string
}

export interface Exercice {
  mode: Mode
  libelle: string
  /** L'exercice est-il faisable pour ce mot ? (ex. : pas de phrase à trous si le terme n'est pas dans l'exemple) */
  possible: (m: Mot, tous: Mot[]) => boolean
  /** Affiche l'exercice ; appelle fini() quand la réponse est donnée ou révélée. */
  afficher: (m: Mot, tous: Mot[], fini: (r: Resultat) => void) => HTMLElement
}

export function melanger<T>(liste: T[]): T[] {
  const copie = [...liste]
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copie[i], copie[j]] = [copie[j], copie[i]]
  }
  return copie
}

/** Deux mots partagent-ils une traduction ? (« gros lot » : el Gordo et el premio mayor) */
export function traductionsCommunes(a: Mot, b: Mot): boolean {
  const ta = new Set(a.traductions.map(normaliser))
  return b.traductions.some((t) => ta.has(normaliser(t)))
}

/**
 * Choisit des distracteurs pour un QCM : même thème d'abord, même catégorie de préférence,
 * en écartant les mots qui rendraient la question ambiguë (même terme ou même traduction).
 */
export function distracteurs(m: Mot, tous: Mot[], nombre = 3): Mot[] {
  const candidats = tous.filter(
    (x) => x.id !== m.id && normaliser(x.terme) !== normaliser(m.terme) && !traductionsCommunes(x, m),
  )
  const rang = (x: Mot) => (x.themeId === m.themeId ? 0 : 2) + (x.categorie === m.categorie ? 0 : 1)
  const tries = melanger(candidats).sort((a, b) => rang(a) - rang(b))
  // Pas deux distracteurs identiques à l'affichage.
  const retenus: Mot[] = []
  for (const x of tries) {
    if (retenus.some((r) => normaliser(r.terme) === normaliser(x.terme) || traductionsCommunes(r, x))) continue
    retenus.push(x)
    if (retenus.length === nombre) break
  }
  return retenus
}
