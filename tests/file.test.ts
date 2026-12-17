import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aRevoirAujourdhui, construireFile } from '../src/revision/file.ts'
import { noter, type EtatCarte } from '../src/revision/fsrs.ts'
import type { Mot } from '../src/donnees/types.ts'

const mot = (id: string): Mot => ({
  id, terme: id, article: null, genre: null, categorie: 'verbe', traductions: [id], definition_es: id,
  exemples: [{ es: id, fr: id, style: 'presse' }], variantes: ['ES'], registre: 'courant', tags: [],
  attention: null, voir: [], confiance: 'verifie', source: null, themeId: 't', origine: 'integre',
})
const maintenant = new Date('2026-12-17T12:00:00')
const hier = new Date('2026-12-16T09:00:00')

function carte(id: string, due: Date, premiere = hier): EtatCarte {
  return { ...noter(id, undefined, 3, premiere), due: due.toISOString() }
}

test('les mots en retard passent en premier, du plus ancien au plus récent', () => {
  const mots = ['a', 'b', 'c', 'd'].map(mot)
  const cartes = new Map([
    ['a', carte('a', new Date('2026-12-17T08:00:00'))],
    ['b', carte('b', new Date('2026-12-15T08:00:00'))],
    ['c', carte('c', new Date('2026-12-20T08:00:00'))], // pas encore dû
  ])
  const f = construireFile(mots, cartes, maintenant, 10)
  assert.deepEqual(f.aRevoir.map((m) => m.id), ['b', 'a'])
  assert.deepEqual(f.nouveaux.map((m) => m.id), ['d'])
})

test('le quota de mots nouveaux tient compte de ceux déjà commencés aujourd’hui', () => {
  const mots = ['a', 'b', 'c', 'd', 'e'].map(mot)
  const cartes = new Map([
    ['a', carte('a', new Date('2026-12-18T08:00:00'), new Date('2026-12-17T09:00:00'))],
    ['b', carte('b', new Date('2026-12-18T08:00:00'), new Date('2026-12-17T10:00:00'))],
  ])
  const f = construireFile(mots, cartes, maintenant, 3)
  assert.equal(f.nouveauxDuJour, 2)
  assert.deepEqual(f.nouveaux.map((m) => m.id), ['c'])
  assert.equal(construireFile(mots, cartes, maintenant, 0).nouveaux.length, 0)
})

test('à revoir aujourd’hui : tout ce qui est dû avant minuit', () => {
  const cartes = [
    carte('a', new Date('2026-12-17T08:00:00')),
    carte('b', new Date('2026-12-17T23:30:00')),
    carte('c', new Date('2026-12-18T00:30:00')),
  ]
  assert.equal(aRevoirAujourdhui(cartes, maintenant), 2)
})
