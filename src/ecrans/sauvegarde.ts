/**
 * Sauvegarde et réglages :
 * - exporter / importer toute la progression (fichier JSON), pour la garder ou passer d'un appareil à l'autre ;
 * - exporter un thème avec ses ajouts et modifications, au format des fichiers data/ ;
 * - voix de prononciation ; remise à zéro.
 * Rien n'est envoyé sur internet : les fichiers sont créés et lus dans le navigateur.
 */
import { accentChoisi, choisirAccent, type Accent } from '../audio.ts'
import { themes } from '../donnees/charger.ts'
import { h } from '../dom.ts'
import { definirMotsPerso, statutPerso, tousLesMots } from '../mots.ts'
import { lireMotsPerso, toutLire, toutRemplacer } from '../stockage/db.ts'
import { construireSauvegarde, fusionner, themeAvecModifications, validerSauvegarde, type Sauvegarde } from '../stockage/export.ts'

/** Fait télécharger un objet sous forme de fichier JSON. */
function telecharger(nom: string, donnees: unknown): void {
  const blob = new Blob([JSON.stringify(donnees, null, 2) + '\n'], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const lien = h('a', { href: url, download: nom })
  document.body.append(lien)
  lien.click()
  lien.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const aujourdhui = () => new Date().toISOString().slice(0, 10)

/** « 1 mot suivi », « 3 mots suivis » */
const nb = (n: number, singulier: string, pluriel: string) => `${n} ${n > 1 ? pluriel : singulier}`

/** Résumé d'un contenu : mots suivis, réponses, mots ajoutés ou modifiés. */
const resume = (c: { cartes: unknown[]; reponses: unknown[]; mots_perso: unknown[] }) =>
  `${nb(c.cartes.length, 'mot suivi', 'mots suivis')}, ${nb(c.reponses.length, 'réponse', 'réponses')}, ` +
  `${nb(c.mots_perso.length, 'mot ajouté ou modifié', 'mots ajoutés ou modifiés')}`

/** Bouton qui demande un second clic avant d'agir (pas de boîte de dialogue). */
function boutonConfirme(texte: string, confirmation: string, action: () => Promise<void>, classe = 'bouton'): HTMLButtonElement {
  const b = h('button', { type: 'button', class: classe }, texte)
  b.addEventListener('click', async () => {
    if (!b.dataset.confirme) {
      b.dataset.confirme = '1'
      b.textContent = confirmation
      return
    }
    b.disabled = true
    await action()
  })
  return b
}

export async function sauvegarde(): Promise<HTMLElement> {
  const contenu = await toutLire()
  const message = h('div', { class: 'message', role: 'status' })
  const dire = (texte: string, type: 'ok' | 'erreur' = 'ok') =>
    message.replaceChildren(h('p', { class: type === 'ok' ? 'verdict juste' : 'verdict faux' }, texte))

  // ---------- Import ----------
  const zoneImport = h('div', {})
  const fichier = h('input', {
    type: 'file',
    accept: 'application/json,.json',
    'aria-label': 'Choisir un fichier de sauvegarde',
    onchange: async () => {
      zoneImport.replaceChildren()
      const f = fichier.files?.[0]
      if (!f) return
      let donnees: unknown
      try {
        donnees = JSON.parse(await f.text())
      } catch {
        return dire('Ce fichier n’est pas du JSON lisible.', 'erreur')
      }
      const problemes = validerSauvegarde(donnees, themes.map((t) => t.id))
      if (problemes.length) {
        message.replaceChildren(h('p', { class: 'verdict faux' }, 'Fichier refusé :'), h('ul', {}, problemes.map((p) => h('li', {}, p))))
        return
      }
      const s = donnees as Sauvegarde
      message.replaceChildren()
      const appliquer = async (mode: 'fusion' | 'remplacement') => {
        zoneImport.replaceChildren()
        try {
          const local = await toutLire()
          await toutRemplacer(mode === 'fusion' ? fusionner(local, s) : s)
          definirMotsPerso(await lireMotsPerso())
        } catch (e) {
          // La transaction est annulée en bloc : la progression locale reste intacte.
          console.error(e)
          return dire('L’import a échoué, ta progression n’a pas été modifiée.', 'erreur')
        }
        dire(mode === 'fusion' ? 'Sauvegarde fusionnée avec ta progression.' : 'Progression remplacée par la sauvegarde.')
      }
      zoneImport.replaceChildren(
        h(
          'p',
          {},
          `Sauvegarde du ${new Date(s.date).toLocaleString('fr-FR')} : ${resume(s)}.`,
        ),
        h(
          'div',
          { class: 'actions' },
          h('button', { type: 'button', class: 'bouton principal', onclick: () => appliquer('fusion') }, 'Fusionner avec ma progression'),
          boutonConfirme('Remplacer ma progression', 'Confirmer : tout remplacer', () => appliquer('remplacement'), 'bouton danger'),
        ),
        h('p', { class: 'discret' }, 'Fusionner garde, pour chaque mot, la révision la plus récente des deux côtés.'),
      )
    },
  })

  // ---------- Export d'un thème ----------
  const choixTheme = h(
    'select',
    { 'aria-label': 'Thème à exporter' },
    themes.map((t) => {
      const n = tousLesMots().filter((m) => m.themeId === t.id && statutPerso(m.id)).length
      return h('option', { value: t.id }, `${t.titre_es}${n ? ` (${n} ajout${n > 1 ? 's' : ''} ou modification${n > 1 ? 's' : ''})` : ''}`)
    }),
  )

  return h(
    'main',
    { class: 'sauvegarde' },
    h('h1', {}, 'Sauvegarde et réglages'),
    message,

    h('h2', {}, 'Ma progression'),
    h(
      'p',
      {},
      `${resume(contenu)}. `,
      'Tout est stocké dans ce navigateur uniquement.',
    ),
    h(
      'div',
      { class: 'actions' },
      h(
        'button',
        {
          type: 'button',
          class: 'bouton principal',
          onclick: async () => {
            telecharger(`vocabulario-juego-sauvegarde-${aujourdhui()}.json`, construireSauvegarde(await toutLire()))
            dire('Fichier de sauvegarde téléchargé.')
          },
        },
        'Exporter ma progression (JSON)',
      ),
    ),
    h('h3', {}, 'Importer une sauvegarde'),
    h('p', { class: 'discret' }, 'Pour retrouver ta progression sur un autre appareil ou un autre navigateur.'),
    fichier,
    zoneImport,

    h('h2', {}, 'Exporter un thème'),
    h(
      'p',
      { class: 'discret' },
      'Produit le fichier du thème avec tes ajouts et modifications, au format de data/. ',
      'Il peut remplacer le fichier du même nom dans le dépôt (voir le README).',
    ),
    h('div', { class: 'ligne' }, choixTheme,
      h(
        'button',
        {
          type: 'button',
          class: 'bouton',
          onclick: () => {
            const t = themes.find((x) => x.id === choixTheme.value)!
            telecharger(`${t.id}.json`, themeAvecModifications(t, tousLesMots()))
            dire(`Fichier ${t.id}.json téléchargé.`)
          },
        },
        'Exporter',
      ),
    ),

    h('h2', {}, 'Voix'),
    h(
      'label',
      { class: 'filtre' },
      'Accent',
      h(
        'select',
        { onchange: (e: Event) => choisirAccent((e.target as HTMLSelectElement).value as Accent) },
        h('option', { value: 'es-ES', selected: accentChoisi() === 'es-ES' }, 'Espagne (es-ES)'),
        h('option', { value: 'es-MX', selected: accentChoisi() === 'es-MX' }, 'Mexique (es-MX)'),
      ),
    ),
    h('p', { class: 'discret' }, 'Les voix disponibles dépendent de ton appareil.'),

    h('h2', {}, 'Remise à zéro'),
    h('p', { class: 'discret' }, 'Efface la progression et les mots ajoutés ou modifiés de ce navigateur. Exporte d’abord si tu veux les garder.'),
    boutonConfirme(
      'Tout effacer',
      'Confirmer : tout effacer',
      async () => {
        await toutRemplacer({ cartes: [], reponses: [], mots_perso: [] })
        definirMotsPerso([])
        dire('Progression effacée.')
      },
      'bouton danger',
    ),
  )
}
