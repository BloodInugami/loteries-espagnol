/**
 * Vérifie qu'un fichier de thème respecte le format attendu.
 * Utilisé par les tests (donc par la CI avant chaque déploiement) et par l'import JSON.
 * Renvoie la liste des problèmes trouvés, vide si tout va bien.
 */
import {
  ARTICLES,
  CATEGORIES,
  CONFIANCES,
  GENRES,
  REGISTRES,
  STYLES,
  type FichierTheme,
} from './types.ts'

const texte = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const listeTextes = (v: unknown): v is string[] => Array.isArray(v) && v.every(texte)
const parmi = (valeurs: readonly string[], v: unknown) => typeof v === 'string' && valeurs.includes(v)

export function validerTheme(donnees: unknown, nomFichier = 'fichier'): string[] {
  const erreurs: string[] = []
  const err = (ou: string, quoi: string) => erreurs.push(`${nomFichier} › ${ou} : ${quoi}`)

  if (typeof donnees !== 'object' || donnees === null) return [`${nomFichier} : ce n'est pas un objet JSON`]
  const f = donnees as Partial<FichierTheme>
  if (!f.theme || !texte(f.theme.id) || !texte(f.theme.titre_es) || !texte(f.theme.titre_fr)) {
    err('theme', 'il faut id, titre_es et titre_fr')
  }
  if (!Array.isArray(f.entrees)) return [...erreurs, `${nomFichier} : « entrees » doit être une liste`]

  const ids = new Set<string>()
  f.entrees.forEach((e, i) => {
    const ou = `entrée ${i + 1}${e && texte(e.id) ? ` (${e.id})` : ''}`
    if (!e || typeof e !== 'object') return err(ou, 'pas un objet')
    if (!texte(e.id) || !/^[a-z0-9-]+$/.test(e.id)) err(ou, 'id manquant ou invalide (minuscules, chiffres, tirets)')
    else if (ids.has(e.id)) err(ou, 'id en double')
    else ids.add(e.id)
    if (!texte(e.terme)) err(ou, 'terme manquant')
    if (e.article !== null && !parmi(ARTICLES, e.article)) err(ou, `article invalide (${ARTICLES.join(', ')} ou null)`)
    if (e.genre !== null && !parmi(GENRES, e.genre)) err(ou, `genre invalide (${GENRES.join(', ')} ou null)`)
    if (!parmi(CATEGORIES, e.categorie)) err(ou, `catégorie invalide (${CATEGORIES.join(', ')})`)
    if (e.categorie === 'nom' && e.genre === null) err(ou, 'un nom doit avoir un genre')
    if (!listeTextes(e.traductions) || e.traductions.length === 0) err(ou, 'au moins une traduction')
    if (!texte(e.definition_es)) err(ou, 'definition_es manquante')
    if (!Array.isArray(e.exemples) || e.exemples.length < 1 || e.exemples.length > 2) {
      err(ou, 'il faut un ou deux exemples')
    } else {
      e.exemples.forEach((x, j) => {
        if (!x || !texte(x.es) || !texte(x.fr) || !parmi(STYLES, x.style)) {
          err(ou, `exemple ${j + 1} : es, fr et style (${STYLES.join(', ')}) obligatoires`)
        }
      })
    }
    if (!listeTextes(e.variantes) || e.variantes.length === 0 || !e.variantes.every((v) => /^(ES|LATAM|[A-Z]{2})$/.test(v))) {
      err(ou, 'variantes : liste de codes (ES, LATAM, ou code pays comme AR)')
    }
    if (!parmi(REGISTRES, e.registre)) err(ou, `registre invalide (${REGISTRES.join(', ')})`)
    if (!Array.isArray(e.tags) || !e.tags.every(texte)) err(ou, 'tags : liste de textes')
    if (e.attention !== null && !texte(e.attention)) err(ou, 'attention : texte ou null')
    if (!Array.isArray(e.voir) || !e.voir.every(texte)) err(ou, 'voir : liste d’identifiants')
    if (!parmi(CONFIANCES, e.confiance)) err(ou, 'confiance : verifie ou a_verifier')
    if (e.source !== null && !texte(e.source)) err(ou, 'source : texte ou null')
  })
  return erreurs
}

/** Vérifie que les renvois « voir » pointent vers des identifiants existants, tous thèmes confondus. */
export function validerRenvois(fichiers: FichierTheme[]): string[] {
  const tous = new Set(fichiers.flatMap((f) => f.entrees.map((e) => e.id)))
  const erreurs: string[] = []
  for (const f of fichiers) {
    for (const e of f.entrees) {
      for (const v of e.voir) if (!tous.has(v)) erreurs.push(`${e.id} › voir : « ${v} » n'existe pas`)
    }
  }
  const vus = new Map<string, string>()
  for (const f of fichiers) {
    for (const e of f.entrees) {
      if (vus.has(e.id)) erreurs.push(`${e.id} : id présent dans ${vus.get(e.id)} et ${f.theme.id}`)
      vus.set(e.id, f.theme.id)
    }
  }
  return erreurs
}
