import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './Accueil.css'
import Calendrier from './Calendrier'
import Exercices from './Exercices'
import Fiche from './Fiche'
import InExercice from './InExercice'
import { trouverIcone } from '../components/exerciseIcons'
import { lireAnciennesDonneesGlobales, lireDonneesProfil, messageErreurLecture, profileStorageKey, verifierExercices } from '../storage'
import SemaineJours from '../components/SemaineJours'
import { getDebutSemaine, getJoursSemaine } from '../components/semaineUtils'
import { dureeEnMinutes } from '../components/calculStatistiques'
import Statistiques from '../components/Statistiques'
import DureeSeance from '../components/DureeSeance'
import useSauvegardeLocale from '../useSauvegardeLocale'
import { useRetourAndroid } from '../retourAndroid'
import flecheDroite from '../../public/icons/arrow-right.svg?inline'
import iconeChangerProfil from '../../public/icons/switch-profiles.svg?inline'

function createId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  )
}

function ActiviteSemaine({ exercicesPlanifies, onOuvrirCalendrier }) {
  const [aujourdhui, setAujourdhui] = useState(() => new Date())

  useEffect(() => {
    let timeout
    const actualiser = () => {
      const maintenant = new Date()
      setAujourdhui(maintenant)
      const demain = new Date(maintenant)
      demain.setHours(24, 0, 0, 0)
      window.clearTimeout(timeout)
      timeout = window.setTimeout(actualiser, demain - maintenant)
    }
    actualiser()
    window.addEventListener('focus', actualiser)
    document.addEventListener('visibilitychange', actualiser)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('focus', actualiser)
      document.removeEventListener('visibilitychange', actualiser)
    }
  }, [])

  const debut = getDebutSemaine(aujourdhui)
  const jours = getJoursSemaine(debut, exercicesPlanifies)
  const fin = jours[6].date
  const formatDate = (date, avecAnnee) =>
    new Intl.DateTimeFormat('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      ...(avecAnnee ? { year: 'numeric' } : {}),
    }).format(date)
  const memeMois =
    debut.getMonth() === fin.getMonth() && debut.getFullYear() === fin.getFullYear()
  const dateDebut = memeMois
    ? `lundi ${debut.getDate()}`
    : formatDate(debut, debut.getFullYear() !== fin.getFullYear())
  const dates = `Du ${dateDebut} au ${formatDate(fin, true)}`
  const joursActifs = jours
    .filter((jour) => jour.aDesExercices)
    .map((jour) => `${jour.nom} ${jour.numero}`)
    .join(', ')

  return (
    <section className="accueil-activite">
      <button
        type="button"
        className="accueil-activite__bouton"
        aria-label={`Activité de la semaine. ${dates}. ${joursActifs ? `Exercices : ${joursActifs}` : 'Aucun exercice cette semaine'}. Ouvrir le calendrier.`}
        onClick={onOuvrirCalendrier}
      >
        <span className="accueil-activite__titre">Activité de la semaine</span>
        <span className="accueil-activite__dates">{dates}</span>
        <SemaineJours
          jours={jours}
          jourSelectionne={aujourdhui}
          aujourdhui={aujourdhui}
        />
      </button>
    </section>
  )
}

function DernieresSeances({ exercicesPlanifies, mesExercices, onOuvrirCalendrier }) {
  const seances = exercicesPlanifies.slice(-2).reverse()

  return (
    <section className="accueil-seances">
      <button
        type="button"
        className="accueil-seances__bouton"
        onClick={onOuvrirCalendrier}
      >
        <span className="accueil-seances__titre">Dernières séances</span>
        {seances.length === 0 ? (
          <span className="accueil-seances__vide">Aucun exercice ajouté pour le moment.</span>
        ) : (
          <span className="accueil-seances__liste">
            {seances.map((seance, index) => {
              const exercice =
                mesExercices.find((personnel) => personnel.id === seance.id) ?? seance
              const Icone = trouverIcone(exercice.icone, exercice.iconeNom)
              const duree = dureeEnMinutes(seance)
              const date = seance.date ? new Date(seance.date) : new Date(NaN)
              const dateFormatee = Number.isNaN(date.getTime())
                ? 'Date indisponible'
                : new Intl.DateTimeFormat('fr-FR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  }).format(date)

              return (
                <span className="accueil-seances__seance" key={exercicesPlanifies.length - 1 - index}>
                  <span className="accueil-seances__icone" aria-hidden="true">
                    {Icone && <Icone size={32} />}
                  </span>
                  <span className="accueil-seances__contenu">
                    <span className="accueil-seances__nom">{exercice.titre}</span>
                    <span className="accueil-seances__infos">
                      {exercice.categorie || 'Catégorie à compléter'} | {dateFormatee}
                    </span>
                    <span className="accueil-seances__infos">
                      {duree === null ? 'Durée à compléter' : `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(duree)} min`} | {exercice.difficulte || 'Difficulté à compléter'}
                    </span>
                  </span>
                </span>
              )
            })}
          </span>
        )}
      </button>
    </section>
  )
}

// useState mémorise une information qui peut changer //
function Accueil({
  selectedProfile,
  onChangePage,
  onUpdateProfile,
  onChangerPhotoProfil,
  erreurPhotoProfil,
  onSauvegarde,
  maxProfileNameLength,
  onNameLimitReached,
  retourActif,
}) {
  // activeTab contient le nom de l'onglet actuellement sélectionné //
  // setActiveTab permet de modifier cette info //
  const [modeCreationExercice, setModeCreationExercice] = useState(false)
const [modeEditionExercice, setModeEditionExercice] = useState(false)

// Ajout d'un exercice au calendrier
const [modeAjoutCalendrier, setModeAjoutCalendrier] = useState(false)
const [afficherTitreAjoutCalendrier, setAfficherTitreAjoutCalendrier] =
  useState(false)
const [dateAjoutCalendrier, setDateAjoutCalendrier] = useState(null)
const [dureeEnCours, setDureeEnCours] = useState(null)
  const [anciennesDonnees] = useState(lireAnciennesDonneesGlobales)
  const [lectureMesExercices] = useState(() =>
    lireDonneesProfil(selectedProfile?.id, 'mes-exercices', verifierExercices, selectedProfile?.profilIndependant),
  )
  const [lectureSeances] = useState(() =>
    lireDonneesProfil(selectedProfile?.id, 'exercices-planifies', verifierExercices, selectedProfile?.profilIndependant),
  )
  const erreurMesExercices = messageErreurLecture(lectureMesExercices.etat)
  const erreurSeances = messageErreurLecture(lectureSeances.etat)
  const erreurExercices = erreurMesExercices || erreurSeances
  const preparerExercices = (exercices) => exercices.map((exercice) => {
    const exerciceSansIcone = { ...exercice }
    delete exerciceSansIcone.icone
    return exerciceSansIcone
  })
  const [mesExercices, setMesExercices] = useSauvegardeLocale({
    cle: profileStorageKey(selectedProfile?.id, 'mes-exercices'),
    autorisee: !erreurMesExercices,
    signaler: onSauvegarde,
    preparer: preparerExercices,
    valeurInitiale: (lectureMesExercices.valeur ?? []).map((exercice) => ({
      ...exercice,
      titre: exercice.titre ?? 'Exercice',
      categorie: exercice.categorie ?? '',
    })),
  })
  const [exercicesPlanifies, setExercicesPlanifies] = useSauvegardeLocale({
    cle: profileStorageKey(selectedProfile?.id, 'exercices-planifies'),
    autorisee: !erreurSeances,
    signaler: onSauvegarde,
    preparer: preparerExercices,
    valeurInitiale: (lectureSeances.valeur ?? []).map((exercice) => ({
      ...exercice,
      icone: undefined,
      titre: exercice.titre ?? 'Exercice',
      categorie: exercice.categorie ?? '',
    })),
  })
  const [activeTab, setActiveTab] = useState('page-accueil')
  const [ficheOuverte, setFicheOuverte] = useState(false)
  const [exerciceSelectionne, setExerciceSelectionne] = useState(null)
  const [dureeSeanceSelectionnee, setDureeSeanceSelectionnee] = useState(undefined)
  const [fermetureExerciceEnCours, setFermetureExerciceEnCours] =
    useState(false)
  const profileNameRef = useRef(null)
  const titreAjoutTimeoutRef = useRef(null)
  const ordrePages = {
    'page-accueil': 0,
    calendrier: 1,
    exercices: 2,
  }

  useLayoutEffect(() => {
    const nameElement = profileNameRef.current
    if (!nameElement || !selectedProfile?.name) return
    let isActive = true
    const fitName = () => {
      if (!isActive) return

      nameElement.style.fontSize = '30px'
      const availableWidth = nameElement.clientWidth
      const textWidth = nameElement.scrollWidth

      if (textWidth > availableWidth && textWidth > 0) {
        nameElement.style.fontSize = `${
          (30 * Math.max(0, availableWidth - 1)) / textWidth
        }px`
      }
    }

    fitName()
    window.addEventListener('resize', fitName)
    document.fonts?.ready.then(fitName)

    return () => {
      isActive = false
      window.removeEventListener('resize', fitName)
    }
  }, [selectedProfile?.name])

  useEffect(
    () => () => {
      if (titreAjoutTimeoutRef.current) {
        window.clearTimeout(titreAjoutTimeoutRef.current)
      }
    },
    [],
  )

  const indexPage = ordrePages[activeTab]
  const decalage = indexPage * (100 / 3)
  const ongletNavigation = modeAjoutCalendrier ? 'calendrier' : activeTab

  function ouvrirExercice(exercice, dureeSeance = undefined) {
    setModeCreationExercice(false)
    setModeEditionExercice(false)
    setFermetureExerciceEnCours(false)
    setDureeSeanceSelectionnee(dureeSeance)
    setExerciceSelectionne(exercice)
  }

  function ouvrirExerciceCalendrier(exercice) {
    const exerciceActuel =
      mesExercices.find((personnel) => personnel.id === exercice.id) ?? exercice
    ouvrirExercice({
      ...exerciceActuel,
      icone: trouverIcone(exerciceActuel.icone, exerciceActuel.iconeNom),
    }, dureeEnMinutes(exercice))
  }

  function ouvrirCreationExercice() {
    setModeEditionExercice(false)
    setModeCreationExercice(true)
    setFermetureExerciceEnCours(false)
    setDureeSeanceSelectionnee(undefined)
    setExerciceSelectionne({
      titre: '',
      categorie: '',
      icone: null,
      iconeNom: '',
      objectif: '',
      deroulement: [],
      difficulte: '',
      duree: '',
      materiel: '',
      allure: '',
    })
  }

  function ouvrirAjoutCalendrier(date) {
  if (titreAjoutTimeoutRef.current) {
    window.clearTimeout(titreAjoutTimeoutRef.current)
  }
  setDateAjoutCalendrier(date)
  setModeAjoutCalendrier(true)
  setAfficherTitreAjoutCalendrier(true)
  setActiveTab('exercices')
}

function annulerAjoutCalendrier() {
  setModeAjoutCalendrier(false)
  setDateAjoutCalendrier(null)
  setActiveTab('calendrier')
  titreAjoutTimeoutRef.current = window.setTimeout(() => {
    setAfficherTitreAjoutCalendrier(false)
    titreAjoutTimeoutRef.current = null
  }, 200)
}

function naviguerDepuisBarre(onglet) {
  if (modeAjoutCalendrier) {
    setModeAjoutCalendrier(false)
    setDateAjoutCalendrier(null)
  }

  const selecteursPages = {
    'page-accueil': '.page-slide--accueil',
    calendrier: '.page-calendrier',
    exercices: '.page-exercices',
  }
  window.requestAnimationFrame(() => {
    const page = document.querySelector(selecteursPages[onglet])
    const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    page?.scrollTo({ top: 0, behavior: mouvementReduit ? 'instant' : 'smooth' })
  })

  setActiveTab(onglet)
}

function enregistrerDureeSeance(minutes) {
  if (dureeEnCours.type === 'correction') {
    setExercicesPlanifies((exercices) =>
      exercices.map((exercice) =>
        exercice === dureeEnCours.exercice ? { ...exercice, dureeMinutes: minutes } : exercice,
      ),
    )
    setDureeEnCours(null)
    return
  }

  const exercice = dureeEnCours.exercice
  const nouvelExercice = {
    ...exercice,
  id: exercice.id ?? createId(),
    date: dateAjoutCalendrier,
    dureeMinutes: minutes,
  }

  setExercicesPlanifies((anciensExercices) => [
    ...anciensExercices,
    nouvelExercice,
  ])

  setModeAjoutCalendrier(false)
  setDateAjoutCalendrier(null)
  setDureeEnCours(null)
  setActiveTab('calendrier')
  titreAjoutTimeoutRef.current = window.setTimeout(() => {
    setAfficherTitreAjoutCalendrier(false)
    titreAjoutTimeoutRef.current = null
  }, 200)
}

function supprimerExerciceCalendrier(exerciceASupprimer) {
  setExercicesPlanifies((exercices) => {
    // Plusieurs occurrences peuvent partager l'identifiant d'un exercice personnel.
    const index = exercices.indexOf(exerciceASupprimer)
    if (index === -1) return exercices
    return exercices.filter((_, position) => position !== index)
  })
}

  function modifierExercice() {
  setModeEditionExercice(true)
  setModeCreationExercice(true)

  setExerciceSelectionne({
    ...exerciceSelectionne,
    deroulement: Array.isArray(exerciceSelectionne.deroulement)
      ? [...exerciceSelectionne.deroulement]
      : exerciceSelectionne.deroulement ?? '',
  })
}

function supprimerExercice() {
  const confirmation = window.confirm(
    'Veux-tu vraiment supprimer cet exercice ? Cette action est définitive.'
  )

  if (!confirmation) return

  const idExerciceSupprime = exerciceSelectionne.id

  setMesExercices((exercices) =>
    exercices.filter(
      (exercice) => exercice.id !== idExerciceSupprime
    )
  )

  fermerExercice()
}

  function modifierChamp(champ, valeur) {
    setExerciceSelectionne((exerciceActuel) => ({
      ...exerciceActuel,
      [champ]: valeur,
    }))
  }

  function enregistrerExercice() {
  if (!exerciceSelectionne) return
  if (!exerciceSelectionne.titre.trim()) {
    alert('Ajoute un titre à ton exercice.')
    return
  }

  if (!exerciceSelectionne.categorie.trim()) {
    alert('Choisis une catégorie.')
    return
  }

  if (modeEditionExercice) {
    const exerciceEnregistre = {
      ...exerciceSelectionne,
      titre: exerciceSelectionne.titre.trim(),
    }

    setMesExercices((exercices) =>
      exercices.map((exercice) =>
        exercice.id === exerciceEnregistre.id ? exerciceEnregistre : exercice
      )
    )
    setExerciceSelectionne(exerciceEnregistre)
  } else {
    const nouvelExercice = {
      ...exerciceSelectionne,
      id: createId(),
      titre: exerciceSelectionne.titre.trim(),
    }

    setMesExercices((exercices) => [...exercices, nouvelExercice])
    setExerciceSelectionne(nouvelExercice)
  }

  setModeEditionExercice(false)
  setModeCreationExercice(false)
}

  function fermerExercice() {
    setFermetureExerciceEnCours(true)
  }

  useRetourAndroid(retourActif, () => {
    if (dureeEnCours) setDureeEnCours(null)
    else if (ficheOuverte) setFicheOuverte(false)
    else if (exerciceSelectionne) {
      if (!fermetureExerciceEnCours) fermerExercice()
    } else if (modeAjoutCalendrier) annulerAjoutCalendrier()
    else if (activeTab !== 'page-accueil') naviguerDepuisBarre('page-accueil')
    else onChangePage('profils')
  }, 20)

  function handlePageTransitionEnd(event) {
    
    if (
      !fermetureExerciceEnCours ||
      event.target !== event.currentTarget ||
      event.propertyName !== 'transform'
    ) {
      return
    }

    setExerciceSelectionne(null)
    setModeCreationExercice(false)
    setFermetureExerciceEnCours(false)
    setModeEditionExercice(false)
  }

  return (
    <>
      <Fiche
        selectedProfile={selectedProfile}
        isOpen={ficheOuverte}
        onClose={() => setFicheOuverte(false)}
        onUpdateProfile={onUpdateProfile}
        onChangerPhotoProfil={onChangerPhotoProfil}
        erreurPhotoProfil={erreurPhotoProfil}
        maxProfileNameLength={maxProfileNameLength}
        onNameLimitReached={onNameLimitReached}
      />
      <div
        className={`conteneur-transition ${
          exerciceSelectionne && !fermetureExerciceEnCours
            ? 'conteneur-transition--detail'
            : ''
        }`}
      >
        <main
          className={`page-accueil page-accueil--${activeTab} ${
            ficheOuverte ? 'page-accueil--sortie' : ''
          }`}
          onTransitionEnd={handlePageTransitionEnd}
        >
          <div className="zone-pages">
            <div
              className="piste-pages"
              style={{ transform: `translateX(-${decalage}%)` }}
            >
              {/* Page accueil */}
              <section className="page-slide page-slide--accueil">
                {selectedProfile && (
                  <div className="profil-actif">
                    <div className="profil-actif__image">
                      <img
                        src={selectedProfile.imageUrl}
                        alt={`Profil de ${selectedProfile.name}`}
                      />
                    </div>

                    <div
                      ref={profileNameRef}
                      className="profil-actif__nom"
                    >
                      {selectedProfile.name}
                    </div>

                    {selectedProfile.race && (
                      <p className="profil-actif__race">
                        {selectedProfile.race}
                      </p>
                    )}

                    <button
                      className="bouton-voir-fiche"
                      // Quand on clique le bouton, la fiche devient visible, avec "true"
                      onClick={() => setFicheOuverte(true)}
                    >
                      Voir la fiche
                      <img src={flecheDroite} alt="" />
                    </button>

                    <button
                      className="bouton-changer-profil"
                      aria-label="Changer de profil"
                      onClick={() => onChangePage('profils')}
                    >
                      <img src={iconeChangerProfil} alt="" />
                    </button>
                  </div>
                )}
                {selectedProfile && erreurExercices && (
                  <p role="alert">{erreurExercices}</p>
                )}
                {selectedProfile &&
                  (anciennesDonnees === 'inaccessibles' || anciennesDonnees === 'presentes-inaccessibles') && (
                  <p className="accueil-anciennes-donnees" role="status">
                    {anciennesDonnees === 'inaccessibles'
                      ? 'Impossible de vérifier la présence de données anciennes non attribuées.'
                      : 'Impossible de vérifier toutes les données anciennes non attribuées.'}
                  </p>
                )}
                {selectedProfile && !erreurSeances && (
                  <ActiviteSemaine
                    exercicesPlanifies={exercicesPlanifies}
                    onOuvrirCalendrier={() => naviguerDepuisBarre('calendrier')}
                  />
                )}
                {selectedProfile && !erreurSeances && (
                  <DernieresSeances
                    exercicesPlanifies={exercicesPlanifies}
                    mesExercices={mesExercices}
                    onOuvrirCalendrier={() => naviguerDepuisBarre('calendrier')}
                  />
                )}
                {selectedProfile && !erreurSeances && (
                  <Statistiques
                    seances={exercicesPlanifies}
                    onCompleterDuree={(exercice) => setDureeEnCours({ type: 'correction', exercice })}
                  />
                )}
              </section>

              {/* Page calendrier */}
<Calendrier
  key={selectedProfile?.id ?? 'aucun-profil'}
  onAddExercise={ouvrirAjoutCalendrier}
  onRemoveExercise={supprimerExerciceCalendrier}
  onOpenExercise={ouvrirExerciceCalendrier}
  exercicesPlanifies={exercicesPlanifies}
  mesExercices={mesExercices}
  profileId={selectedProfile?.id}
  profilIndependant={selectedProfile?.profilIndependant}
  erreurExercices={erreurExercices}
  onSauvegarde={onSauvegarde}
  retourActif={retourActif && activeTab === 'calendrier' && !ficheOuverte && !dureeEnCours && !exerciceSelectionne}
/>

{/* Page exercices */}
{erreurExercices ? (
  <section className="page-slide page-exercices">
    <p role="alert">{erreurExercices}</p>
  </section>
) : <Exercices
  onOpenExercice={ouvrirExercice}
  onCreateExercice={ouvrirCreationExercice}
  onRetourCalendrier={annulerAjoutCalendrier}
  mesExercices={mesExercices}
  modeAjoutCalendrier={
    modeAjoutCalendrier || afficherTitreAjoutCalendrier
  }
  onAjouterCalendrier={(exercice) => setDureeEnCours({ type: 'ajout', exercice })}
/>}
            </div>
          </div>

          <nav
            className={`barre-navigation ${
              modeAjoutCalendrier ? 'barre-navigation--selection-exercice' : ''
            }`}
            aria-hidden={modeAjoutCalendrier}
          >
            <button
              className={`bouton-navigation ${
                ongletNavigation === 'page-accueil' ? 'active' : ''
              }`}
              onClick={() => naviguerDepuisBarre('page-accueil')}
            >
              <span className="icone-navigation icone-accueil" />
            </button>

            <button
              className={`bouton-navigation ${
                ongletNavigation === 'calendrier' ? 'active' : ''
              }`}
              onClick={() => naviguerDepuisBarre('calendrier')}
            >
              <span className="icone-navigation icone-calendrier" />
            </button>

            <button
              className={`bouton-navigation ${
                ongletNavigation === 'exercices' ? 'active' : ''
              }`}
              onClick={() => naviguerDepuisBarre('exercices')}
            >
              <span className="icone-navigation icone-exercices" />
            </button>

            <span
              className={`indicateur-navigation ${
                ongletNavigation === 'page-accueil'
                  ? 'onglet-page-accueil'
                  : ongletNavigation
              }`}
            />
          </nav>
        </main>

        <InExercice
          exercice={exerciceSelectionne}
          dureeSeance={dureeSeanceSelectionnee}
          retourActif={retourActif && Boolean(exerciceSelectionne) && !ficheOuverte && !dureeEnCours}
          fermetureEnCours={fermetureExerciceEnCours}
          onClose={fermerExercice}
          modeCreation={modeCreationExercice}
          modeEdition={modeEditionExercice}
          isPersonal={Boolean(
            exerciceSelectionne &&
            mesExercices.some(
              (exercice) => exercice.id === exerciceSelectionne.id
            )
          )}
          onChange={modifierChamp}
          onSave={enregistrerExercice}
          onEdit={modifierExercice}
          onDelete={supprimerExercice}
        />
      </div>
      {dureeEnCours && (
        <DureeSeance
          titre={dureeEnCours.exercice.titre}
          onAnnuler={() => setDureeEnCours(null)}
          onValider={enregistrerDureeSeance}
        />
      )}
    </>
  )
}

export default Accueil
