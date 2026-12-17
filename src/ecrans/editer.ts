/**
 * Ajout et modification d'un mot. Tout est enregistré dans le navigateur (IndexedDB),
 * au même format que les fichiers data/ : on peut ensuite l'exporter pour l'ajouter au dépôt.
 * - #/ajouter          → nouveau mot
 * - #/editer/<id>      → modifier un mot (intégré ou personnel)
 */
import { themes } from '../donnees/charger.ts'
import { ARTICLES, CATEGORIES, CONFIANCES, GENRES, REGISTRES, STYLES, type Entree, type Mot } from '../donnees/types.ts'
import { validerTheme } from '../donnees/valider.ts'
import { h } from '../dom.ts'
import { definirMotsPerso, motIntegre, motParId, statutPerso, tousLesMots } from '../mots.ts'
import { nouvelId } from '../donnees/identifiant.ts'
import { aller } from '../routeur.ts'
import { ecrireMotPerso, lireMotsPerso, supprimerMotPerso } from '../stockage/db.ts'

const liste = (texte: string, separateur: RegExp) => texte.split(separateur).map((x) => x.trim()).filter(Boolean)

function champ(etiquette: string, controle: HTMLElement, aide?: string): HTMLElement {
  return h('label', { class: 'champ-formulaire' }, h('span', {}, etiquette), controle, aide ? h('small', {}, aide) : null)
}

function choix(nom: string, valeurs: readonly string[], actuelle: string | null, vide?: string): HTMLSelectElement {
  return h(
    'select',
    { name: nom },
    vide !== undefined ? h('option', { value: '' }, vide) : null,
    valeurs.map((v) => h('option', { value: v, selected: v === actuelle }, v)),
  )
}

export function editer([id]: string[]): HTMLElement {
  const existant = id ? motParId(id) : undefined
  if (id && !existant) return h('main', {}, h('p', {}, 'Mot introuvable.'), h('a', { href: '#/liste' }, '← Liste'))
  const m: Partial<Mot> = existant ?? { themeId: themes[0]?.id, confiance: 'a_verifier', exemples: [], variantes: ['ES'], registre: 'courant' }

  const f = {
    theme: choix('theme', themes.map((t) => t.id), m.themeId ?? null),
    terme: h('input', { type: 'text', name: 'terme', value: m.terme ?? '', required: true, lang: 'es' }),
    article: choix('article', ARTICLES, m.article ?? null, '(aucun)'),
    genre: choix('genre', GENRES, m.genre ?? null, '(aucun)'),
    categorie: choix('categorie', CATEGORIES, m.categorie ?? 'nom'),
    traductions: h('textarea', { name: 'traductions', rows: '2' }, (m.traductions ?? []).join('\n')),
    definition: h('textarea', { name: 'definition', rows: '3', lang: 'es' }, m.definition_es ?? ''),
    exemples: [0, 1].map((i) => {
      const x = m.exemples?.[i]
      return {
        es: h('textarea', { rows: '2', lang: 'es' }, x?.es ?? ''),
        fr: h('textarea', { rows: '2' }, x?.fr ?? ''),
        style: choix(`style${i}`, STYLES, x?.style ?? 'presse'),
      }
    }),
    variantes: h('input', { type: 'text', value: (m.variantes ?? []).join(', ') }),
    registre: choix('registre', REGISTRES, m.registre ?? 'courant'),
    tags: h('input', { type: 'text', value: (m.tags ?? []).join(', ') }),
    attention: h('textarea', { rows: '2' }, m.attention ?? ''),
    voir: h('input', { type: 'text', value: (m.voir ?? []).join(', ') }),
    confiance: choix('confiance', CONFIANCES, m.confiance ?? 'a_verifier'),
    source: h('input', { type: 'text', value: m.source ?? '' }),
  }
  // Le thème d'un mot existant ne change pas : son identifiant en dépend.
  if (existant) f.theme.disabled = true

  const erreurs = h('div', { class: 'erreurs', role: 'alert' })

  const enregistrer = async (e: Event) => {
    e.preventDefault()
    const themeId = f.theme.value
    const exemples = f.exemples
      .filter((x) => x.es.value.trim() || x.fr.value.trim())
      .map((x) => ({ es: x.es.value.trim(), fr: x.fr.value.trim(), style: x.style.value as Entree['exemples'][number]['style'] }))
    const entree: Entree = {
      id: existant?.id ?? nouvelId(themeId, f.terme.value, new Set(tousLesMots().map((x) => x.id))),
      terme: f.terme.value.trim(),
      article: (f.article.value || null) as Entree['article'],
      genre: (f.genre.value || null) as Entree['genre'],
      categorie: f.categorie.value as Entree['categorie'],
      traductions: liste(f.traductions.value, /\n/),
      definition_es: f.definition.value.trim(),
      exemples,
      variantes: liste(f.variantes.value.toUpperCase(), /[,\s]+/),
      registre: f.registre.value as Entree['registre'],
      tags: liste(f.tags.value, /,/),
      attention: f.attention.value.trim() || null,
      voir: liste(f.voir.value, /[,\s]+/),
      confiance: f.confiance.value as Entree['confiance'],
      source: f.source.value.trim() || null,
    }
    const problemes = validerTheme({ theme: { id: themeId, titre_es: '-', titre_fr: '-' }, entrees: [entree] }, 'mot').map((p) =>
      p.replace(/^mot › entrée 1( \([^)]*\))? : /, ''),
    )
    for (const v of entree.voir) if (!motParId(v)) problemes.push(`voir : « ${v} » n’existe pas`)
    if (problemes.length) {
      erreurs.replaceChildren(h('p', {}, 'À corriger :'), h('ul', {}, problemes.map((p) => h('li', {}, p))))
      erreurs.scrollIntoView({ block: 'center' })
      return
    }
    await ecrireMotPerso({ ...entree, themeId, origine: 'perso' })
    definirMotsPerso(await lireMotsPerso())
    aller(`/mot/${encodeURIComponent(entree.id)}`)
  }

  // Annuler ses modifications (mot intégré) ou supprimer (mot ajouté) : deux clics, sans boîte de dialogue.
  const statut = existant ? statutPerso(existant.id) : null
  const boutonRetrait =
    statut &&
    h(
      'button',
      {
        type: 'button',
        class: 'bouton danger',
        onclick: async (e: Event) => {
          const b = e.currentTarget as HTMLButtonElement
          if (!b.dataset.confirme) {
            b.dataset.confirme = '1'
            b.textContent = statut === 'ajoute' ? 'Confirmer la suppression' : 'Confirmer le retour à l’original'
            return
          }
          await supprimerMotPerso(existant!.id)
          definirMotsPerso(await lireMotsPerso())
          aller(statut === 'ajoute' ? '/liste' : `/mot/${encodeURIComponent(existant!.id)}`)
        },
      },
      statut === 'ajoute' ? 'Supprimer ce mot' : 'Revenir à la version d’origine',
    )

  return h(
    'main',
    { class: 'editer' },
    h('a', { class: 'retour', href: existant ? `#/mot/${encodeURIComponent(existant.id)}` : '#/liste' }, '← Retour'),
    h('h1', {}, existant ? 'Modifier le mot' : 'Ajouter un mot'),
    h(
      'p',
      { class: 'discret' },
      existant && motIntegre(existant.id)
        ? 'Les modifications restent dans ce navigateur. Pour les publier sur le site, exporte le thème depuis « Sauvegarde ».'
        : 'Le mot reste dans ce navigateur. Pour le publier sur le site, exporte le thème depuis « Sauvegarde ».',
    ),
    h(
      'form',
      { onsubmit: enregistrer, novalidate: true },
      champ('Thème', f.theme),
      champ('Terme espagnol', f.terme, 'Sans article : « décimo », pas « el décimo ».'),
      h('div', { class: 'deux-colonnes' }, champ('Article', f.article), champ('Genre', f.genre)),
      champ('Catégorie', f.categorie),
      champ('Traductions françaises', f.traductions, 'Une par ligne.'),
      champ('Définition en espagnol', f.definition),
      f.exemples.map((x, i) =>
        h(
          'fieldset',
          {},
          h('legend', {}, `Exemple ${i + 1}${i === 1 ? ' (facultatif)' : ''}`),
          champ('Phrase en espagnol', x.es),
          champ('Traduction', x.fr),
          champ('Style', x.style),
        ),
      ),
      champ('Variantes', f.variantes, 'Codes séparés par des virgules : ES, LATAM, AR, MX…'),
      champ('Registre', f.registre),
      champ('Tags', f.tags, 'Séparés par des virgules.'),
      champ('Attention (piège)', f.attention, 'Faux ami, sens qui change selon le pays… Laisser vide sinon.'),
      champ('Voir aussi', f.voir, 'Identifiants d’autres mots, séparés par des virgules.'),
      champ('Fiabilité', f.confiance),
      champ('Source', f.source, 'Ce qui a réellement été consulté (URL, ouvrage).'),
      erreurs,
      h('div', { class: 'actions' }, h('button', { class: 'bouton principal', type: 'submit' }, 'Enregistrer'), boutonRetrait),
    ),
  )
}
