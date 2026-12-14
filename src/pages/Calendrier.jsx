import { useEffect, useRef, useState } from 'react'
import ExerciceCard from '../components/ExerciceCard'
import { iconesDisponibles } from '../components/exerciseIcons'
import './Calendrier.css'

function Calendrier({ onAddExercise, exercicesPlanifies = [] }) {
  const [dateActuelle, setDateActuelle] = useState(new Date())
  const [sensAnimation, setSensAnimation] = useState('')
  const [jourSelectionne, setJourSelectionne] = useState(new Date())
  const noteRef = useRef(null)
  const [notes, setNotes] = useState(() => {
    try {
      const notesSauvegardees = JSON.parse(
        localStorage.getItem('cavalog-notes-calendrier'),
      )
      return (
        notesSauvegardees &&
        typeof notesSauvegardees === 'object' &&
        !Array.isArray(notesSauvegardees)
          ? notesSauvegardees
          : {}
      )
    } catch {
      return {}
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(
        'cavalog-notes-calendrier',
        JSON.stringify(notes),
      )
    } catch {
      console.warn('Impossible de sauvegarder les notes')
    }
  }, [notes])

  const cleDate = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate(),
    ).padStart(2, '0')}`

  const noteSelectionnee = notes[cleDate(jourSelectionne)] || ''

  useEffect(() => {
    const zoneNote = noteRef.current
    if (!zoneNote) return

    zoneNote.style.height = '150px'
    zoneNote.style.height = `${Math.max(150, zoneNote.scrollHeight)}px`
  }, [noteSelectionnee, jourSelectionne])

  const modifierNote = (valeur) => {
    const zoneNote = noteRef.current
    if (zoneNote) {
      zoneNote.style.height = '150px'
      zoneNote.style.height = `${Math.max(150, zoneNote.scrollHeight)}px`
    }

    setNotes((notesActuelles) => ({
      ...notesActuelles,
      [cleDate(jourSelectionne)]: valeur,
    }))
  }

  // Vérifier si deux dates correspondent au même jour
  const memeJour = (date1, date2) => {
    return (
      date1.getDate() === date2.getDate() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getFullYear() === date2.getFullYear()
    )
  }

// Récupérer les exercices prévus pour le jour sélectionné
const exercicesDuJour = exercicesPlanifies.filter((exercice) => {
  const dateExercice = new Date(exercice.date)

  return memeJour(dateExercice, jourSelectionne)
})

  // Trouver le lundi de la semaine
  const getDebutSemaine = (date) => {
    const debut = new Date(date)
    const jour = debut.getDay()

    debut.setDate(debut.getDate() - (jour === 0 ? 6 : jour - 1))
    debut.setHours(0, 0, 0, 0)

    return debut
  }

  const debutSemaine = getDebutSemaine(dateActuelle)

  const finSemaine = new Date(debutSemaine)
  finSemaine.setDate(finSemaine.getDate() + 6)

  const joursSemaine = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(debutSemaine)
    date.setDate(date.getDate() + index)

    return {
      date,
      nom: new Intl.DateTimeFormat('fr-FR', {
        weekday: 'short',
      })
        .format(date)
        .replace('.', ''),
      numero: date.getDate(),
    }
  })

  // Formater les dates
  const formatDate = (date) => {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
    }).format(date)
  }

  // Changer de semaine
  const changerSemaine = (decalage) => {
    setSensAnimation(
      decalage < 0 ? 'slide-gauche-droite' : 'slide-droite-gauche',
    )

    const nouvelleDate = new Date(dateActuelle)
    nouvelleDate.setDate(nouvelleDate.getDate() + decalage * 7)
    setDateActuelle(nouvelleDate)
  }

  return (
    <section className="page-slide page-calendrier">
      <div className="barre-semaine">
        <button
          className="barre-semaine__fleche barre-semaine__fleche--gauche"
          onClick={() => changerSemaine(-1)}
        >
          <img src="/icons/arrow-right.svg" alt="Semaine précédente" />
        </button>

        <div className="barre-semaine__dates">
          <span>Semaine du</span>

          <strong
            key={dateActuelle.getTime()}
            className={sensAnimation}
          >
            {debutSemaine.getMonth() === finSemaine.getMonth()
              ? `${debutSemaine.getDate()} au ${formatDate(finSemaine)}`
              : `${formatDate(debutSemaine)} au ${formatDate(finSemaine)}`}
          </strong>
        </div>

        <button
          className="barre-semaine__fleche barre-semaine__fleche--droite"
          onClick={() => changerSemaine(1)}
        >
          <img src="/icons/arrow-right.svg" alt="Semaine suivante" />
        </button>
      </div>

      <div
        key={dateActuelle.getTime()}
        className={`jours-semaine ${sensAnimation}`}
      >
        {joursSemaine.map((jour) => {
          const estAujourdHui = memeJour(jour.date, new Date())
          const estSelectionne = memeJour(jour.date, jourSelectionne)

          return (
            <button
              type="button"
              className={`jour-semaine ${
                estAujourdHui ? 'jour-semaine--aujourdhui' : ''
              }`}
              key={jour.date.toISOString()}
              onClick={() => setJourSelectionne(jour.date)}
            >
              <span className="jour-semaine__nom">{jour.nom}</span>

              <strong
                className={`jour-semaine__numero ${
                  estSelectionne ? 'jour-semaine__numero--selectionne' : ''
                }`}
              >
                {jour.numero}
              </strong>
            </button>
          )
        })}
      </div>

      {exercicesDuJour.length === 0 && (
        <button
          type="button"
          className="calendrier__ajouter"
          onClick={() => onAddExercise?.(jourSelectionne)}
        >
          <div className="calendrier__ajouter-icone">
            <span>+</span>
          </div>

          <div className="calendrier__ajouter-infos">
            <h3>Ajouter un exercice</h3>
          </div>
        </button>
      )}



      <div className="calendrier__fond">
        <div className="calendrier__fond-contenu">
          {exercicesDuJour.length > 0 && (
            <>
              <p className="calendrier__nombre-exercices">
                {exercicesDuJour.length}{' '}
                {exercicesDuJour.length === 1 ? 'Exercice' : 'Exercices'}
              </p>
              <button
                type="button"
                className="calendrier__ajouter-suite"
                aria-label="Ajouter un autre exercice"
                onClick={() => onAddExercise?.(jourSelectionne)}
              >
                <span aria-hidden="true">+</span>
              </button>
            </>
          )}

          {exercicesDuJour.length > 0 && (
            <div className="calendrier__exercices">
              {exercicesDuJour.map((exercice) => {
                const Icone =
                  exercice.icone ??
                  iconesDisponibles[exercice.iconeNom]

                return (
                  <div
                    className="calendrier__exercice"
                    key={exercice.id}
                  >
                    <ExerciceCard
                      titre={exercice.titre}
                      categorie={exercice.categorie}
                      icone={Icone}
                      iconeNom={exercice.iconeNom}
                      visible={true}
                    />
                  </div>
                )
              })}
            </div>
          )}

          <section className="calendrier__note">
            <h3>Note</h3>
            <textarea
              ref={noteRef}
              aria-label="Note du jour"
              placeholder="Écris ta note..."
              value={noteSelectionnee}
              onChange={(event) => modifierNote(event.target.value)}
            />
          </section>
        </div>
      </div>
    </section>
  )
}

export default Calendrier