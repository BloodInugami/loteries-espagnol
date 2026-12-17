/** Panneau de filtres (thème, variante, registre, pièges), partagé par la liste et la révision. */
import { themes } from '../donnees/charger.ts'
import { REGISTRES, VARIANTES_CONNUES } from '../donnees/types.ts'
import { h } from '../dom.ts'
import { enregistrerFiltres, type Filtres } from '../filtres.ts'
import { tousLesMots } from '../mots.ts'

export function panneauFiltres(filtres: Filtres, auChangement: (f: Filtres) => void): HTMLElement {
  const changer = (modif: Partial<Filtres>) => {
    Object.assign(filtres, modif)
    enregistrerFiltres(filtres)
    auChangement(filtres)
  }
  // Variantes réellement présentes dans le vocabulaire, ES et LATAM en tête.
  const presentes = new Set(tousLesMots().flatMap((m) => m.variantes))
  const variantes = ['ES', 'LATAM', ...[...presentes].filter((v) => v !== 'ES' && v !== 'LATAM').sort()]

  const choix = (
    etiquette: string,
    valeur: string | null,
    options: [string, string][],
    surChoix: (v: string | null) => void,
  ) =>
    h(
      'label',
      { class: 'filtre' },
      etiquette,
      h(
        'select',
        { onchange: (e: Event) => surChoix((e.target as HTMLSelectElement).value || null) },
        h('option', { value: '' }, 'Tous'),
        options.map(([v, texte]) => h('option', { value: v, selected: v === valeur }, texte)),
      ),
    )

  return h(
    'details',
    { class: 'filtres', open: Boolean(filtres.theme || filtres.variante || filtres.registre || filtres.piegesSeulement) },
    h('summary', {}, 'Filtres'),
    choix('Thème', filtres.theme, themes.map((t) => [t.id, t.titre_es]), (v) => changer({ theme: v })),
    choix(
      'Variante',
      filtres.variante,
      variantes.map((v) => [v, `${v} · ${VARIANTES_CONNUES[v] ?? v}`]),
      (v) => changer({ variante: v }),
    ),
    choix('Registre', filtres.registre, REGISTRES.map((r) => [r, r]), (v) =>
      changer({ registre: v as Filtres['registre'] }),
    ),
    h(
      'label',
      { class: 'filtre case' },
      h('input', {
        type: 'checkbox',
        checked: filtres.piegesSeulement,
        onchange: (e: Event) => changer({ piegesSeulement: (e.target as HTMLInputElement).checked }),
      }),
      'Seulement les pièges',
    ),
  )
}
