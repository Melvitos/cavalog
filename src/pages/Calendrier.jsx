import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import ExerciceCard from '../components/ExerciceCard'
import MediasCalendrier from './MediasCalendrier'
import { trouverIcone } from '../components/exerciseIcons'
import { profileStorageKey } from '../storage'
import './Calendrier.css'

function Calendrier({
  onAddExercise,
  onRemoveExercise,
  onOpenExercise,
  exercicesPlanifies = [],
  mesExercices = [],
  profileId,
}) {
  const [dateActuelle, setDateActuelle] = useState(new Date())
  const [sensAnimation, setSensAnimation] = useState('')
  const [jourSelectionne, setJourSelectionne] = useState(new Date())
  const [exerciceOuvert, setExerciceOuvert] = useState(null)
  const [glissement, setGlissement] = useState(null)
  const glissementRef = useRef(null)
  const ignorerClicRef = useRef(false)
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
    const pageCalendrier = textarea.closest('.page-calendrier')
    const positionDefilement = pageCalendrier?.scrollTop
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.max(115, textarea.scrollHeight)}px`
    if (pageCalendrier) pageCalendrier.scrollTop = positionDefilement
  }

  useLayoutEffect(() => {
    ajusterHauteurNote(noteRef.current)
  }, [noteSelectionnee, jourSelectionne, exercicesPlanifies])

  useEffect(() => {
    if (!exerciceOuvert) return

    const fermer = (event) => {
      if (!event.target.closest('.calendrier__supprimer')) {
        setExerciceOuvert(null)
      }
    }
    const fermerAuClavier = (event) => {
      if (event.key === 'Escape') setExerciceOuvert(null)
    }

    document.addEventListener('pointerdown', fermer)
    document.addEventListener('keydown', fermerAuClavier)
    return () => {
      document.removeEventListener('pointerdown', fermer)
      document.removeEventListener('keydown', fermerAuClavier)
    }
  }, [exerciceOuvert])

  function commencerGlissement(event, exercice) {
    if (!event.isPrimary || event.button !== 0) return
    ignorerClicRef.current = false
    glissementRef.current = {
      exercice,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      direction: null,
      distance: 0,
    }
  }

  function deplacerGlissement(event) {
    const geste = glissementRef.current
    if (!geste || geste.pointerId !== event.pointerId) return

    const dx = event.clientX - geste.x
    const dy = event.clientY - geste.y
    if (!geste.direction && Math.max(Math.abs(dx), Math.abs(dy)) > 8) {
      geste.direction = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical'
      if (geste.direction === 'horizontal') {
        event.currentTarget.setPointerCapture(event.pointerId)
      }
    }
    if (geste.direction !== 'horizontal') return

    geste.distance = Math.max(-76, Math.min(0, dx))
    setGlissement({ exercice: geste.exercice, distance: geste.distance })
  }

  function terminerGlissement(event, annule = false) {
    const geste = glissementRef.current
    if (!geste || geste.pointerId !== event.pointerId) return
    if (geste.direction === 'horizontal') {
      ignorerClicRef.current = !annule
      setExerciceOuvert(!annule && geste.distance <= -38 ? geste.exercice : null)
    }
    glissementRef.current = null
    setGlissement(null)
  }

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
              {exercicesDuJour.map((exercice, index) => {
                const exerciceAffiche =
                  mesExercices.find((personnel) => personnel.id === exercice.id) ?? exercice
                const Icone = trouverIcone(
                  exerciceAffiche.icone,
                  exerciceAffiche.iconeNom,
                )
                const estOuvert = exerciceOuvert === exercice
                const estEnGlissement = glissement?.exercice === exercice

                return (
                  <div
                    className="calendrier__exercice"
                    key={index}
                  >
                    <div
                      className={`calendrier__exercice-carte ${
                        estOuvert ? 'calendrier__exercice-carte--ouverte' : ''
                      } ${estEnGlissement ? 'calendrier__exercice-carte--glissement' : ''}`}
                      style={estEnGlissement ? { transform: `translateX(${glissement.distance}px)` } : undefined}
                      role="group"
                      tabIndex={0}
                      aria-label={`${exerciceAffiche.titre}. Glisser vers la gauche ou appuyer sur flèche gauche pour supprimer.`}
                      onPointerDown={(event) => commencerGlissement(event, exercice)}
                      onPointerMove={deplacerGlissement}
                      onPointerUp={terminerGlissement}
                      onPointerCancel={(event) => terminerGlissement(event, true)}
                      onClickCapture={(event) => {
                        if (ignorerClicRef.current && event.detail !== 0) {
                          event.preventDefault()
                          event.stopPropagation()
                          ignorerClicRef.current = false
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'ArrowLeft') {
                          event.preventDefault()
                          setExerciceOuvert(exercice)
                        } else if (event.key === 'ArrowRight') {
                          setExerciceOuvert(null)
                        }
                      }}
                    >
                      <ExerciceCard
                        titre={exerciceAffiche.titre}
                        categorie={exerciceAffiche.categorie}
                        icone={Icone}
                        iconeNom={exerciceAffiche.iconeNom}
                        visible={true}
                        onDetails={() => onOpenExercise(exercice)}
                      />
                    </div>
                    {(estOuvert || estEnGlissement) && (
                      <button
                        type="button"
                        className="calendrier__supprimer"
                        aria-label={`Supprimer ${exerciceAffiche.titre} du calendrier`}
                        disabled={!estOuvert}
                        onClick={() => {
                          setExerciceOuvert(null)
                          onRemoveExercise(exercice)
                        }}
                      >
                        <Trash2 size={24} aria-hidden="true" />
                      </button>
                    )}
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
          {profileId && (
            <MediasCalendrier
              key={`${profileId}:${cleDate(jourSelectionne)}`}
              profileId={profileId}
              date={cleDate(jourSelectionne)}
            />
          )}
        </div>
      </div>
    </section>
  )
}

export default Calendrier