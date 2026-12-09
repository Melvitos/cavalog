import './Accueil.css'

import { useLayoutEffect, useRef, useState } from 'react'
import Calendrier from './Calendrier'
import Fiche from './Fiche'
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
    const [activeTab, setActiveTab] = useState('page-accueil')
    const [ficheOuverte, setFicheOuverte] = useState(false)
    const profileNameRef = useRef(null)
    const ordrePages = {
      'page-accueil': 0,
      calendrier: 1,
      exercices: 2
    };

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
          nameElement.style.fontSize = `${30 * Math.max(0, availableWidth - 1) / textWidth}px`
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

    const indexPage = ordrePages[activeTab];
    const decalage = indexPage * (100 / 3);

  return (
    <>
      <Fiche
        selectedProfile={selectedProfile}
        onClose={() => setFicheOuverte(false)}
        onUpdateProfile={onUpdateProfile}
        maxProfileNameLength={maxProfileNameLength}
        onNameLimitReached={onNameLimitReached}
      />

    <main className={`page-accueil page-accueil--${activeTab} ${ficheOuverte ? 'page-accueil--sortie' : ''}`}>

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
          <section className="page-slide">
            <h2>Exercices</h2>
          </section>

        </div>
      </div>

      <nav className="barre-navigation">

        <button
          className={`bouton-navigation ${activeTab === 'page-accueil' ? 'active' : ''}`}
          onClick={() => setActiveTab('page-accueil')}
        >
          <span className="icone-navigation icone-accueil"/>
        </button>

        <button
          className={`bouton-navigation ${activeTab === 'calendrier' ? 'active' : ''}`}
          onClick={() => setActiveTab('calendrier')}
        >
          <span className="icone-navigation icone-calendrier" />
        </button>

        <button
          className={`bouton-navigation ${activeTab === 'exercices' ? 'active' : ''}`}
          onClick={() => setActiveTab('exercices')}
        >
          <span className="icone-navigation icone-exercices" />
        </button>

        <span
          className={`indicateur-navigation ${activeTab === 'page-accueil' ? 'onglet-page-accueil' : activeTab}`}
        ></span>

      </nav>
    </main>
    </>
  );
}



export default Accueil;