import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { trouverTrou } from '../src/revision/trous.ts'
import type { FichierTheme } from '../src/donnees/types.ts'

test('trouve le terme tel quel, sans tenir compte des majuscules', () => {
  const t = trouverTrou('El Gordo ha caído en Soria.', 'Gordo')
  assert.deepEqual(t, { avant: 'El ', forme: 'Gordo', apres: ' ha caído en Soria.' })
})

test('accepte une forme fléchie et les accents', () => {
  assert.equal(trouverTrou('Compró dos décimos.', 'décimo')?.forme, 'décimos')
  assert.equal(trouverTrou('Le ha tocado el premio.', 'tocar')?.forme, 'tocado')
  assert.equal(trouverTrou('Las ventas de raspaditas suben.', 'raspadita')?.forme, 'raspaditas')
})

test('termes de plusieurs mots', () => {
  assert.equal(trouverTrou('Ningún boleto acertó el pleno al quince.', 'pleno al quince')?.forme, 'pleno al quince')
})

test('ne coupe pas un mot plus long', () => {
  assert.equal(trouverTrou('Un rebote inesperado.', 'bote'), null)
})

test('la plupart des entrées du vocabulaire ont une phrase à trous', () => {
  const dossier = join(import.meta.dirname, '..', 'data')
  const entrees = readdirSync(dossier)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => (JSON.parse(readFileSync(join(dossier, f), 'utf8')) as FichierTheme).entrees)
  const sans = entrees.filter((e) => !e.exemples.some((x) => trouverTrou(x.es, e.terme)))
  console.log(`Entrées sans phrase à trous (${sans.length}/${entrees.length}) :`, sans.map((e) => e.id).join(', '))
  assert.ok(sans.length / entrees.length < 0.25)
})
