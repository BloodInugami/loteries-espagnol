/** Fiche détaillée d'un mot : toutes les informations du JSON. */
import { themeDe } from '../donnees/charger.ts'
import { VARIANTES_CONNUES } from '../donnees/types.ts'
import { h } from '../dom.ts'
import { motParId, statutPerso } from '../mots.ts'
import { badges, boutonAudio, genreLisible, termeComplet } from '../presentation.ts'
import { delaiLisible, NOTES } from '../revision/fsrs.ts'
import { lireCarte, reponsesDuMot, type Mode } from '../stockage/db.ts'

const MODES: Record<Mode, string> = {
  'flash-es-fr': 'Flashcard ES → FR',
  'flash-fr-es': 'Flashcard FR → ES',
  qcm: 'QCM',
  saisie: 'Saisie',
  trous: 'Phrase à trous',
}
const dateCourte = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Bloc « Ma progression » : état FSRS et dernières réponses. */
async function progression(idMot: string): Promise<HTMLElement> {
  const [carte, reponses] = await Promise.all([lireCarte(idMot), reponsesDuMot(idMot)])
  if (!carte) return h('p', { class: 'discret' }, 'Pas encore révisé.')
  const maintenant = new Date()
  const due = new Date(carte.due)
  return h(
    'div',
    {},
    h(
      'p',
      {},
      due <= maintenant ? 'À revoir maintenant' : `Prochaine révision dans ${delaiLisible(maintenant, due)} (${dateCourte(carte.due)})`,
      ` · ${carte.reps} révision${carte.reps > 1 ? 's' : ''}, ${carte.lapses} oubli${carte.lapses > 1 ? 's' : ''}`,
    ),
    h(
      'ul',
      { class: 'historique' },
      reponses.slice(0, 10).map((r) =>
        h(
          'li',
          {},
          h('span', { class: `pastille note-${r.note}` }, NOTES[r.note - 1].libelle),
          ` ${dateCourte(r.date)} · ${MODES[r.mode]}`,
          r.saisie !== undefined ? h('span', { class: 'saisie' }, ` · « ${r.saisie || '—'} »`) : null,
        ),
      ),
    ),
  )
}

/** Transforme les URL d'une source en liens cliquables. */
function sourceAvecLiens(source: string): (string | HTMLElement)[] {
  return source
    .split(/(https?:\/\/\S+)/)
    .map((morceau) =>
      /^https?:\/\//.test(morceau)
        ? h('a', { href: morceau, target: '_blank', rel: 'noopener noreferrer' }, morceau)
        : morceau,
    )
}

export async function fiche([id]: string[]): Promise<HTMLElement> {
  const m = motParId(id)
  if (!m) return h('main', {}, h('p', {}, 'Mot introuvable.'), h('a', { href: '#/liste' }, '← Retour à la liste'))
  const theme = themeDe(m.themeId)

  return h(
    'main',
    { class: 'fiche' },
    h(
      'div',
      { class: 'barre-fiche' },
      h('a', { class: 'retour', href: '#/liste' }, '← Liste'),
      h('a', { class: 'bouton-petit', href: `#/editer/${encodeURIComponent(m.id)}` }, '✏️ Modifier'),
    ),
    statutPerso(m.id) &&
      h('p', { class: 'badge-perso' }, statutPerso(m.id) === 'ajoute' ? 'Mot ajouté par toi' : 'Version modifiée par toi'),
    h('h1', {}, termeComplet(m), ' ', boutonAudio(termeComplet(m))),
    h('p', { class: 'nature' }, `${genreLisible(m)} · ${theme?.titre_es ?? m.themeId}`),
    badges(m),
    h('h2', {}, 'Traduction'),
    h('p', { class: 'traduction' }, m.traductions.join(' ; ')),
    h('h2', {}, 'Définition'),
    h('p', { lang: 'es' }, m.definition_es, ' ', boutonAudio(m.definition_es)),
    m.attention && h('div', { class: 'attention' }, h('strong', {}, '⚠ Attention : '), m.attention),
    h('h2', {}, m.exemples.length > 1 ? 'Exemples' : 'Exemple'),
    m.exemples.map((x) =>
      h(
        'blockquote',
        { class: 'exemple' },
        h('p', { lang: 'es' }, x.es, ' ', boutonAudio(x.es)),
        h('p', { class: 'fr' }, x.fr),
        h('small', {}, x.style === 'presse' ? 'style presse' : 'style réglementaire'),
      ),
    ),
    h('h2', {}, 'Usage'),
    h(
      'dl',
      {},
      h('dt', {}, 'Variante'),
      h('dd', {}, m.variantes.map((v) => `${v} (${VARIANTES_CONNUES[v] ?? v})`).join(', ')),
      h('dt', {}, 'Registre'),
      h('dd', {}, m.registre),
      m.tags.length > 0 && h('dt', {}, 'Tags'),
      m.tags.length > 0 && h('dd', {}, m.tags.join(', ')),
      h('dt', {}, 'Fiabilité'),
      h('dd', {}, m.confiance === 'verifie' ? 'vérifié' : 'à vérifier : sens ou usage à confirmer'),
      m.source && h('dt', {}, 'Source'),
      m.source && h('dd', { class: 'source' }, sourceAvecLiens(m.source)),
    ),
    m.voir.length > 0 && h('h2', {}, 'Voir aussi'),
    m.voir.length > 0 &&
      h(
        'ul',
        { class: 'voir' },
        m.voir.map((v) => {
          const lie = motParId(v)
          return h('li', {}, h('a', { href: `#/mot/${encodeURIComponent(v)}` }, lie ? `${termeComplet(lie)} (${lie.variantes.join(', ')})` : v))
        }),
      ),
    h('h2', {}, 'Ma progression'),
    await progression(m.id),
  )
}
