import { Check } from 'lucide-react'
import { memeJour } from './semaineUtils'

function SemaineJours({ jours, jourSelectionne, aujourdhui, onSelect, sensAnimation = '' }) {
  const indexJourSelectionne = jours.findIndex((jour) =>
    memeJour(jour.date, jourSelectionne),
  )
  const Jour = onSelect ? 'button' : 'span'

  return (
    <span className={`jours-semaine ${sensAnimation}`}>
      <span className="jours-semaine__fonds" aria-hidden="true">
        {jours.map((jour, index) => (
          <span
            key={jour.date.toISOString()}
            className={`jour-semaine__fond ${
              memeJour(jour.date, aujourdhui) ? 'jour-semaine__fond--aujourdhui' : ''
            } ${index === indexJourSelectionne ? 'jour-semaine__fond--selectionne' : ''}`}
          />
        ))}
      </span>
      {indexJourSelectionne !== -1 && (
        <span
          className="jours-semaine__selection"
          style={{ left: `${((indexJourSelectionne + 0.5) / 7) * 100}%` }}
          aria-hidden="true"
        />
      )}
      {jours.map((jour) => {
        const estSelectionne = memeJour(jour.date, jourSelectionne)
        return (
          <Jour
            {...(onSelect ? {
              type: 'button',
              'aria-pressed': estSelectionne,
              'aria-label': `${jour.nom} ${jour.numero}, ${jour.aDesExercices ? 'au moins un exercice ajouté' : 'aucun exercice ajouté'}`,
              onClick: () => onSelect(jour.date),
            } : {})}
            className="jour-semaine"
            key={jour.date.toISOString()}
          >
            <span className="jour-semaine__nom">{jour.nom}</span>
            <strong
              className={`jour-semaine__numero ${
                estSelectionne ? 'jour-semaine__numero--selectionne' : ''
              }`}
            >
              {jour.numero}
            </strong>
            <span
              className={`jour-semaine__activite ${jour.aDesExercices ? 'jour-semaine__activite--complete' : ''}`}
              aria-hidden="true"
            >
              {jour.aDesExercices && <Check size={14} strokeWidth={3} />}
            </span>
          </Jour>
        )
      })}
    </span>
  )
}

export default SemaineJours
