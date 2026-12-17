/**
 * Repère le terme dans une phrase d'exemple pour en faire une phrase à trous.
 * La recherche ignore accents et majuscules, et accepte une terminaison différente
 * (pluriel, accord, conjugaison simple) : « décimo » trouve « décimos », « tocar » trouve « tocado ».
 */

const MARQUES = /[̀-ͯ]/g

/** Normalise caractère par caractère, pour garder les mêmes positions que dans le texte d'origine. */
function normaliserPositions(texte: string): string {
  return [...texte].map((c) => {
    const n = c.toLowerCase().normalize('NFD').replace(MARQUES, '')
    return n.length === 1 ? n : c.toLowerCase()
  }).join('')
}

const echapper = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Motif d'un mot : les petits mots tels quels, les autres par leur radical + une terminaison courte. */
function motifMot(mot: string): string {
  if (mot.length <= 3) return echapper(mot)
  const radical = mot.slice(0, Math.max(3, mot.length - 2))
  return echapper(radical) + '[a-zñ]{0,5}'
}

export interface Trou {
  avant: string
  forme: string
  apres: string
}

export function trouverTrou(phrase: string, terme: string): Trou | null {
  // La ponctuation du terme (« juegos de suerte, envite o azar ») est tolérée entre les mots.
  const mots = normaliserPositions(terme).split(/[\s,;]+/).filter(Boolean)
  if (mots.length === 0) return null
  const motif = new RegExp(`(?<![a-zñ])${mots.map(motifMot).join('[\\s,;]+')}(?![a-zñ])`)
  const m = normaliserPositions(phrase).match(motif)
  if (!m || m.index === undefined) return null
  return {
    avant: phrase.slice(0, m.index),
    forme: phrase.slice(m.index, m.index + m[0].length),
    apres: phrase.slice(m.index + m[0].length),
  }
}
