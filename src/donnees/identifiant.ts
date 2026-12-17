import { normaliser } from '../revision/normaliser.ts'

/** Identifiant d'un nouveau mot à partir du terme : « Lotería instantánea » → « loterias-loteria-instantanea ». */
export function nouvelId(themeId: string, terme: string, existants: Set<string>): string {
  const base = `${themeId}-${normaliser(terme).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mot'}`
  let id = base
  for (let i = 2; existants.has(id); i++) id = `${base}-${i}`
  return id
}
