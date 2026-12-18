import { useRef } from 'react'
import { ClipboardList, HeartPulse, Pencil } from 'lucide-react'
import FicheChamp from '../components/FicheChamp'
import ContactsProfil from '../components/ContactsProfil'
import './Fiche.css'
import flecheDroite from '../../public/icons/arrow-right.svg?inline'
import iconeGalerie from '../../public/icons/galerie.svg?inline'

function Fiche({
  selectedProfile,
  isOpen,
  onClose,
  onUpdateProfile,
  onChangerPhotoProfil,
  erreurPhotoProfil,
  maxProfileNameLength,
  onNameLimitReached,
}) {
  const nomRef = useRef(null)

  return (
    <section className={`page-fiche ${isOpen ? 'page-fiche--ouverte' : ''}`}>
      <button className="bouton-retour-fiche" onClick={onClose} type="button" aria-label="Retour à l’accueil">
        <img src={flecheDroite} alt="" />
      </button>

      <div className="page-fiche__contenu">
        <div className="page-fiche__interieur">
          <header className="fiche-entete">
            <div className="fiche-entete__texte">
              <h1>Fiche du cheval</h1>
              <div className="fiche-entete__nom">
                <p>{selectedProfile?.name || 'Mon cheval'}</p>
                <button type="button" className="fiche-entete__modifier-nom" onClick={() => nomRef.current?.focus()} aria-label="Modifier le nom">
                  <Pencil size={17} aria-hidden="true" />
                </button>
              </div>
            </div>
            <button type="button" className="fiche-entete__portrait" onClick={onChangerPhotoProfil} aria-label="Changer la photo de profil">
              {selectedProfile?.imageUrl ? (
                <img src={selectedProfile.imageUrl} alt="" />
              ) : (
                <span>{selectedProfile?.name?.trim().charAt(0).toUpperCase() || 'C'}</span>
              )}
              <span className="fiche-entete__galerie" aria-hidden="true"><img src={iconeGalerie} alt="" /></span>
            </button>
          </header>

          {erreurPhotoProfil && <p className="fiche-photo-erreur" role="alert">{erreurPhotoProfil}</p>}

          <section className="fiche-section" aria-labelledby="fiche-section-identite">
            <div className="fiche-section__titre">
              <span className="fiche-section__icone"><ClipboardList size={20} aria-hidden="true" /></span>
              <h2 id="fiche-section-identite">Identité</h2>
            </div>
            <div className="fiche-section__grille">
              <FicheChamp
                label="Nom"
                value={selectedProfile?.name}
                maxLength={maxProfileNameLength}
                onLimitReached={onNameLimitReached}
                onChange={(value) => onUpdateProfile('name', value)}
                inputRef={nomRef}
                large
              />
              <FicheChamp
                label="Race"
                value={selectedProfile?.race}
                onChange={(value) => onUpdateProfile('race', value)}
                large
              />
              <FicheChamp
                label="Date de naissance"
                type="date"
                value={selectedProfile?.dateNaissance}
                onChange={(value) => onUpdateProfile('dateNaissance', value)}
                large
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
            </div>
          </section>

          <section className="fiche-section" aria-labelledby="fiche-section-contacts">
            <ContactsProfil
              contacts={selectedProfile?.contactsListe ?? []}
              onChange={(contacts) => onUpdateProfile('contactsListe', contacts)}
            />
          </section>

          <section className="fiche-section" aria-labelledby="fiche-section-sante">
            <div className="fiche-section__titre">
              <span className="fiche-section__icone"><HeartPulse size={20} aria-hidden="true" /></span>
              <h2 id="fiche-section-sante">Santé</h2>
            </div>
            <div className="fiche-section__champs">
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
        </div>
      </div>
    </section>
  )
}

export default Fiche