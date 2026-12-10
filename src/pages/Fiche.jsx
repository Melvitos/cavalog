import './Fiche.css';

import FicheChamp from '../components/FicheChamp'

function Fiche({
  selectedProfile,
  onClose,
  onUpdateProfile,
  maxProfileNameLength,
  onNameLimitReached,
}) {
  return (
    <section className="page-fiche">
      <button
        className="bouton-retour-fiche"
        onClick={onClose}
      >
        <img src="/icons/arrow-right.svg" alt="" />
      </button>

      <div className="page-fiche__contenu">
        <FicheChamp
          label="Nom"
          value={selectedProfile?.name}
          maxLength={maxProfileNameLength}
          onLimitReached={onNameLimitReached}
          onChange={(value) => onUpdateProfile('name', value)}
        />

        <FicheChamp
          label="Race"
          value={selectedProfile?.race}
          onChange={(value) => onUpdateProfile('race', value)}
        />

        <FicheChamp
          label="Âge"
          value={selectedProfile?.age}
          onChange={(value) => onUpdateProfile('age', value)}
        />

        <FicheChamp
          label="Taille"
          value={selectedProfile?.taille}
          onChange={(value) => onUpdateProfile('taille', value)}
        />

        <FicheChamp
          label="Robe"
          value={selectedProfile?.robe}
          onChange={(value) => onUpdateProfile('robe', value)}
        />

        <FicheChamp
          label="Poids"
          value={selectedProfile?.poids}
          onChange={(value) => onUpdateProfile('poids', value)}
        />

        <FicheChamp
          label="Contacts"
          value={selectedProfile?.contacts}
          onChange={(value) => onUpdateProfile('contacts', value)}
          multiline
        />

        <FicheChamp
          label="Antécédents médicaux"
          value={selectedProfile?.antecedentsMedicaux}
          onChange={(value) => onUpdateProfile('antecedentsMedicaux', value)}
          multiline
        />

        <FicheChamp
          label="Maladies"
          value={selectedProfile?.maladies}
          onChange={(value) => onUpdateProfile('maladies', value)}
          multiline
        />
      </div>
    
    </section>
  )
}

export default Fiche