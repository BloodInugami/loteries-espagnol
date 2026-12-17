/**
 * Valide tous les fichiers de data/*.json. Tourne dans la CI : un fichier invalide bloque le déploiement.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validerRenvois, validerTheme } from '../src/donnees/valider.ts'
import type { FichierTheme } from '../src/donnees/types.ts'

const dossier = join(import.meta.dirname, '..', 'data')
const noms = readdirSync(dossier).filter((f) => f.endsWith('.json'))
const fichiers = noms.map((n) => ({ nom: n, contenu: JSON.parse(readFileSync(join(dossier, n), 'utf8')) as FichierTheme }))

test('au moins un fichier de vocabulaire', () => {
  assert.ok(noms.length > 0)
})

for (const { nom, contenu } of fichiers) {
  test(`${nom} respecte le format`, () => {
    assert.deepEqual(validerTheme(contenu, nom), [])
  })
  test(`${nom} : l'id du thème correspond au nom du fichier`, () => {
    assert.equal(contenu.theme.id + '.json', nom)
  })
  test(`${nom} : les identifiants commencent par le thème`, () => {
    for (const e of contenu.entrees) assert.ok(e.id.startsWith(contenu.theme.id + '-'), e.id)
  })
}

test('les renvois « voir » existent et les identifiants sont uniques entre thèmes', () => {
  assert.deepEqual(validerRenvois(fichiers.map((f) => f.contenu)), [])
})

test('le validateur repère les erreurs', () => {
  const erreurs = validerTheme({ theme: { id: 'x', titre_es: 'X', titre_fr: 'X' }, entrees: [{ id: 'Mauvais ID' }] })
  assert.ok(erreurs.length > 3)
})
