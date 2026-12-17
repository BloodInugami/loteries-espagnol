import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comparer, normaliser } from '../src/revision/normaliser.ts'

test('normaliser retire accents, ñ, casse, espaces et ponctuation finale', () => {
  assert.equal(normaliser('  El  Décimo. '), 'el decimo')
  assert.equal(normaliser('Año'), 'ano')
  assert.equal(normaliser('¿Cuánto?'), 'cuanto')
})

test('réponse exacte, article facultatif', () => {
  assert.equal(comparer('décimo', ['décimo']).verdict, 'exact')
  assert.equal(comparer('el décimo', ['décimo']).verdict, 'exact')
  assert.equal(comparer('Décimo', ['el décimo']).verdict, 'exact')
})

test('accents ou ñ manquants : accepté mais signalé', () => {
  assert.deepEqual(comparer('decimo', ['décimo']), { verdict: 'accents', forme: 'décimo' })
  assert.equal(comparer('lotería instantanea', ['lotería instantánea']).verdict, 'accents')
  assert.equal(comparer('campana', ['campaña']).verdict, 'accents')
})

test('mauvaise réponse ou réponse vide', () => {
  assert.equal(comparer('billete', ['décimo']).verdict, 'faux')
  assert.equal(comparer('  ', ['décimo']).verdict, 'faux')
})

test('plusieurs traductions acceptées (FR)', () => {
  const r = comparer('cagnotte', ['jackpot', 'cagnotte'])
  assert.deepEqual(r, { verdict: 'exact', forme: 'cagnotte' })
  assert.equal(comparer('la cagnotte', ['cagnotte']).verdict, 'exact')
})
