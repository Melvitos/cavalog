import './ExerciceCard.css';
import { ArrowLeftRight } from 'lucide-react';


function ExerciceCard() {
  return (
    <div className="exercice-card">

      <div className="exercice-card__icone">
        <ArrowLeftRight size={32} />
      </div>

      <div className="exercice-card__infos">
        <h3>Transitions</h3>
        <p>Dressage</p>
      </div>

        <button className="exercice-card__details">
            <img src="/icons/arrow-right.svg" alt="" />
        </button>

    </div>
  );
}

export default ExerciceCard;