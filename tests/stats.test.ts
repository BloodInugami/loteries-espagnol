import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculerStats, serieDeJours } from '../src/revision/stats.ts'
import { noter } from '../src/revision/fsrs.ts'
import type { Mot } from '../src/donnees/types.ts'

const maintenant = new Date('2026-12-17T15:00:00')
const d = (s: string) => new Date(s).toISOString()

test('série : jours consécutifs jusqu’à aujourd’hui', () => {
  assert.equal(serieDeJours([d('2026-12-17T09:00:00'), d('2026-12-16T22:00:00'), d('2026-12-15T08:00:00'), d('2026-12-13T08:00:00')], maintenant), 3)
})

test('série : encore valable si la dernière réponse date d’hier', () => {
  assert.equal(serieDeJours([d('2026-12-16T10:00:00'), d('2026-12-15T10:00:00')], maintenant), 2)
})

test('série : cassée après un jour sans réponse', () => {
  assert.equal(serieDeJours([d('2026-12-15T10:00:00')], maintenant), 0)
  assert.equal(serieDeJours([], maintenant), 0)
})

test('stats : vus, à revoir, par thème, réussite', () => {
  const mot = (id: string, themeId: string) => ({ id, themeId } as Mot)
  const mots = [mot('a', 't'), mot('b', 't'), mot('c', 'u')]
  const cartes = new Map([
    ['a', noter('a', undefined, 3, new Date('2026-12-17T10:00:00'))], // due dans 10 min : à revoir aujourd'hui
    ['zzz', noter('zzz', undefined, 3, new Date('2026-12-17T10:00:00'))], // mot qui n'existe plus : ignoré
  ])
  const reponses = [
    { idMot: 'a', date: d('2026-12-17T10:00:00'), mode: 'qcm' as const, note: 3 as const },
    { idMot: 'a', date: d('2026-12-17T10:05:00'), mode: 'qcm' as const, note: 1 as const },
  ]
  const s = calculerStats(mots, cartes, reponses, maintenant)
  assert.equal(s.vus, 1)
  assert.equal(s.aRevoir, 1)
  assert.equal(s.maitrises, 0)
  assert.equal(s.serie, 1)
  assert.equal(s.reussite, 0.5)
  assert.deepEqual(s.parTheme.get('t'), { total: 2, vus: 1, maitrises: 0 })
  assert.deepEqual(s.parTheme.get('u'), { total: 1, vus: 0, maitrises: 0 })
})
