import { useState } from 'react';
import './Exercices.css'

function Exercices() {
    const [ongletActif, setOngletActif] = useState(0);
    const [filtreActif, setFiltreActif] = useState('Tous');

  return (
    <section className="page-slide page-exercices">
      
        <div className="exercices__onglets">

            <div
                className="exercices__curseur"
                style={{
                    transform: ongletActif === 1
                        ? 'translateX(calc(100% + 8px))'
                        : 'translateX(0)'
                }}
            />

            <button onClick={() => setOngletActif(0)}>
                Mes exercices
            </button>

            <button onClick={() => setOngletActif(1)}>
                Exercices de base
            </button>

        </div>

<div className="exercices__filtres">
  {['Tous', 'Saut', 'Dressage', 'Travail monté', 'Travail à pied'].map((filtre) => (
    <button
      key={filtre}
      className={filtreActif === filtre ? 'actif' : ''}
      onClick={() => setFiltreActif(filtre)}
    >
      {filtre}
    </button>
  ))}
</div>

{ongletActif === 0 && (
    <button className="exercices__creer">
        + Créer un exercice
    </button>
)}

    </section>
  )
}

export default Exercices
