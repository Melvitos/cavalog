import { useState } from 'react'
import emailjs from '@emailjs/browser'
import packageJson from '../../package.json'
import './Signalement.css'

const SERVICE_ID = 'cavaluma_outlook'
const TEMPLATE_ID = 'template_cavaluma_signal'
const PUBLIC_KEY = 'PZsTEUTgeCo_Re36x'
const COOLDOWN_MS = 60 * 1000
const DAILY_LIMIT = 5
const HISTORY_KEY = 'cavaluma-historique-signalements'

function lireHistoriqueEnvois() {
  try {
    const historique = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    return Array.isArray(historique) ? historique : []
  } catch {
    return []
  }
}

function enregistrerEnvoi() {
  const maintenant = Date.now()
  const historique = lireHistoriqueEnvois()
    .filter((timestamp) => maintenant - timestamp < 24 * 60 * 60 * 1000)
  localStorage.setItem(HISTORY_KEY, JSON.stringify([...historique, maintenant]))
}

function obtenirInformationsAppareil() {
  const largeur = window.screen?.width || window.innerWidth
  const hauteur = window.screen?.height || window.innerHeight
  const plateforme = navigator.platform || 'Plateforme inconnue'
  return `${plateforme} - ${navigator.userAgent} (${largeur}x${hauteur})`
}

function redimensionnerCapture(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      const ratio = Math.min(1, 1280 / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * ratio))
      canvas.height = Math.max(1, Math.round(image.height * ratio))
      const contexte = canvas.getContext('2d')

      if (!contexte) {
        URL.revokeObjectURL(url)
        reject(new Error('Impossible de traiter la capture.'))
        return
      }

      contexte.drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.75))
    }

    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Cette capture est illisible.'))
    }
    image.src = url
  })
}

function Signalement({ onRetour }) {
  const [type, setType] = useState('')
  const [page, setPage] = useState('')
  const [description, setDescription] = useState('')
  const [capture, setCapture] = useState(null)
  const [capturePreview, setCapturePreview] = useState('')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [erreur, setErreur] = useState('')

  function choisirCapture(event) {
    const file = event.currentTarget.files?.[0]
    setErreur('')

    if (!file) {
      setCapture(null)
      setCapturePreview('')
      return
    }

    if (!file.type.startsWith('image/')) {
      setCapture(null)
      setCapturePreview('')
      setErreur('Veuillez choisir un fichier image.')
      event.currentTarget.value = ''
      return
    }

    if (file.size > 8 * 1024 * 1024) {
      setCapture(null)
      setCapturePreview('')
      setErreur('La capture ne doit pas dépasser 8 Mo.')
      event.currentTarget.value = ''
      return
    }

    setCapture(file)
    setCapturePreview(URL.createObjectURL(file))
  }

  function supprimerCapture() {
    if (capturePreview) URL.revokeObjectURL(capturePreview)
    setCapture(null)
    setCapturePreview('')
  }

  async function envoyerSignalement(event) {
    event.preventDefault()
    if (envoiEnCours) return

    setErreur('')
    setConfirmation('')

    if (!type || !page || description.trim().length < 10) {
      setErreur('Choisissez le type et la page, puis décrivez le problème (10 caractères minimum).')
      return
    }

    const maintenant = Date.now()
    const historique = lireHistoriqueEnvois()
      .filter((timestamp) => maintenant - timestamp < 24 * 60 * 60 * 1000)
    const dernierEnvoi = historique.at(-1)

    if (dernierEnvoi && maintenant - dernierEnvoi < COOLDOWN_MS) {
      const secondes = Math.ceil((COOLDOWN_MS - (maintenant - dernierEnvoi)) / 1000)
      setErreur(`Veuillez patienter ${secondes}s avant un nouvel envoi.`)
      return
    }

    if (historique.length >= DAILY_LIMIT) {
      setErreur('La limite de 5 signalements sur 24 heures est atteinte.')
      return
    }

    setEnvoiEnCours(true)

    try {
      let screenshot = ''
      if (capture) screenshot = await redimensionnerCapture(capture)

      await emailjs.send(
        SERVICE_ID,
        TEMPLATE_ID,
        {
          type,
          page,
          description: description.trim(),
          app_version: packageJson.version,
          device: obtenirInformationsAppareil(),
          date: new Date().toISOString(),
          screenshot,
          screenshot_name: capture?.name || '',
        },
        { publicKey: PUBLIC_KEY },
      )

      enregistrerEnvoi()
      setConfirmation('Merci ! Votre signalement a bien été envoyé.')
      setType('')
      setPage('')
      setDescription('')
      supprimerCapture()
    } catch {
      setErreur('Impossible d’envoyer le signalement. Vérifiez votre connexion puis réessayez.')
    } finally {
      setEnvoiEnCours(false)
    }
  }

  return (
    <section className="page-signalement" aria-labelledby="titre-signalement">
      <button
        className="signalement__retour"
        type="button"
        onClick={onRetour}
        aria-label="Retour"
      >
        ×
      </button>

      <form className="signalement__formulaire" onSubmit={envoyerSignalement}>
        <h1 id="titre-signalement">Signaler un problème</h1>
        <p className="signalement__intro">
          Merci de m'aider à améliorer l'appli !
        </p>

        <label>
          Type de signalement
          <select value={type} onChange={(event) => setType(event.target.value)} disabled={envoiEnCours}>
            <option value="">Sélectionner</option>
            <option value="Bug">Bug</option>
            <option value="Problème d’affichage">Problème d’affichage</option>
            <option value="Suggestion">Suggestion</option>
            <option value="Autre">Autre</option>
          </select>
        </label>

        <label>
          Page concernée
          <select value={page} onChange={(event) => setPage(event.target.value)} disabled={envoiEnCours}>
            <option value="">Sélectionner</option>
            <option value="Sélection du profil">Sélection du profil</option>
            <option value="Accueil">Accueil</option>
            <option value="Fiche du cheval">Fiche du cheval</option>
            <option value="Calendrier">Calendrier</option>
            <option value="Exercices">Exercices</option>
            <option value="Exercice en cours">Exercice en cours</option>
            <option value="Autre">Autre</option>
          </select>
        </label>

        <label>
          Description détaillée
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Que s’est-il passé ?"
            minLength={10}
            maxLength={3000}
            disabled={envoiEnCours}
          />
        </label>

        <label className="signalement__capture">
          Capture d’écran (facultatif)
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={choisirCapture}
            disabled={envoiEnCours}
          />
        </label>

        {capturePreview && (
          <div className="signalement__aperçu">
            <img src={capturePreview} alt="Aperçu de la capture" />
            <button type="button" onClick={supprimerCapture} disabled={envoiEnCours}>
              Supprimer
            </button>
          </div>
        )}

        {erreur && <p className="signalement__erreur" role="alert">{erreur}</p>}
        {confirmation && (
          <p className="signalement__confirmation" role="status">{confirmation}</p>
        )}

        <button
          className="signalement__envoyer"
          type="submit"
          disabled={envoiEnCours}
        >
          {envoiEnCours ? 'Envoi en cours…' : 'Envoyer le signalement'}
        </button>
      </form>
    </section>
  )
}

export default Signalement
