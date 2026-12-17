import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { distracteurs } from '../src/exercices/commun.ts'
import { normaliser } from '../src/revision/normaliser.ts'
import type { FichierTheme, Mot } from '../src/donnees/types.ts'

const f = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'data', 'loterias.json'), 'utf8')) as FichierTheme
const tous: Mot[] = f.entrees.map((e) => ({ ...e, themeId: f.theme.id, origine: 'integre' }))

test('trois distracteurs, jamais ambigus', () => {
  for (const m of tous) {
    for (let i = 0; i < 5; i++) {
      const d = distracteurs(m, tous)
      assert.equal(d.length, 3, m.id)
      for (const x of d) {
        assert.notEqual(x.id, m.id)
        assert.notEqual(normaliser(x.terme), normaliser(m.terme), `${m.id} / ${x.id}`)
      }
      assert.equal(new Set(d.map((x) => normaliser(x.terme))).size, 3)
    }
  }
})

test('les deux « quiniela » ne sont jamais proposées ensemble', () => {
  const es = tous.find((m) => m.id === 'loterias-quiniela-es')!
  for (let i = 0; i < 50; i++) assert.ok(!distracteurs(es, tous).some((x) => x.id === 'loterias-quiniela-ar'))
})
