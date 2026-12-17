/**
 * Format des fichiers de vocabulaire (data/*.json).
 * Le même format sert pour les mots ajoutés depuis l'interface et pour l'export JSON.
 */

export const ARTICLES = ['el', 'la', 'los', 'las'] as const
export const GENRES = ['m', 'f', 'm/f'] as const
export const CATEGORIES = ['nom', 'verbe', 'adjectif', 'expression', 'sigle'] as const
export const REGISTRES = ['courant', 'technique', 'juridique', 'familier'] as const
export const STYLES = ['presse', 'reglementaire'] as const
export const CONFIANCES = ['verifie', 'a_verifier'] as const

/** Codes de variante régionale : ES, LATAM, ou un code pays ISO à deux lettres (AR, MX, CO…). */
export const VARIANTES_CONNUES: Record<string, string> = {
  ES: 'Espagne',
  LATAM: 'Amérique latine',
  AR: 'Argentine',
  MX: 'Mexique',
  CO: 'Colombie',
  CL: 'Chili',
  PE: 'Pérou',
  UY: 'Uruguay',
  VE: 'Venezuela',
  EC: 'Équateur',
  PY: 'Paraguay',
  BO: 'Bolivie',
  CR: 'Costa Rica',
  PA: 'Panama',
  DO: 'Rép. dominicaine',
  PR: 'Porto Rico',
  US: 'États-Unis (hispanophones)',
}

export type Article = (typeof ARTICLES)[number]
export type Genre = (typeof GENRES)[number]
export type Categorie = (typeof CATEGORIES)[number]
export type Registre = (typeof REGISTRES)[number]
export type Style = (typeof STYLES)[number]
export type Confiance = (typeof CONFIANCES)[number]

export interface Exemple {
  es: string
  fr: string
  style: Style
}

export interface Entree {
  /** Identifiant unique et stable : il sert de clé à la progression. Ne jamais le changer. */
  id: string
  terme: string
  article: Article | null
  genre: Genre | null
  categorie: Categorie
  traductions: string[]
  definition_es: string
  exemples: Exemple[]
  variantes: string[]
  registre: Registre
  tags: string[]
  attention: string | null
  voir: string[]
  confiance: Confiance
  source: string | null
}

export interface Theme {
  id: string
  titre_es: string
  titre_fr: string
}

export interface FichierTheme {
  theme: Theme
  entrees: Entree[]
}

/** Une entrée telle que l'app la manipule : avec son thème et son origine. */
export interface Mot extends Entree {
  themeId: string
  origine: 'integre' | 'perso'
}
