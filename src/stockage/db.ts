/**
 * Stockage de la progression dans IndexedDB, uniquement dans le navigateur du visiteur.
 * Magasins :
 *  - cartes     : état FSRS de chaque mot (clé : idMot)
 *  - reponses   : historique de toutes les réponses (pour la fiche, la série de jours, les stats)
 *  - mots_perso : mots ajoutés ou modifiés depuis l'interface
 */
import type { Mot } from '../donnees/types.ts'
import type { EtatCarte, Note } from '../revision/fsrs.ts'

export type Mode = 'flash-es-fr' | 'flash-fr-es' | 'qcm' | 'saisie' | 'trous'

export interface Reponse {
  id?: number
  idMot: string
  date: string
  mode: Mode
  note: Note
  /** Ce qui a été tapé ou choisi, quand il y a lieu. */
  saisie?: string
}

const NOM = 'loteries-espagnol'
const VERSION = 1
let connexion: Promise<IDBDatabase> | null = null

function ouvrir(): Promise<IDBDatabase> {
  connexion ??= new Promise((resoudre, rejeter) => {
    const req = indexedDB.open(NOM, VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('cartes')) db.createObjectStore('cartes', { keyPath: 'idMot' })
      if (!db.objectStoreNames.contains('reponses')) {
        const s = db.createObjectStore('reponses', { keyPath: 'id', autoIncrement: true })
        s.createIndex('idMot', 'idMot')
      }
      if (!db.objectStoreNames.contains('mots_perso')) db.createObjectStore('mots_perso', { keyPath: 'id' })
    }
    req.onsuccess = () => resoudre(req.result)
    req.onerror = () => rejeter(req.error)
  })
  return connexion
}

/** Transforme une requête IndexedDB en promesse. */
function attendre<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resoudre, rejeter) => {
    req.onsuccess = () => resoudre(req.result)
    req.onerror = () => rejeter(req.error)
  })
}

async function magasin(nom: string, mode: IDBTransactionMode = 'readonly'): Promise<IDBObjectStore> {
  return (await ouvrir()).transaction(nom, mode).objectStore(nom)
}

export async function lireCartes(): Promise<Map<string, EtatCarte>> {
  const toutes = await attendre<EtatCarte[]>((await magasin('cartes')).getAll())
  return new Map(toutes.map((c) => [c.idMot, c]))
}

export async function lireCarte(idMot: string): Promise<EtatCarte | undefined> {
  return attendre<EtatCarte | undefined>((await magasin('cartes')).get(idMot))
}

/** Enregistre la nouvelle carte et la réponse dans une seule transaction. */
export async function enregistrerReponse(carte: EtatCarte, reponse: Reponse): Promise<void> {
  const tx = (await ouvrir()).transaction(['cartes', 'reponses'], 'readwrite')
  tx.objectStore('cartes').put(carte)
  tx.objectStore('reponses').add(reponse)
  await new Promise<void>((resoudre, rejeter) => {
    tx.oncomplete = () => resoudre()
    tx.onerror = () => rejeter(tx.error)
  })
}

export async function reponsesDuMot(idMot: string): Promise<Reponse[]> {
  const index = (await magasin('reponses')).index('idMot')
  const liste = await attendre<Reponse[]>(index.getAll(idMot))
  return liste.sort((a, b) => b.date.localeCompare(a.date))
}

export async function toutesLesReponses(): Promise<Reponse[]> {
  return attendre<Reponse[]>((await magasin('reponses')).getAll())
}

// ---------- Mots ajoutés ou modifiés depuis l'interface ----------


export async function lireMotsPerso(): Promise<Mot[]> {
  return attendre<Mot[]>((await magasin('mots_perso')).getAll())
}

export async function ecrireMotPerso(m: Mot): Promise<void> {
  await attendre((await magasin('mots_perso', 'readwrite')).put(m))
}

export async function supprimerMotPerso(id: string): Promise<void> {
  await attendre((await magasin('mots_perso', 'readwrite')).delete(id))
}

// ---------- Sauvegarde complète (export / import) ----------

export interface Contenu {
  cartes: EtatCarte[]
  reponses: Reponse[]
  mots_perso: Mot[]
}

export async function toutLire(): Promise<Contenu> {
  const [cartes, reponses, mots_perso] = await Promise.all([
    lireCartes().then((m) => [...m.values()]),
    toutesLesReponses(),
    lireMotsPerso(),
  ])
  return { cartes, reponses, mots_perso }
}

/** Remplace tout le contenu de la base par celui donné, en une seule transaction. */
export async function toutRemplacer(c: Contenu): Promise<void> {
  const tx = (await ouvrir()).transaction(['cartes', 'reponses', 'mots_perso'], 'readwrite')
  const cartes = tx.objectStore('cartes')
  const reponses = tx.objectStore('reponses')
  const mots = tx.objectStore('mots_perso')
  cartes.clear()
  reponses.clear()
  mots.clear()
  for (const x of c.cartes) cartes.put(x)
  // Les identifiants des réponses sont renumérotés par la base.
  for (const { id: _id, ...r } of c.reponses) reponses.add(r)
  for (const m of c.mots_perso) mots.put(m)
  await new Promise<void>((resoudre, rejeter) => {
    tx.oncomplete = () => resoudre()
    tx.onerror = () => rejeter(tx.error)
  })
}
