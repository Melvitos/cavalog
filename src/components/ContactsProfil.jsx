import { useState } from 'react'
import { NotebookPen, Pencil, Phone, Plus, Trash2 } from 'lucide-react'
import { normaliserTelephone } from '../contacts.js'

function ContactsProfil({ contacts, onChange }) {
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [contactModifie, setContactModifie] = useState(null)
  const [nom, setNom] = useState('')
  const [telephone, setTelephone] = useState('')
  const [erreur, setErreur] = useState('')

  function ouvrirFormulaire(contact = null) {
    setContactModifie(contact?.id ?? null)
    setNom(contact?.nom ?? '')
    setTelephone(contact?.telephone ?? '')
    setErreur('')
    setFormulaireOuvert(true)
  }

  function enregistrer(event) {
    event.preventDefault()
    const nomNettoye = nom.trim()
    const numero = telephone.trim()
    if (!nomNettoye || !normaliserTelephone(numero)) {
      setErreur('Renseigne un nom et un numéro de téléphone valide.')
      return
    }

    if (contactModifie !== null) {
      onChange(contacts.map((contact) =>
        contact.id === contactModifie ? { ...contact, nom: nomNettoye, telephone: numero } : contact,
      ))
    } else {
      const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
      onChange([...contacts, { id, nom: nomNettoye, telephone: numero }])
    }
    setFormulaireOuvert(false)
    setErreur('')
  }

  function supprimer(contact) {
    if (!window.confirm(`Supprimer le contact « ${contact.nom} » ?`)) return
    onChange(contacts.filter((item) => item.id !== contact.id))
    if (contactModifie === contact.id) setFormulaireOuvert(false)
  }

  const formulaire = formulaireOuvert && (
    <form
      className={`fiche-contacts__formulaire ${contactModifie !== null ? 'fiche-contacts__formulaire--edition' : ''}`}
      onSubmit={enregistrer}
    >
      {contactModifie === null && <h3>Nouveau contact</h3>}
      <div className="fiche-champ">
        <label htmlFor="fiche-contact-nom">Nom</label>
        <input id="fiche-contact-nom" value={nom} onChange={(event) => setNom(event.target.value)} autoComplete="name" />
      </div>
      <div className="fiche-champ">
        <label htmlFor="fiche-contact-telephone">Numéro de téléphone</label>
        <input id="fiche-contact-telephone" type="tel" inputMode="tel" value={telephone} onChange={(event) => setTelephone(event.target.value)} autoComplete="tel" />
      </div>
      {erreur && <p className="fiche-contacts__erreur" role="alert">{erreur}</p>}
      <div className="fiche-contacts__boutons">
        <button type="button" className="fiche-contacts__annuler" onClick={() => setFormulaireOuvert(false)}>Annuler</button>
        <button type="submit" className="fiche-contacts__enregistrer">Enregistrer</button>
      </div>
    </form>
  )

  return (
    <div className="fiche-contacts">
      <div className="fiche-section__titre">
        <span className="fiche-section__icone"><NotebookPen size={20} aria-hidden="true" /></span>
        <h2 id="fiche-section-contacts">Contacts</h2>
        {contacts.length > 0 && (
          <button
            type="button"
            className="fiche-contacts__ajouter-icone"
            onClick={() => ouvrirFormulaire()}
            aria-label="Ajouter un contact"
            disabled={formulaireOuvert}
          >
            <Plus size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      {contacts.length > 0 && (
        <ul className="fiche-contacts__liste">
          {contacts.map((contact) => {
            const numero = normaliserTelephone(contact.telephone)
            return (
              <li className="fiche-contacts__contact" key={contact.id}>
                {formulaireOuvert && contactModifie === contact.id ? formulaire : (
                  <>
                    <div className="fiche-contacts__infos">
                      <strong>{contact.nom}</strong>
                      <span>{contact.telephone}</span>
                      {!numero && <span className="fiche-contacts__erreur">Numéro invalide</span>}
                    </div>
                    <div className="fiche-contacts__actions">
                      {numero && (
                        <a className="fiche-contacts__appeler" href={`tel:${numero}`} aria-label={`Appeler ${contact.nom}`}>
                          <Phone size={18} aria-hidden="true" />
                        </a>
                      )}
                      <button type="button" className="fiche-contacts__icone" onClick={() => ouvrirFormulaire(contact)} aria-label={`Modifier ${contact.nom}`} disabled={formulaireOuvert}>
                        <Pencil size={17} aria-hidden="true" />
                      </button>
                      <button type="button" className="fiche-contacts__icone" onClick={() => supprimer(contact)} aria-label={`Supprimer ${contact.nom}`}>
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {formulaireOuvert && contactModifie === null && formulaire}
      {!formulaireOuvert && contacts.length === 0 && (
        <button type="button" className="fiche-contacts__ajouter" onClick={() => ouvrirFormulaire()}>
          <Plus size={18} aria-hidden="true" /> Ajouter un contact
        </button>
      )}
    </div>
  )
}

export default ContactsProfil
