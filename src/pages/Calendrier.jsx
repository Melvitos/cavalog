import './Calendrier.css'
import { useState } from 'react';

function Calendrier() {
  const [dateActuelle, setDateActuelle] = useState(new Date());
  const [sensAnimation, setSensAnimation] = useState ('');

  // Trouver le lundi de la semaine
  const getDebutSemaine = (date) => {
    const debut = new Date(date);
    const jour = debut.getDay();

    debut.setDate(debut.getDate() - (jour === 0 ? 6 : jour - 1));
    debut.setHours(0, 0, 0, 0);

    return debut;
  };

  const debutSemaine = getDebutSemaine(dateActuelle);

  const finSemaine = new Date(debutSemaine);
  finSemaine.setDate(finSemaine.getDate() + 6);

  // Formater les dates
  const formatDate = (date) => {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
    }).format(date);
  };

  // Changer de semaine
  const changerSemaine = (decalage) => {
    setSensAnimation(
        decalage < 0 ? 'slide-droite-gauche' : 'slide-gauche-droite'
    );

    const nouvelleDate = new Date(dateActuelle);
    nouvelleDate.setDate(nouvelleDate.getDate() + decalage * 7);
    setDateActuelle(nouvelleDate);
  };

  return (
    <section className="page-slide page-calendrier">

      <div className="barre-semaine">

        <button
          className="barre-semaine__fleche barre-semaine__fleche--gauche"
          onClick={() => changerSemaine(-1)}
        >
            <img src="/icons/arrow-right.svg" alt="Semaine précédente" />
        </button>

        <div
            key={dateActuelle.getTime()}
            className={`barre-semaine__dates ${sensAnimation}`}
        >
          <span>Semaine du</span>
          <strong>
            {debutSemaine.getMonth() === finSemaine.getMonth()
              ? `${debutSemaine.getDate()} au ${formatDate(finSemaine)}`
              : `${formatDate(debutSemaine)} au ${formatDate(finSemaine)}`}
          </strong>
        </div>

        <button
          className="barre-semaine__fleche barre-semaine__fleche--droite"
          onClick={() => changerSemaine(1)}
        >
            <img src= "/icons/arrow-right.svg" alt="Semaine suivante" />
        </button>

      </div>

    </section>
  );
}

export default Calendrier;