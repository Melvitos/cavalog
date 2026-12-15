import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './Accueil.css'
import Calendrier from './Calendrier'
import Exercices from './Exercices'
import Fiche from './Fiche'
import InExercice from './InExercice'
import { trouverIcone } from '../components/exerciseIcons'
import { profileStorageKey } from '../storage'

function createId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  )
}

// useState mémorise une information qui peut changer //
function Accueil({
  selectedProfile,
  onChangePage,
  onUpdateProfile,
  maxProfileNameLength,
  onNameLimitReached,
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
  const [mesExercices, setMesExercices] = useState(() => {
  try {
  const cleProfil = profileStorageKey(selectedProfile?.id, 'mes-exercices')
    const exercices = JSON.parse(
    cleProfil ? localStorage.getItem(cleProfil) : null,
    )
    return Array.isArray(exercices)
      ? exercices
          .filter((exercice) => exercice && typeof exercice === 'object')
          .map((exercice) => ({
            ...exercice,
            titre:
              typeof exercice.titre === 'string'
                ? exercice.titre
                : 'Exercice',
            categorie:
              typeof exercice.categorie === 'string'
                ? exercice.categorie
                : '',
          }))
      : []
  } catch {
    return []
  }
})
const [exercicesPlanifies, setExercicesPlanifies] = useState(() => {
  try {
    const cleProfil = profileStorageKey(
      selectedProfile?.id,
      'exercices-planifies',
    )
    const exercices = JSON.parse(
      cleProfil ? localStorage.getItem(cleProfil) : null,
    )
    return Array.isArray(exercices)
      ? exercices
          .filter((exercice) => exercice && typeof exercice === 'object')
          .map((exercice) => ({
            ...exercice,
            icone: undefined,
            titre:
              typeof exercice.titre === 'string'
                ? exercice.titre
                : 'Exercice',
            categorie:
              typeof exercice.categorie === 'string'
                ? exercice.categorie
                : '',
          }))
      : []
  } catch {
    return []
  }
})
  const [activeTab, setActiveTab] = useState('page-accueil')
  const [ficheOuverte, setFicheOuverte] = useState(false)
  const [exerciceSelectionne, setExerciceSelectionne] = useState(null)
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

  useEffect(() => {
    const cleProfil = profileStorageKey(selectedProfile?.id, 'mes-exercices')
    if (!cleProfil) return

    const exercicesASauvegarder = mesExercices.map((exercice) => {
      const exerciceSansIcone = { ...exercice }
      delete exerciceSansIcone.icone
      return exerciceSansIcone
    })

    try {
      localStorage.setItem(
        cleProfil,
        JSON.stringify(exercicesASauvegarder),
      )
    } catch {
      console.warn('Impossible de sauvegarder les exercices')
    }
  }, [mesExercices, selectedProfile?.id])

  useEffect(
    () => () => {
      if (titreAjoutTimeoutRef.current) {
        window.clearTimeout(titreAjoutTimeoutRef.current)
      }
    },
    [],
  )

  useEffect(() => {
    const cleProfil = profileStorageKey(
      selectedProfile?.id,
      'exercices-planifies',
    )
    if (!cleProfil) return

    const exercicesPlanifiesSauvegardes = exercicesPlanifies.map((exercice) => {
      const exerciceSansIcone = { ...exercice }
      delete exerciceSansIcone.icone
      return exerciceSansIcone
    })

    try {
      localStorage.setItem(
        cleProfil,
        JSON.stringify(exercicesPlanifiesSauvegardes),
      )
    } catch {
      console.warn('Impossible de sauvegarder le calendrier')
    }
  }, [exercicesPlanifies, selectedProfile?.id])

  const indexPage = ordrePages[activeTab]
  const decalage = indexPage * (100 / 3)
  const ongletNavigation = modeAjoutCalendrier ? 'calendrier' : activeTab

  function ouvrirExercice(exercice) {
    setModeCreationExercice(false)
    setModeEditionExercice(false)
    setFermetureExerciceEnCours(false)
    setExerciceSelectionne(exercice)
  }

  function ouvrirExerciceCalendrier(exercice) {
    const exerciceActuel =
      mesExercices.find((personnel) => personnel.id === exercice.id) ?? exercice
    ouvrirExercice({
      ...exerciceActuel,
      icone: trouverIcone(exerciceActuel.icone, exerciceActuel.iconeNom),
    })
  }

  function ouvrirCreationExercice() {
    setModeEditionExercice(false)
    setModeCreationExercice(true)
    setFermetureExerciceEnCours(false)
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

  if (onglet === 'calendrier') {
    window.requestAnimationFrame(() => {
      const pageCalendrier = document.querySelector('.page-calendrier')
      pageCalendrier?.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }

  setActiveTab(onglet)
}

function ajouterExerciceCalendrier(exercice) {
  const nouvelExercice = {
    ...exercice,
  id: exercice.id ?? createId(),
    date: dateAjoutCalendrier,
  }

  setExercicesPlanifies((anciensExercices) => [
    ...anciensExercices,
    nouvelExercice,
  ])

  setModeAjoutCalendrier(false)
  setDateAjoutCalendrier(null)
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
  setExercicesPlanifies((exercices) =>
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
              <section className="page-slide">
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
                      <img src="/icons/arrow-right.svg" alt="" />
                    </button>

                    <button
                      className="bouton-changer-profil"
                      aria-label="Changer de profil"
                      onClick={() => onChangePage('profils')}
                    >
                      <img src="/icons/switch-profiles.svg" alt="" />
                    </button>
                  </div>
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
/>

{/* Page exercices */}
<Exercices
  onOpenExercice={ouvrirExercice}
  onCreateExercice={ouvrirCreationExercice}
  onRetourCalendrier={annulerAjoutCalendrier}
  mesExercices={mesExercices}
  modeAjoutCalendrier={
    modeAjoutCalendrier || afficherTitreAjoutCalendrier
  }
  onAjouterCalendrier={ajouterExerciceCalendrier}
/>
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
    </>
  )
}

export default Accueil
