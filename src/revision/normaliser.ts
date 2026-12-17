/**
 * Comparaison tolérante des réponses tapées.
 * On accepte une réponse sans accents (ni ñ), mais on le signale pour montrer la bonne orthographe.
 */

const ARTICLES_INITIAUX = /^(el|la|los|las|un|una|unos|unas|le|la|les|l'|un|une|des)\s+|^l'/

/** Minuscules, sans accents, espaces réduits, ponctuation de début et de fin retirée. */
export function normaliser(texte: string): string {
  return texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // supprime les diacritiques : á→a, ñ→n, ü→u
    .replace(/[’`]/g, "'")
    .replace(/^[\s¡¿"«»()]+|[\s.!?;:,"«»()]+$/g, '')
    .replace(/\s+/g, ' ')
}

/** Comme normaliser, mais garde les accents (pour savoir si seule l'orthographe diffère). */
function simplifierSansToucherAccents(texte: string): string {
  return texte
    .toLowerCase()
    .normalize('NFC')
    .replace(/[’`]/g, "'")
    .replace(/^[\s¡¿"«»()]+|[\s.!?;:,"«»()]+$/g, '')
    .replace(/\s+/g, ' ')
}

/** Retire un article en tête (espagnol ou français) : « el décimo » → « décimo ». */
export function sansArticle(texte: string): string {
  return texte.replace(ARTICLES_INITIAUX, '')
}

export type Verdict = 'exact' | 'accents' | 'faux'

/**
 * Compare une réponse à une ou plusieurs formes acceptées.
 * - exact   : identique (casse, espaces et article initial ignorés)
 * - accents : identique une fois les accents retirés → accepté, mais orthographe à corriger
 * - faux    : sinon
 */
export function comparer(reponse: string, attendues: string[]): { verdict: Verdict; forme: string } {
  const r = sansArticle(simplifierSansToucherAccents(reponse))
  if (r === '') return { verdict: 'faux', forme: attendues[0] }
  for (const a of attendues) {
    if (sansArticle(simplifierSansToucherAccents(a)) === r) return { verdict: 'exact', forme: a }
  }
  const rn = sansArticle(normaliser(reponse))
  for (const a of attendues) {
    if (sansArticle(normaliser(a)) === rn) return { verdict: 'accents', forme: a }
  }
  return { verdict: 'faux', forme: attendues[0] }
}
