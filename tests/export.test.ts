import { test } from 'node:test'
import assert from 'node:assert/strict'
import { construireSauvegarde, fusionner, themeAvecModifications, validerSauvegarde, versEntree } from '../src/stockage/export.ts'
import { fusionnerMots } from '../src/donnees/fusion.ts'
import { nouvelId } from '../src/donnees/identifiant.ts'
import { validerTheme } from '../src/donnees/valider.ts'
import { noter } from '../src/revision/fsrs.ts'
import type { Mot } from '../src/donnees/types.ts'
import type { Contenu, Reponse } from '../src/stockage/db.ts'

const mot = (id: string, terme = id, themeId = 't'): Mot => ({
  id, terme, article: null, genre: null, categorie: 'verbe', traductions: [terme], definition_es: terme,
  exemples: [{ es: terme, fr: terme, style: 'presse' }], variantes: ['ES'], registre: 'courant', tags: [],
  attention: null, voir: [], confiance: 'verifie', source: null, themeId, origine: 'perso',
})
const t1 = new Date('2026-12-10T10:00:00Z')
const t2 = new Date('2026-12-15T10:00:00Z')
const rep = (idMot: string, date: Date): Reponse => ({ idMot, date: date.toISOString(), mode: 'qcm', note: 3 })

const local: Contenu = {
  cartes: [noter('a', undefined, 3, t1), noter('b', undefined, 3, t2)],
  reponses: [{ ...rep('a', t1), id: 1 }, { ...rep('b', t2), id: 2 }],
  mots_perso: [mot('t-x', 'x')],
}

test('aller-retour export → JSON → validation', () => {
  const s = construireSauvegarde(local, t2)
  const relu = JSON.parse(JSON.stringify(s))
  assert.deepEqual(validerSauvegarde(relu), [])
  assert.equal(relu.reponses[0].id, undefined, 'l’identifiant interne n’est pas exporté')
  assert.equal(relu.cartes.length, 2)
})

test('un fichier étranger ou abîmé est refusé', () => {
  assert.ok(validerSauvegarde({ cartes: [] }).length > 0)
  assert.ok(validerSauvegarde('texte').length > 0)
  const s = JSON.parse(JSON.stringify(construireSauvegarde(local)))
  s.reponses[0].note = 7
  assert.ok(validerSauvegarde(s).some((e) => e.includes('Réponse 1')))
  s.reponses[0].note = 3
  s.mots_perso[0].registre = 'argot'
  assert.ok(validerSauvegarde(s).some((e) => e.includes('registre')))
})

test('fusion : carte la plus récente, réponses sans doublon, mots importés prioritaires', () => {
  const importe: Contenu = {
    cartes: [noter('a', undefined, 1, t2), noter('b', undefined, 4, t1), noter('c', undefined, 3, t1)],
    reponses: [rep('a', t1), rep('a', t2)],
    mots_perso: [{ ...mot('t-x', 'x'), tags: ['importé'] }, mot('t-y', 'y')],
  }
  const r = fusionner(local, importe)
  const carte = (id: string) => r.cartes.find((c) => c.idMot === id)!
  assert.equal(carte('a').last_review, t2.toISOString(), 'a : la version importée est plus récente')
  assert.equal(carte('b').last_review, t2.toISOString(), 'b : la version locale est plus récente')
  assert.ok(carte('c'))
  assert.equal(r.reponses.length, 3)
  assert.deepEqual(r.mots_perso.find((m) => m.id === 't-x')!.tags, ['importé'])
  assert.equal(r.mots_perso.length, 2)
})

test('export d’un thème : format identique à data/, valide', () => {
  const mots = [mot('t-a', 'a'), mot('t-b', 'b'), mot('u-c', 'c', 'u')]
  const f = themeAvecModifications({ id: 't', titre_es: 'T', titre_fr: 'T' }, mots)
  assert.equal(f.entrees.length, 2)
  assert.ok(!('themeId' in f.entrees[0]) && !('origine' in f.entrees[0]))
  assert.deepEqual(validerTheme(f), [])
  assert.deepEqual(Object.keys(versEntree(mots[0])).sort(), Object.keys(f.entrees[0]).sort())
})

test('fusion des mots : la version perso remplace l’intégrée, les ajouts vont à la fin', () => {
  const integres = [mot('t-a', 'a'), mot('t-b', 'b')]
  const persos = [{ ...mot('t-b', 'b'), traductions: ['modifié'] }, mot('t-z', 'z')]
  const r = fusionnerMots(integres, persos)
  assert.deepEqual(r.map((m) => m.id), ['t-a', 't-b', 't-z'])
  assert.deepEqual(r[1].traductions, ['modifié'])
})

test('identifiant d’un nouveau mot : sans accents, unique', () => {
  assert.equal(nouvelId('casino', 'Lotería instantánea', new Set()), 'casino-loteria-instantanea')
  assert.equal(nouvelId('casino', 'ruleta', new Set(['casino-ruleta'])), 'casino-ruleta-2')
})

test('import : une carte incomplète ou une date illisible est refusée', () => {
  const s = JSON.parse(JSON.stringify(construireSauvegarde(local, t2)))
  delete s.cartes[0].difficulty
  s.reponses[0].date = 'hier'
  const erreurs = validerSauvegarde(s)
  assert.ok(erreurs.some((e) => e.startsWith('Carte 1')))
  assert.ok(erreurs.some((e) => e.startsWith('Réponse 1')))
})

test('import : un mode d’exercice inconnu est refusé', () => {
  const s = JSON.parse(JSON.stringify(construireSauvegarde(local, t2)))
  s.reponses[1].mode = 'dictee'
  assert.ok(validerSauvegarde(s).some((e) => e.startsWith('Réponse 2')))
})

test('import : un mot ajouté doit appartenir à un thème connu', () => {
  const s = JSON.parse(JSON.stringify(construireSauvegarde(local, t2)))
  assert.deepEqual(validerSauvegarde(s, ['t']), [])
  assert.ok(validerSauvegarde(s, ['loterias']).some((e) => e.includes('thème inconnu')))
})

test('import : la date de la sauvegarde est obligatoire', () => {
  const s = JSON.parse(JSON.stringify(construireSauvegarde(local, t2)))
  delete s.date
  assert.ok(validerSauvegarde(s).some((e) => e.includes('Date')))
})
