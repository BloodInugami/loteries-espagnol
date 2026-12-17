import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apercu, delaiLisible, estMaitrise, noter } from '../src/revision/fsrs.ts'

const t0 = new Date('2026-12-17T10:00:00Z')

test('un mot nouveau noté « à revoir » revient dans quelques minutes', () => {
  const c = noter('x', undefined, 1, t0)
  const minutes = (new Date(c.due).getTime() - t0.getTime()) / 60000
  assert.ok(minutes > 0 && minutes <= 10, `${minutes} min`)
  assert.equal(c.reps, 1)
  assert.equal(c.premiere, t0.toISOString())
})

test('plus la note est haute, plus l’échéance est lointaine', () => {
  const a = apercu('x', undefined, t0)
  assert.ok(a[1] <= a[2] && a[2] <= a[3] && a[3] < a[4])
})

test('des « bien » successifs allongent les intervalles', () => {
  let c = noter('x', undefined, 3, t0)
  let date = new Date(c.due)
  const intervalles: number[] = []
  for (let i = 0; i < 4; i++) {
    const suivant = noter('x', c, 3, date)
    intervalles.push(new Date(suivant.due).getTime() - date.getTime())
    c = suivant
    date = new Date(c.due)
  }
  for (let i = 1; i < intervalles.length; i++) assert.ok(intervalles[i] > intervalles[i - 1])
  assert.equal(c.premiere, t0.toISOString(), 'la date de première réponse ne bouge pas')
})

test('un oubli après plusieurs réussites compte comme « lapse » et raccourcit l’échéance', () => {
  let c = noter('x', undefined, 4, t0)
  for (let i = 0; i < 3; i++) c = noter('x', c, 3, new Date(c.due))
  const quand = new Date(c.due)
  const oubli = noter('x', c, 1, quand)
  assert.equal(oubli.lapses, c.lapses + 1)
  assert.ok(new Date(oubli.due).getTime() - quand.getTime() < 24 * 3600 * 1000)
})

test('maîtrisé : en révision avec une stabilité d’au moins 21 jours', () => {
  let c = noter('x', undefined, 4, t0)
  for (let i = 0; i < 8 && !estMaitrise(c); i++) c = noter('x', c, 4, new Date(c.due))
  assert.ok(estMaitrise(c))
  assert.ok(!estMaitrise(noter('y', undefined, 3, t0)))
})

test('délais lisibles', () => {
  const plus = (ms: number) => new Date(t0.getTime() + ms)
  assert.equal(delaiLisible(t0, plus(10 * 60e3)), '10 min')
  assert.equal(delaiLisible(t0, plus(3 * 3600e3)), '3 h')
  assert.equal(delaiLisible(t0, plus(4 * 86400e3)), '4 j')
  assert.equal(delaiLisible(t0, plus(60 * 86400e3)), '2 mois')
})
