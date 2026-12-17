/**
 * Prononciation avec la Web Speech API (aucun fichier audio, rien n'est envoyé à un serveur
 * par l'app ; certains navigateurs utilisent toutefois des voix en ligne).
 * Accent par défaut : es-ES (Espagne). Option : es-MX (Mexique).
 */
export type Accent = 'es-ES' | 'es-MX'

let accent: Accent = (localStorage.getItem('accent') as Accent | null) ?? 'es-ES'

export function accentChoisi(): Accent {
  return accent
}

export function choisirAccent(a: Accent): void {
  accent = a
  localStorage.setItem('accent', a)
}

export const audioDisponible = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Cherche une voix de l'accent voulu, sinon n'importe quelle voix espagnole. */
function trouverVoix(): SpeechSynthesisVoice | undefined {
  const voix = speechSynthesis.getVoices()
  return (
    voix.find((v) => v.lang.replace('_', '-') === accent) ??
    voix.find((v) => v.lang.toLowerCase().startsWith('es'))
  )
}

export function prononcer(texte: string): void {
  if (!audioDisponible) return
  speechSynthesis.cancel()
  const enonce = new SpeechSynthesisUtterance(texte)
  enonce.lang = accent
  const voix = trouverVoix()
  if (voix) enonce.voice = voix
  enonce.rate = 0.9
  speechSynthesis.speak(enonce)
}
