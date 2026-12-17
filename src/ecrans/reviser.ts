/**
 * Séance de révision.
 * 1. Préparation : choix du mode d'exercice, filtres, quota de mots nouveaux.
 * 2. Séance : un exercice par mot, puis les quatre boutons de notation FSRS
 *    (la note proposée par l'exercice est mise en avant, mais on peut en choisir une autre).
 * 3. Bilan.
 */
import { h } from '../dom.ts'
import type { Mot } from '../donnees/types.ts'
import { flashEsFr, flashFrEs } from '../exercices/flashcard.ts'
import { qcm } from '../exercices/qcm.ts'
import { saisie } from '../exercices/saisie.ts'
import { trous } from '../exercices/trous.ts'
import { melanger, type Exercice, type Resultat } from '../exercices/commun.ts'
import { filtrer, lireFiltres } from '../filtres.ts'
import { tousLesMots } from '../mots.ts'
import { construireFile } from '../revision/file.ts'
import { apercu, delaiLisible, noter, NOTES, type EtatCarte, type Note } from '../revision/fsrs.ts'
import { enregistrerReponse, lireCartes } from '../stockage/db.ts'
import { panneauFiltres } from './panneau-filtres.ts'

const EXERCICES: Exercice[] = [flashEsFr, flashFrEs, qcm, saisie, trous]
type ModeSeance = Exercice['mode'] | 'melange'
const MODES: [ModeSeance, string][] = [
  ['melange', 'Mélange'],
  ...EXERCICES.map((e): [ModeSeance, string] => [e.mode, e.libelle]),
]

/** Un mot raté revient dans la même séance si FSRS le redemande dans moins de 20 minutes. */
const REVIENT_SI_MOINS_DE_MS = 20 * 60 * 1000

const lire = (cle: string, defaut: string) => localStorage.getItem(cle) ?? defaut

/** Choisit l'exercice pour un mot : celui du mode, ou un tirage parmi ceux qui sont possibles. */
function exercicePour(mode: ModeSeance, m: Mot, tous: Mot[]): Exercice {
  const possibles = EXERCICES.filter((e) => e.possible(m, tous))
  if (mode !== 'melange') {
    const voulu = EXERCICES.find((e) => e.mode === mode)!
    // Pas de phrase à trous possible pour ce mot : on se rabat sur la saisie.
    return voulu.possible(m, tous) ? voulu : saisie
  }
  return possibles[Math.floor(Math.random() * possibles.length)]
}

export async function reviser(): Promise<HTMLElement> {
  const ecran = h('main', { class: 'reviser' })
  const tous = tousLesMots()
  let cartes = await lireCartes()

  // ---------- 1. Préparation ----------
  const preparer = async () => {
    cartes = await lireCartes()
    const filtres = lireFiltres()
    let mode = lire('mode-seance', 'melange') as ModeSeance
    const nouveauxParJour = Number(lire('nouveaux-par-jour', '10'))
    const info = h('div', { class: 'info-seance' })
    const boutonsDepart = h('div', { class: 'actions' })

    const rafraichir = () => {
      const mots = filtrer(tous, filtres)
      const file = construireFile(mots, cartes, new Date(), Number(lire('nouveaux-par-jour', '10')))
      const total = file.aRevoir.length + file.nouveaux.length
      info.replaceChildren(
        h('p', {}, h('strong', {}, String(file.aRevoir.length)), ' à revoir · ', h('strong', {}, String(file.nouveaux.length)), ' nouveaux'),
        file.nouveaux.length === 0 && mots.some((m) => !cartes.has(m.id))
          ? h('p', { class: 'discret' }, `Quota de mots nouveaux atteint pour aujourd’hui (${file.nouveauxDuJour}).`)
          : '',
      )
      boutonsDepart.replaceChildren(
        h(
          'button',
          {
            class: 'bouton principal',
            disabled: total === 0,
            onclick: () => seance([...file.aRevoir, ...melanger(file.nouveaux)], mode),
          },
          total === 0 ? 'Rien à revoir pour l’instant 🎉' : `Commencer (${total} mot${total > 1 ? 's' : ''})`,
        ),
        h(
          'button',
          { class: 'bouton', disabled: mots.length === 0, onclick: () => seance(melanger(mots), mode) },
          `Révision libre : tous les mots filtrés (${mots.length})`,
        ),
      )
    }

    const choixMode = h('div', { class: 'choix-mode', role: 'group', 'aria-label': 'Mode d’exercice' })
    const dessinerModes = () =>
      choixMode.replaceChildren(
        ...MODES.map(([valeur, texte]) =>
          h(
            'button',
            {
              type: 'button',
              class: valeur === mode ? 'actif' : '',
              'aria-pressed': String(valeur === mode),
              onclick: () => {
                mode = valeur
                localStorage.setItem('mode-seance', mode)
                dessinerModes()
              },
            },
            texte,
          ),
        ),
      )
    dessinerModes()

    const quota = h(
      'label',
      { class: 'filtre' },
      'Nouveaux / jour',
      h(
        'select',
        {
          onchange: (e: Event) => {
            localStorage.setItem('nouveaux-par-jour', (e.target as HTMLSelectElement).value)
            rafraichir()
          },
        },
        [0, 5, 10, 15, 20, 30, 50].map((n) => h('option', { value: String(n), selected: n === nouveauxParJour }, String(n))),
      ),
    )

    rafraichir()
    ecran.replaceChildren(
      h('h1', {}, 'Réviser'),
      h('h2', {}, 'Exercice'),
      choixMode,
      panneauFiltres(filtres, rafraichir),
      quota,
      info,
      boutonsDepart,
      h(
        'p',
        { class: 'discret' },
        'La révision libre fait aussi avancer la révision espacée : chaque réponse compte.',
      ),
    )
  }

  // ---------- 2. Séance ----------
  const seance = (file: Mot[], mode: ModeSeance) => {
    let faits = 0
    const notes: Note[] = []
    const zone = h('div', { class: 'zone-carte' })
    const progression = h('p', { class: 'progression' })

    const suivant = () => {
      const m = file.shift()
      if (!m) return bilan(notes)
      progression.textContent = `${faits + 1} / ${faits + file.length + 1}`
      const exercice = exercicePour(mode, m, tous)
      const notation = h('div', { class: 'notation' })

      const fini = (r: Resultat) => {
        const etat: EtatCarte | undefined = cartes.get(m.id)
        const maintenant = new Date()
        const echeances = apercu(m.id, etat, maintenant)
        let deja = false
        const choisir = async (note: Note) => {
          if (deja) return
          deja = true
          document.removeEventListener('keydown', raccourcis)
          const nouvelle = noter(m.id, etat, note, maintenant)
          try {
            await enregistrerReponse(nouvelle, {
              idMot: m.id,
              date: maintenant.toISOString(),
              mode: exercice.mode,
              note,
              ...(r.saisie !== undefined ? { saisie: r.saisie } : {}),
            })
          } catch (e) {
            // Stockage plein ou bloqué (navigation privée) : on le dit au lieu de rester figé.
            console.error(e)
            notation.replaceChildren(
              h('p', { class: 'verdict faux' }, 'Impossible d’enregistrer la réponse dans ce navigateur (stockage plein ou bloqué).'),
            )
            return
          }
          cartes.set(m.id, nouvelle)
          notes.push(note)
          faits++
          if (new Date(nouvelle.due).getTime() - maintenant.getTime() < REVIENT_SI_MOINS_DE_MS) file.push(m)
          suivant()
        }
        // Raccourcis clavier 1 à 4 (pratique sur ordinateur), et Entrée = note proposée.
        const raccourcis = (e: KeyboardEvent) => {
          // Séance arrêtée ou écran quitté : le raccourci ne doit plus rien noter.
          if (!notation.isConnected) {
            document.removeEventListener('keydown', raccourcis)
            return
          }
          if (e.target instanceof HTMLInputElement && !e.target.disabled) return
          if (['1', '2', '3', '4'].includes(e.key)) choisir(Number(e.key) as Note)
          else if (e.key === 'Enter' && r.notePropose) {
            e.preventDefault()
            choisir(r.notePropose)
          }
        }
        // Le keydown qui a validé la réponse ne doit pas aussi choisir la note.
        setTimeout(() => document.addEventListener('keydown', raccourcis), 0)

        notation.replaceChildren(
          h('p', { class: 'consigne' }, r.notePropose ? 'Note proposée en surbrillance, à changer si besoin :' : 'Comment ça s’est passé ?'),
          h(
            'div',
            { class: 'boutons-notes' },
            NOTES.map(({ note, libelle }) =>
              h(
                'button',
                {
                  type: 'button',
                  class: `note note-${note}${r.notePropose === note ? ' suggeree' : ''}`,
                  onclick: () => choisir(note),
                },
                h('span', {}, libelle),
                h('small', {}, delaiLisible(maintenant, echeances[note])),
              ),
            ),
          ),
        )
        const suggeree = notation.querySelector<HTMLButtonElement>('.suggeree') ?? notation.querySelector<HTMLButtonElement>('.note-3')
        suggeree?.focus({ preventScroll: true })
      }

      zone.replaceChildren(
        h('p', { class: 'type-exercice' }, exercice.libelle),
        exercice.afficher(m, tous, fini),
        notation,
      )
      window.scrollTo(0, 0)
    }

    ecran.replaceChildren(
      h('div', { class: 'barre-seance' }, h('button', { class: 'lien', type: 'button', onclick: preparer }, '← Arrêter'), progression),
      zone,
    )
    suivant()
  }

  // ---------- 3. Bilan ----------
  const bilan = (notes: Note[]) => {
    const compte = (n: Note) => notes.filter((x) => x === n).length
    ecran.replaceChildren(
      h('h1', {}, 'Séance terminée'),
      h('p', {}, `${notes.length} réponse${notes.length > 1 ? 's' : ''}.`),
      h('ul', { class: 'bilan' }, NOTES.map(({ note, libelle }) => h('li', { class: `note-${note}` }, `${libelle} : ${compte(note)}`))),
      h('div', { class: 'actions' },
        h('button', { class: 'bouton principal', onclick: preparer }, 'Nouvelle séance'),
        h('a', { class: 'bouton', href: '#/' }, 'Accueil'),
      ),
    )
  }

  await preparer()
  return ecran
}
