/**
 * Sauvegarde : format du fichier exporté, vérification à l'import, fusion avec les données locales.
 * Fonctions pures (sans IndexedDB), testées dans tests/export.test.ts.
 */
import { validerTheme } from '../donnees/valider.ts'
import type { Entree, FichierTheme, Mot, Theme } from '../donnees/types.ts'
import type { EtatCarte } from '../revision/fsrs.ts'
import type { Contenu, Reponse } from './db.ts'

export const FORMAT = 'loteries-espagnol-sauvegarde'

export interface Sauvegarde extends Contenu {
  format: typeof FORMAT
  version: 1
  date: string
}

export function construireSauvegarde(c: Contenu, date = new Date()): Sauvegarde {
  return {
    format: FORMAT,
    version: 1,
    date: date.toISOString(),
    cartes: c.cartes,
    // L'identifiant interne des réponses n'a pas de sens hors de ce navigateur.
    reponses: c.reponses.map(({ id: _id, ...r }) => r),
    mots_perso: c.mots_perso,
  }
}

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

const estNombre = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const estDate = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v))
const MODES = ['flash-es-fr', 'flash-fr-es', 'qcm', 'saisie', 'trous']

/** Une carte doit avoir tous les champs dont FSRS a besoin, sinon la révision produirait des dates invalides. */
function carteValide(c: unknown): boolean {
  if (!estObjet(c) || typeof c.idMot !== 'string') return false
  if (!estDate(c.due) || !estDate(c.premiere)) return false
  if (c.last_review !== null && !estDate(c.last_review)) return false
  if (![0, 1, 2, 3].includes(c.state as number)) return false
  return ['stability', 'difficulty', 'scheduled_days', 'learning_steps', 'reps', 'lapses'].every((k) => estNombre(c[k]))
}

/**
 * Vérifie un fichier importé. Renvoie la liste des problèmes (vide si le fichier est utilisable).
 * `themesConnus` : identifiants des thèmes existants ; un mot ajouté doit appartenir à l'un d'eux.
 */
export function validerSauvegarde(donnees: unknown, themesConnus?: string[]): string[] {
  if (!estObjet(donnees)) return ['Ce fichier n’est pas un objet JSON.']
  if (donnees.format !== FORMAT) return ['Ce fichier n’est pas une sauvegarde de cette application.']
  const erreurs: string[] = []
  if (donnees.version !== 1) erreurs.push(`Version de sauvegarde inconnue : ${String(donnees.version)}.`)
  if (!estDate(donnees.date)) erreurs.push('Date de la sauvegarde manquante ou illisible.')
  for (const cle of ['cartes', 'reponses', 'mots_perso']) {
    if (!Array.isArray(donnees[cle])) erreurs.push(`« ${cle} » doit être une liste.`)
  }
  if (erreurs.length) return erreurs
  ;(donnees.cartes as unknown[]).forEach((c, i) => {
    if (!carteValide(c)) {
      erreurs.push(`Carte ${i + 1} invalide.`)
    }
  })
  ;(donnees.reponses as unknown[]).forEach((r, i) => {
    if (
      !estObjet(r) ||
      typeof r.idMot !== 'string' ||
      !estDate(r.date) ||
      !MODES.includes(r.mode as string) ||
      ![1, 2, 3, 4].includes(r.note as number)
    ) {
      erreurs.push(`Réponse ${i + 1} invalide.`)
    }
  })
  const mots = donnees.mots_perso as Mot[]
  const theme = { id: 'perso', titre_es: 'perso', titre_fr: 'perso' }
  erreurs.push(...validerTheme({ theme, entrees: mots }, 'mots_perso').map((e) => e.replace(/^mots_perso › /, 'Mot ajouté : ')))
  mots.forEach((m, i) => {
    if (typeof m.themeId !== 'string') erreurs.push(`Mot ajouté ${i + 1} : thème manquant.`)
    else if (themesConnus && !themesConnus.includes(m.themeId)) erreurs.push(`Mot ajouté ${i + 1} : thème inconnu « ${m.themeId} ».`)
  })
  // Au-delà de 20 erreurs, la liste n'aide plus.
  return erreurs.length > 20 ? [...erreurs.slice(0, 20), `… et ${erreurs.length - 20} autres.`] : erreurs
}

/**
 * Fusion d'une sauvegarde avec les données locales :
 * - cartes : on garde, pour chaque mot, la carte révisée le plus récemment ;
 * - réponses : union, sans doublon (même mot, même date, même mode) ;
 * - mots perso : ceux du fichier remplacent ceux de même identifiant.
 */
export function fusionner(local: Contenu, importe: Contenu): Contenu {
  const cartes = new Map<string, EtatCarte>(local.cartes.map((c) => [c.idMot, c]))
  for (const c of importe.cartes) {
    const actuelle = cartes.get(c.idMot)
    if (!actuelle || (c.last_review ?? '') > (actuelle.last_review ?? '')) cartes.set(c.idMot, c)
  }
  const cle = (r: Reponse) => `${r.idMot}|${r.date}|${r.mode}`
  const vues = new Set(local.reponses.map(cle))
  const reponses = [...local.reponses]
  for (const r of importe.reponses) {
    if (!vues.has(cle(r))) {
      vues.add(cle(r))
      reponses.push(r)
    }
  }
  const mots = new Map(local.mots_perso.map((m) => [m.id, m]))
  for (const m of importe.mots_perso) mots.set(m.id, m)
  return { cartes: [...cartes.values()], reponses, mots_perso: [...mots.values()] }
}

/** Retire les champs propres à l'application pour revenir au format des fichiers data/. */
export function versEntree({ themeId: _t, origine: _o, ...e }: Mot): Entree {
  return e
}

/**
 * Fichier d'un thème au format de data/, avec les ajouts et modifications de l'utilisateur :
 * il peut remplacer directement data/<theme>.json dans le dépôt.
 */
export function themeAvecModifications(theme: Theme, mots: Mot[]): FichierTheme {
  return { theme, entrees: mots.filter((m) => m.themeId === theme.id).map(versEntree) }
}
