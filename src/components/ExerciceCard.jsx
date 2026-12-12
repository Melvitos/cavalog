
import './ExerciceCard.css'

function ExerciceCard({
  id,
  titre,
  categorie,
  icone: Icone,
  visible,
  onDetails,
  modeAjoutCalendrier = false,
  onAjouter,
  objectif,
  deroulement,
  difficulte,
  duree,
  materiel,
  allure,
}) {
  if (!visible) return null

  return (
    <div className="exercice-card">
      <div className="exercice-card__icone">
        {Icone && <Icone size={32} />}
      </div>

      <div className="exercice-card__infos">
        <h3>{titre}</h3>
        <p>{categorie}</p>
      </div>

      <button
  className="exercice-card__details"
  onClick={() => {
    const exercice = {
      id,
      titre,
      categorie,
      icone: Icone,
      objectif,
      deroulement,
      difficulte,
      duree,
      materiel,
      allure,
    }

    if (modeAjoutCalendrier) {
      onAjouter?.(exercice)
    } else {
      onDetails?.(exercice)
    }
  }}
>
  {modeAjoutCalendrier ? (
    <span className="exercice-card__ajouter">+</span>
  ) : (
    <img src="/icons/arrow-right.svg" alt="" />
  )}
</button>
    </div>
  )
}

export default ExerciceCard
