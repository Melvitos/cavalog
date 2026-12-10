
import './ExerciceCard.css';

function ExerciceCard({ titre, categorie, icone: Icone, visible }) {
  
  if (!visible) return null;

  return (
    <div className="exercice-card">

      <div className="exercice-card__icone">
        {Icone && <Icone size={32} />}
      </div>

      <div className="exercice-card__infos">
        <h3>{titre}</h3>
        <p>{categorie}</p>
      </div>

      <button className="exercice-card__details">
        <img src="/icons/arrow-right.svg" alt="" />
      </button>

    </div>
  );
}

export default ExerciceCard;
