import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './Accueil.css'
import Calendrier from './Calendrier'
import Exercices from './Exercices'
import Fiche from './Fiche'
import InExercice from './InExercice'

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
  const [mesExercices, setMesExercices] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem('cavalog-mes-exercices')) || []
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
  const exercicesASauvegarder = mesExercices.map(
    ({ icone, ...exercice }) => exercice
  )

  localStorage.setItem(
    'cavalog-mes-exercices',
    JSON.stringify(exercicesASauvegarder)
  )
}, [mesExercices])

  const indexPage = ordrePages[activeTab]
  const decalage = indexPage * (100 / 3)

  function ouvrirExercice(exercice) {
    setModeCreationExercice(false)
    setFermetureExerciceEnCours(false)
    setExerciceSelectionne(exercice)
  }

  function ouvrirCreationExercice() {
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

  const nouvelExercice = {
    ...exerciceSelectionne,
    id: crypto.randomUUID(),
    titre: exerciceSelectionne.titre.trim(),
  }

  setMesExercices((exercices) => [...exercices, nouvelExercice])
  fermerExercice()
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
  }

  return (
    <>
      <Fiche
        selectedProfile={selectedProfile}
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
              <Calendrier />

              {/* Page exercices */}
              <Exercices
                onOpenExercice={ouvrirExercice}
                onCreateExercice={ouvrirCreationExercice}
                mesExercices={mesExercices}
              />
            </div>
          </div>

          <nav className="barre-navigation">
            <button
              className={`bouton-navigation ${
                activeTab === 'page-accueil' ? 'active' : ''
              }`}
              onClick={() => setActiveTab('page-accueil')}
            >
              <span className="icone-navigation icone-accueil" />
            </button>

            <button
              className={`bouton-navigation ${
                activeTab === 'calendrier' ? 'active' : ''
              }`}
              onClick={() => setActiveTab('calendrier')}
            >
              <span className="icone-navigation icone-calendrier" />
            </button>

            <button
              className={`bouton-navigation ${
                activeTab === 'exercices' ? 'active' : ''
              }`}
              onClick={() => setActiveTab('exercices')}
            >
              <span className="icone-navigation icone-exercices" />
            </button>

            <span
              className={`indicateur-navigation ${
                activeTab === 'page-accueil' ? 'onglet-page-accueil' : activeTab
              }`}
            />
          </nav>
        </main>

        <InExercice
          exercice={exerciceSelectionne}
          onClose={fermerExercice}
          modeCreation={modeCreationExercice}
          onChange={modifierChamp}
          onSave={enregistrerExercice}
        />
      </div>
    </>
  )
}

export default Accueil
