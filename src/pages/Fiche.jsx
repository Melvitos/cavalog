import FicheChamp from '../components/FicheChamp'
import './Fiche.css'

function Fiche({
  selectedProfile,
  isOpen,
  onClose,
  onUpdateProfile,
  maxProfileNameLength,
  onNameLimitReached,
}) {
  return (
    <section className={`page-fiche ${isOpen ? 'page-fiche--ouverte' : ''}`}>
      <button className="bouton-retour-fiche" onClick={onClose} type="button">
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
  label="Date de naissance"
  type="date"
  value={selectedProfile?.dateNaissance}
  onChange={(value) => onUpdateProfile('dateNaissance', value)}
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