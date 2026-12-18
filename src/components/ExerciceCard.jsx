
import { useLayoutEffect, useRef } from 'react'
import { trouverNomIcone } from './exerciseIcons'
import './ExerciceCard.css'
import flecheDroite from '../../public/icons/arrow-right.svg?inline'

function ExerciceCard({
  id,
  titre,
  categorie,
  icone: Icone,
  iconeNom,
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
  const titreRef = useRef(null)

  useLayoutEffect(() => {
    const titreElement = titreRef.current
    if (!titreElement) return

    const ajusterTitre = () => {
      titreElement.style.fontSize = '18px'

      const largeurDisponible = titreElement.clientWidth
      const largeurTexte = titreElement.scrollWidth

      if (largeurTexte > largeurDisponible && largeurTexte > 0) {
        const nouvelleTaille = Math.max(
          10,
          (18 * largeurDisponible) / largeurTexte,
        )
        titreElement.style.fontSize = `${nouvelleTaille}px`
      }
    }

    ajusterTitre()

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', ajusterTitre)
      return () => window.removeEventListener('resize', ajusterTitre)
    }

    const observer = new ResizeObserver(ajusterTitre)
    observer.observe(titreElement)

    return () => observer.disconnect()
  }, [titre, modeAjoutCalendrier])

  if (!visible) return null

  const IconeValide =
    typeof Icone === 'function' ||
    (Icone && typeof Icone === 'object' && Icone.$$typeof)
      ? Icone
      : null

  return (
    <div className={`exercice-card${modeAjoutCalendrier ? ' exercice-card--ajouter' : ''}`}>
      <div className="exercice-card__icone">
        {IconeValide && <IconeValide size={32} />}
      </div>

      <div className="exercice-card__infos">
        <h3 ref={titreRef}>{titre}</h3>
        <p>{categorie}</p>
      </div>

      <button
  className={`exercice-card__details ${
    modeAjoutCalendrier ? 'exercice-card__details--ajouter' : ''
  }`}
  aria-label={
    modeAjoutCalendrier
      ? `Ajouter ${titre} au calendrier`
      : `Voir les détails de ${titre}`
  }
  onClick={() => {
    const exercice = {
      id,
      titre,
      categorie,
      icone: IconeValide,
      iconeNom: trouverNomIcone(IconeValide, iconeNom),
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
    <img src={flecheDroite} alt="" draggable="false" />
  )}
</button>
    </div>
  )
}

export default ExerciceCard
