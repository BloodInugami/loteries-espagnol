/** Statistiques : mots vus, maîtrisés, à revoir aujourd'hui, série de jours, progression par thème. */
import { themes } from '../donnees/charger.ts'
import { h } from '../dom.ts'
import { tousLesMots } from '../mots.ts'
import { calculerStats } from '../revision/stats.ts'
import { lireCartes, toutesLesReponses } from '../stockage/db.ts'

function tuile(valeur: string, libelle: string): HTMLElement {
  return h('div', { class: 'tuile' }, h('strong', {}, valeur), h('span', {}, libelle))
}

/** Barre de progression à deux niveaux : vus (clair) et maîtrisés (plein). */
function barre(vus: number, maitrises: number, total: number): HTMLElement {
  const pct = (n: number) => `${total ? Math.round((n / total) * 100) : 0}%`
  return h(
    'div',
    { class: 'barre', role: 'img', 'aria-label': `${vus} vus et ${maitrises} maîtrisés sur ${total}` },
    h('span', { class: 'vus', style: `width:${pct(vus)}` }),
    h('span', { class: 'maitrises', style: `width:${pct(maitrises)}` }),
  )
}

export async function stats(): Promise<HTMLElement> {
  const mots = tousLesMots()
  const [cartes, reponses] = await Promise.all([lireCartes(), toutesLesReponses()])
  const s = calculerStats(mots, cartes, reponses, new Date())

  return h(
    'main',
    { class: 'stats' },
    h('h1', {}, 'Statistiques'),
    h(
      'div',
      { class: 'tuiles' },
      tuile(`${s.vus}`, `mots vus sur ${mots.length}`),
      tuile(`${s.maitrises}`, 'maîtrisés'),
      tuile(`${s.aRevoir}`, 'à revoir aujourd’hui'),
      tuile(`${s.serie}`, s.serie > 1 ? 'jours de suite' : 'jour de suite'),
    ),
    h(
      'p',
      { class: 'discret' },
      s.reussite === null
        ? 'Aucune réponse pour l’instant.'
        : `${s.reponses} réponses, dont ${Math.round(s.reussite * 100)} % notées « bien » ou « facile ».`,
    ),
    h('p', { class: 'discret' }, 'Un mot est « maîtrisé » quand la révision espacée estime qu’il tient au moins 21 jours en mémoire.'),
    h('h2', {}, 'Par thème'),
    h(
      'ul',
      { class: 'stats-themes' },
      themes.map((t) => {
        const x = s.parTheme.get(t.id) ?? { total: 0, vus: 0, maitrises: 0 }
        return h(
          'li',
          {},
          h('a', { href: `#/liste/${t.id}` }, t.titre_es),
          h('span', { class: 'discret' }, ` ${x.vus} vus · ${x.maitrises} maîtrisés · ${x.total} mots`),
          barre(x.vus, x.maitrises, x.total),
        )
      }),
    ),
    h('p', { class: 'legende' }, h('span', { class: 'pastille-vus' }), ' vus  ', h('span', { class: 'pastille-maitrises' }), ' maîtrisés'),
  )
}
