import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CalendarDays, Trash2 } from 'lucide-react'
import ExerciceCard from '../components/ExerciceCard'
import SemaineJours from '../components/SemaineJours'
import { getDebutSemaine, getJoursSemaine, memeJour } from '../components/semaineUtils'
import MediasCalendrier from './MediasCalendrier'
import { trouverIcone } from '../components/exerciseIcons'
import { lireDonneesProfil, messageErreurLecture, profileStorageKey } from '../storage'
import './Calendrier.css'
import useSauvegardeLocale from '../useSauvegardeLocale'

const LARGEUR_SUPPRESSION = 76

function Calendrier({
  onAddExercise,
  onRemoveExercise,
  onOpenExercise,
  exercicesPlanifies = [],
  mesExercices = [],
  profileId,
  profilIndependant = false,
  erreurExercices = '',
  onSauvegarde,
  retourActif,
}) {
  const [dateActuelle, setDateActuelle] = useState(new Date())
  const [sensAnimation, setSensAnimation] = useState('')
  const [jourSelectionne, setJourSelectionne] = useState(new Date())
  const [exerciceOuvert, setExerciceOuvert] = useState(null)
  const [glissement, setGlissement] = useState(null)
  const glissementRef = useRef(null)
  const ignorerClicRef = useRef(false)
  const noteRef = useRef(null)
  const contenuJourRef = useRef(null)
  const jourPrecedentRef = useRef(jourSelectionne)
  const [lectureNotes] = useState(() => lireDonneesProfil(
    profileId,
    'notes-calendrier',
    (valeur) => valeur && typeof valeur === 'object' &&
      !Array.isArray(valeur) && Object.values(valeur).every((note) => typeof note === 'string'),
    profilIndependant,
  ))
  const erreurNotes = messageErreurLecture(lectureNotes.etat)
  const [notes, setNotes] = useSauvegardeLocale({
    cle: profileStorageKey(profileId, 'notes-calendrier'),
    autorisee: !erreurNotes,
    signaler: onSauvegarde,
    preparer: (valeur) => valeur,
    valeurInitiale: lectureNotes.valeur ?? {},
  })

  const cleDate = (date) =>
    `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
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

  useLayoutEffect(() => {
    const precedent = jourPrecedentRef.current
    jourPrecedentRef.current = jourSelectionne
    if (
      precedent.getFullYear() === jourSelectionne.getFullYear() &&
      precedent.getMonth() === jourSelectionne.getMonth() &&
      precedent.getDate() === jourSelectionne.getDate()
    ) return
    const contenu = contenuJourRef.current
    if (!contenu?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const distance = jourSelectionne > precedent ? 40 : -40
    const animation = contenu.animate(
      [{ transform: `translateX(${distance}px)`, opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }],
      { duration: 250, easing: 'ease-out' },
    )
    return () => animation.cancel()
  }, [jourSelectionne])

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

    const depassement = Math.max(0, -dx - LARGEUR_SUPPRESSION)
    geste.distance = depassement > 0
      ? -LARGEUR_SUPPRESSION -
        (depassement * LARGEUR_SUPPRESSION * 0.55) /
          (LARGEUR_SUPPRESSION + depassement * 0.55)
      : Math.min(0, dx)
    setGlissement({ exercice: geste.exercice, distance: geste.distance })
  }

  function terminerGlissement(event, annule = false) {
    const geste = glissementRef.current
    if (!geste || geste.pointerId !== event.pointerId) return
    if (geste.direction === 'horizontal') {
      ignorerClicRef.current = !annule
      setExerciceOuvert(!annule && geste.distance <= -LARGEUR_SUPPRESSION / 2 ? geste.exercice : null)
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

// Récupérer les exercices prévus pour le jour sélectionné
const exercicesDuJour = exercicesPlanifies.filter((exercice) => {
  const dateExercice = new Date(exercice.date)

  return memeJour(dateExercice, jourSelectionne)
})

  const debutSemaine = getDebutSemaine(dateActuelle)

  const finSemaine = new Date(debutSemaine)
  finSemaine.setDate(finSemaine.getDate() + 6)

  const joursSemaine = getJoursSemaine(debutSemaine, exercicesPlanifies)

  // Formater les dates
  const formatDate = (date, avecAnnee = false) => {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      ...(avecAnnee ? { year: 'numeric' } : {}),
    }).format(date)
  }

  const anneesDifferentes = debutSemaine.getFullYear() !== finSemaine.getFullYear()
  const dateSelectionnee = cleDate(jourSelectionne)
  const dateDuSelecteur = getDebutSemaine(jourSelectionne).getTime() === debutSemaine.getTime()
    ? dateSelectionnee
    : ''

  function afficherDate(date) {
    setSensAnimation('')
    setDateActuelle(date)
    setJourSelectionne(date)
  }

  function choisirDate(event) {
    const valeur = event.target.value
    if (!valeur || !event.target.validity.valid) return
    const [annee, mois, jour] = valeur.split('-').map(Number)
    const date = new Date(0)
    date.setFullYear(annee, mois - 1, jour)
    date.setHours(0, 0, 0, 0)
    afficherDate(date)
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
      <div className="barre-semaine-conteneur">
        <div className="barre-semaine">
          <button
            className="barre-semaine__fleche barre-semaine__fleche--gauche"
            onClick={() => changerSemaine(-1)}
          >
            <img src="/icons/arrow-right.svg" alt="Semaine précédente" />
          </button>

          <label className="barre-semaine__dates">
            <span>Semaine du</span>

            <strong
              key={dateActuelle.getTime()}
              className={sensAnimation}
            >
              {debutSemaine.getMonth() === finSemaine.getMonth() && !anneesDifferentes
                ? `${debutSemaine.getDate()} au ${formatDate(finSemaine, true)}`
                : `${formatDate(debutSemaine, anneesDifferentes)} au ${formatDate(finSemaine, true)}`}
            </strong>
            <input
              type="date"
              className="barre-semaine__selecteur"
              aria-label="Choisir une date"
              min="0001-01-01"
              max="9999-12-31"
              value={dateDuSelecteur}
              onChange={choisirDate}
              onClick={(event) => {
                if (typeof event.currentTarget.showPicker !== 'function') return
                try {
                  event.currentTarget.showPicker()
                } catch (error) {
                  console.warn('Impossible d’ouvrir le sélecteur de date automatiquement', error)
                }
              }}
            />
          </label>

          <button
            className="barre-semaine__fleche barre-semaine__fleche--droite"
            onClick={() => changerSemaine(1)}
          >
            <img src="/icons/arrow-right.svg" alt="Semaine suivante" />
          </button>
        </div>
        <button
          type="button"
          className="barre-semaine__aujourdhui"
          aria-label="Revenir à aujourd’hui"
          title="Revenir à aujourd’hui"
          onClick={() => afficherDate(new Date())}
        >
          <CalendarDays size={23} aria-hidden="true" />
        </button>
      </div>

      <SemaineJours
        key={debutSemaine.getTime()}
        jours={joursSemaine}
        jourSelectionne={jourSelectionne}
        aujourdhui={new Date()}
        onSelect={setJourSelectionne}
        sensAnimation={sensAnimation}
      />

      <div
        className={`calendrier__fond ${
          noteSelectionnee.trim() ? '' : 'calendrier__fond--note-vide'
        }`}
      >
        <div className="calendrier__fond-contenu" ref={contenuJourRef}>
          {erreurExercices ? <p role="alert">{erreurExercices}</p> : (
          <>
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
                    <button
                      type="button"
                      className={`calendrier__supprimer ${
                        estOuvert || estEnGlissement ? 'calendrier__supprimer--visible' : ''
                      }`}
                      aria-label={`Supprimer ${exerciceAffiche.titre} du calendrier`}
                      aria-hidden={!estOuvert && !estEnGlissement}
                      disabled={!estOuvert}
                      onClick={() => {
                        setExerciceOuvert(null)
                        onRemoveExercise(exercice)
                      }}
                    >
                      <Trash2 size={24} aria-hidden="true" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
          </>
          )}

          <section className="calendrier__note">
            <h3>Note</h3>
            {erreurNotes && <p role="alert">{erreurNotes}</p>}
            <textarea
              ref={noteRef}
              aria-label="Note du jour"
              placeholder={erreurNotes ? 'Note indisponible' : 'Écris ta note...'}
              value={noteSelectionnee}
              disabled={Boolean(erreurNotes)}
              onChange={(event) => modifierNote(event.target.value)}
            />
          </section>
          {profileId && (
            <MediasCalendrier
              key={`${profileId}:${cleDate(jourSelectionne)}`}
              profileId={profileId}
              date={cleDate(jourSelectionne)}
              retourActif={retourActif}
            />
          )}
        </div>
      </div>
    </section>
  )
}

export default Calendrier