import { useLayoutEffect, useRef, useState } from 'react'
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
    const [activeTab, setActiveTab] = useState('accueil')
    const [ficheOuverte, setFicheOuverte] = useState(false)
    const profileNameRef = useRef(null)
    const ordrePages = {
      accueil : 0,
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
      <section className="page-fiche">
        <button
        className="bouton-retour-fiche"
        onClick={() => setFicheOuverte(false)}
      >
        <img src="/icons/arrow-right.svg" alt="" />
      </button>
      
        <div className="fiche-champ">
          <label htmlFor="fiche-nom">Nom</label>
          <input
            id="fiche-nom"
            type="text"
            value={selectedProfile?.name || ''}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            onChange={(event) => {
              const value = event.target.value
              if (value.length > maxProfileNameLength) {
                onNameLimitReached(event.currentTarget)
              }
              onUpdateProfile('name', value.slice(0, maxProfileNameLength))
            }}
            />
          </div>
      </section>

    <main className={`accueil ${ficheOuverte ? 'accueil--sortie' : ''}`}>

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
          <section className="page-slide">
            <h2>Calendrier</h2>
          </section>

          {/* Page exercices */}
          <section className="page-slide">
            <h2>Exercices</h2>
          </section>

        </div>
      </div>

      <nav className="barre-navigation">

        <button
          className={`bouton-navigation ${activeTab === 'accueil' ? 'active' : ''}`}
          onClick={() => setActiveTab('accueil')}
        >
          <img src="/icons/accueil.svg" alt="Accueil" />
        </button>

        <button
          className={`bouton-navigation ${activeTab === 'calendrier' ? 'active' : ''}`}
          onClick={() => setActiveTab('calendrier')}
        >
          <img src="/icons/calendrier.svg" alt="Calendrier" />
        </button>

        <button
          className={`bouton-navigation ${activeTab === 'exercices' ? 'active' : ''}`}
          onClick={() => setActiveTab('exercices')}
        >
          <img src="/icons/exercices.svg" alt="Exercices" />
        </button>

        <span
          className={`indicateur-navigation ${activeTab === 'accueil' ? 'onglet-accueil' : activeTab}`}
        ></span>

      </nav>
    </main>
    </>
  );
}



export default Accueil;