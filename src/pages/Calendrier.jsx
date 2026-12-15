import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import ExerciceCard from '../components/ExerciceCard'
import { trouverIcone } from '../components/exerciseIcons'
import { profileStorageKey } from '../storage'
import './Calendrier.css'

function Calendrier({ onAddExercise, exercicesPlanifies = [], profileId }) {
  const [dateActuelle, setDateActuelle] = useState(new Date())
  const [sensAnimation, setSensAnimation] = useState('')
  const [jourSelectionne, setJourSelectionne] = useState(new Date())
  const noteRef = useRef(null)
  const [notes, setNotes] = useState(() => {
    try {
      const cleProfil = profileStorageKey(profileId, 'notes-calendrier')
      const notesSauvegardees = JSON.parse(
        cleProfil ? localStorage.getItem(cleProfil) : null,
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
    const cleProfil = profileStorageKey(profileId, 'notes-calendrier')
    if (!cleProfil) return

    try {
      localStorage.setItem(
        cleProfil,
        JSON.stringify(notes),
      )
    } catch {
      console.warn('Impossible de sauvegarder les notes')
    }
  }, [notes, profileId])

  const cleDate = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate(),
    ).padStart(2, '0')}`

  const noteSelectionnee = notes[cleDate(jourSelectionne)] || ''

  function ajusterHauteurNote(textarea) {
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.max(115, textarea.scrollHeight)}px`
  }

  function rendreLigneActiveVisible(textarea) {
    if (!textarea) return

    const positionCurseur = textarea.selectionStart
    const lignesAvantCurseur =
      textarea.value.slice(0, positionCurseur).split('\n').length
    const hauteurLigne =
      Number.parseFloat(window.getComputedStyle(textarea).lineHeight) || 22
    const textareaRect = textarea.getBoundingClientRect()
    const paddingTop =
      Number.parseFloat(window.getComputedStyle(textarea).paddingTop) || 14
    const positionLigne =
      textareaRect.top +
      paddingTop +
      (lignesAvantCurseur - 1) * hauteurLigne

    const visualViewport = window.visualViewport
    const viewportTop = visualViewport?.offsetTop ?? 0
    const viewportHeight = visualViewport?.height ?? window.innerHeight
    const zoneVisibleHaut = viewportTop + 12
    const barreNavigation =
      document.querySelector('.barre-navigation')?.getBoundingClientRect()
    const zoneVisibleBas =
      Math.min(viewportTop + viewportHeight, barreNavigation?.top ?? viewportTop + viewportHeight) - 12

    const pageCalendrier = textarea.closest('.page-calendrier')
    if (!pageCalendrier) return

    if (positionLigne < zoneVisibleHaut) {
      pageCalendrier.scrollBy({
        top: positionLigne - zoneVisibleHaut,
        behavior: 'smooth',
      })
    } else if (positionLigne + hauteurLigne > zoneVisibleBas) {
      pageCalendrier.scrollBy({
        top: positionLigne + hauteurLigne - zoneVisibleBas,
        behavior: 'smooth',
      })
    }
  }

  useLayoutEffect(() => {
    ajusterHauteurNote(noteRef.current)
  }, [noteSelectionnee, jourSelectionne, exercicesPlanifies])

  useEffect(() => {
    const repositionnerLigneActive = () => {
      if (document.activeElement === noteRef.current) {
        window.requestAnimationFrame(() =>
          rendreLigneActiveVisible(noteRef.current),
        )
      }
    }

    window.visualViewport?.addEventListener('resize', repositionnerLigneActive)
    window.visualViewport?.addEventListener('scroll', repositionnerLigneActive)
    window.addEventListener('resize', repositionnerLigneActive)

    return () => {
      window.visualViewport?.removeEventListener('resize', repositionnerLigneActive)
      window.visualViewport?.removeEventListener('scroll', repositionnerLigneActive)
      window.removeEventListener('resize', repositionnerLigneActive)
    }
  }, [])

  const modifierNote = (valeur) => {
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

      <div
        className={`calendrier__fond ${
          noteSelectionnee.trim() ? '' : 'calendrier__fond--note-vide'
        }`}
      >
        <div className="calendrier__fond-contenu">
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
                const Icone = trouverIcone(
                  exercice.icone,
                  exercice.iconeNom,
                )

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
              onFocus={(event) =>
                window.requestAnimationFrame(() =>
                  rendreLigneActiveVisible(event.currentTarget),
                )
              }
              onClick={(event) =>
                rendreLigneActiveVisible(event.currentTarget)
              }
              onKeyUp={(event) =>
                rendreLigneActiveVisible(event.currentTarget)
              }
              onChange={(event) => {
                ajusterHauteurNote(event.currentTarget)
                modifierNote(event.target.value)
                window.requestAnimationFrame(() =>
                  rendreLigneActiveVisible(event.currentTarget),
                )
              }}
            />
          </section>
        </div>
      </div>
    </section>
  )
}

export default Calendrier