import { useState } from 'react'
// useState mémorise une information qui peut changer //

function Accueil() {
    // activeTab contient le nom de l'onglet actuellement sélectionné //
    // setActiveTab permet de modifier cette info //
    const [activeTab, setActiveTab] = useState('accueil')

    return (
        <main className="accueil">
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

  <span className={`indicateur-navigation ${activeTab}`}></span>

</nav>
        </main>
    );


}



export default Accueil;