import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Play, Trash2, X } from 'lucide-react'
import { convertHeicToJpeg, isHeicFile } from '../imageUtils'
import { ajouterMedia, lireMedias, supprimerMedia } from '../mediaStorage'

function verifierImage(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(blob)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Image illisible'))
    }
    image.src = url
  })
}

async function preparerMedia(fichier) {
  const nom = fichier.name.toLowerCase()
  const image = fichier.type.startsWith('image/') ||
    /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(nom)
  const video = fichier.type.startsWith('video/') ||
    /\.(mp4|mov|m4v|webm|3gp)$/i.test(nom)

  if (!image && !video) throw new Error('Format non pris en charge')
  if (video) {
    const type = fichier.type.startsWith('video/') ? fichier.type : (
      nom.endsWith('.mov') ? 'video/quicktime' :
      nom.endsWith('.webm') ? 'video/webm' :
      nom.endsWith('.3gp') ? 'video/3gpp' : 'video/mp4'
    )
    return { blob: fichier.type === type ? fichier : fichier.slice(0, fichier.size, type), type: 'video' }
  }

  try {
    return { blob: await verifierImage(fichier), type: 'image' }
  } catch (error) {
    if (!isHeicFile(fichier)) throw error
    const converted = await convertHeicToJpeg(fichier)
    return { blob: await verifierImage(converted), type: 'image' }
  }
}

function VignetteMedia({ media, onOuvrir, onSupprimer }) {
  const gesteRef = useRef(null)
  const ignorerClicRef = useRef(false)
  const [illisible, setIllisible] = useState(false)

  function annulerAppui() {
    if (gesteRef.current) window.clearTimeout(gesteRef.current.timer)
    gesteRef.current = null
  }

  useEffect(() => () => annulerAppui(), [])

  return (
    <button
      type="button"
      className="calendrier__media"
      aria-label={`Ouvrir ${media.nom}. Maintenir appuyé pour retirer.`}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return
        ignorerClicRef.current = false
        const geste = { x: event.clientX, y: event.clientY, timer: null }
        geste.timer = window.setTimeout(() => {
          gesteRef.current = null
          ignorerClicRef.current = true
          onSupprimer(media)
        }, 600)
        gesteRef.current = geste
      }}
      onPointerMove={(event) => {
        const geste = gesteRef.current
        if (geste && Math.hypot(event.clientX - geste.x, event.clientY - geste.y) > 10) {
          annulerAppui()
        }
      }}
      onPointerUp={annulerAppui}
      onPointerCancel={annulerAppui}
      onPointerLeave={annulerAppui}
      onContextMenu={(event) => event.preventDefault()}
      onClick={() => {
        if (ignorerClicRef.current) {
          ignorerClicRef.current = false
          return
        }
        onOuvrir(media)
      }}
    >
      {illisible ? (
        <span className="calendrier__media-erreur">Aperçu indisponible</span>
      ) : media.type === 'video' ? (
        <video src={media.url} preload="metadata" muted playsInline onError={() => setIllisible(true)} />
      ) : (
        <img src={media.url} alt="" draggable="false" onError={() => setIllisible(true)} />
      )}
      {media.type === 'video' && !illisible && <Play className="calendrier__media-lecture" aria-hidden="true" />}
    </button>
  )
}

function MediasCalendrier({ profileId, date }) {
  const [medias, setMedias] = useState([])
  const [chargement, setChargement] = useState(true)
  const [importEnCours, setImportEnCours] = useState(false)
  const [erreur, setErreur] = useState('')
  const [mediaOuvertId, setMediaOuvertId] = useState(null)
  const mediaOuvert = medias.find((media) => media.id === mediaOuvertId)
  const urlsRef = useRef(new Set())
  const monteRef = useRef(false)
  const fermerRef = useRef(null)

  useEffect(() => {
    let actif = true
    let version = 0
    monteRef.current = true

    function charger() {
      const versionCourante = ++version
      lireMedias(profileId, date).then((enregistres) => {
        if (!actif || versionCourante !== version) return
        urlsRef.current.forEach((url) => URL.revokeObjectURL(url))
        urlsRef.current.clear()
        const charges = enregistres
          .sort((a, b) => a.ordre - b.ordre)
          .map((media) => {
            const url = URL.createObjectURL(media.blob)
            urlsRef.current.add(url)
            return { ...media, url }
          })
        setMedias(charges)
        setChargement(false)
      }).catch((error) => {
        console.error('Impossible de charger les médias', error)
        if (actif && versionCourante === version) {
          setErreur('Impossible de charger les médias de cette journée.')
          setChargement(false)
        }
      })
    }

    function actualiser(event) {
      if (event.detail.profileId === profileId && event.detail.date === date) {
        charger()
      }
    }

    charger()
    window.addEventListener('cavaluma-medias-modifies', actualiser)
    const urls = urlsRef.current
    return () => {
      actif = false
      monteRef.current = false
      window.removeEventListener('cavaluma-medias-modifies', actualiser)
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [profileId, date])

  useEffect(() => {
    if (!mediaOuvertId) return
    const elementPrecedent = document.activeElement
    fermerRef.current?.focus()
    const fermer = (event) => {
      if (event.key === 'Escape') setMediaOuvertId(null)
    }
    document.addEventListener('keydown', fermer)
    return () => {
      document.removeEventListener('keydown', fermer)
      elementPrecedent?.focus()
    }
  }, [mediaOuvertId])

  function signalerModification() {
    window.dispatchEvent(new CustomEvent('cavaluma-medias-modifies', {
      detail: { profileId, date },
    }))
  }

  async function importer(event) {
    const fichiers = Array.from(event.target.files)
    event.target.value = ''
    if (!fichiers.length || !profileId) return
    setImportEnCours(true)
    setErreur('')
    const erreurs = []
    let ajoutEffectue = false

    for (const [index, fichier] of fichiers.entries()) {
      try {
        const contenu = await preparerMedia(fichier)
        const media = {
          id: globalThis.crypto?.randomUUID?.() ??
            `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          profileId,
          date,
          nom: fichier.name,
          ordre: Date.now() + index / 1000,
          ...contenu,
        }
        await ajouterMedia(media)
        ajoutEffectue = true
      } catch (error) {
        console.error(`Impossible d'importer ${fichier.name}`, error)
        erreurs.push(fichier.name)
      }
    }

    if (ajoutEffectue) signalerModification()
    const message = erreurs.length
      ? `Impossible d’importer : ${erreurs.join(', ')}. Vérifie le format et l’espace disponible.`
      : ''
    if (monteRef.current) {
      setErreur(message)
      setImportEnCours(false)
    } else if (message) {
      window.alert(message)
    }
  }

  async function retirer(media) {
    if (!window.confirm(`Retirer « ${media.nom} » de cette journée ?`)) return
    try {
      await supprimerMedia(media.id)
      if (monteRef.current) {
        setMediaOuvertId(null)
        setErreur('')
      }
      signalerModification()
    } catch (error) {
      console.error('Impossible de retirer le média', error)
      if (monteRef.current) setErreur('Impossible de retirer ce média. Réessaie.')
      else window.alert('Impossible de retirer ce média. Réessaie.')
    }
  }

  return (
    <section className="calendrier__medias" aria-label="Médias du jour">
      <div className="calendrier__medias-entete">
        <h3>Médias</h3>
        <label className={`calendrier__medias-ajouter ${chargement || importEnCours ? 'calendrier__medias-ajouter--inactif' : ''}`}>
          {importEnCours ? 'Import en cours…' : '+ Ajouter'}
          <input
            type="file"
            accept="image/*,video/*,.heic,.heif,.mov,.m4v,.3gp"
            multiple
            disabled={!profileId || chargement || importEnCours}
            onChange={importer}
          />
        </label>
      </div>
      <p className="calendrier__medias-aide">
        Stockés sur cet appareil. Maintiens un média appuyé pour le retirer.
      </p>
      {erreur && <p className="calendrier__medias-erreur" role="alert">{erreur}</p>}
      <div className="calendrier__medias-grille">
        {medias.map((media) => (
          <VignetteMedia
            key={media.id}
            media={media}
            onOuvrir={(element) => {
              setErreur('')
              setMediaOuvertId(element.id)
            }}
            onSupprimer={retirer}
          />
        ))}
      </div>
      {mediaOuvert && createPortal(
        <div
          className="calendrier__media-fond"
          role="dialog"
          aria-modal="true"
          aria-label={mediaOuvert.nom}
          onKeyDown={(event) => {
            if (event.key !== 'Tab') return
            const elements = Array.from(event.currentTarget.querySelectorAll('button, video[controls]'))
            const premier = elements[0]
            const dernier = elements[elements.length - 1]
            if (event.shiftKey && document.activeElement === premier) {
              event.preventDefault()
              dernier.focus()
            } else if (!event.shiftKey && document.activeElement === dernier) {
              event.preventDefault()
              premier.focus()
            }
          }}
        >
          <div className="calendrier__media-actions">
            <button type="button" onClick={() => retirer(mediaOuvert)} aria-label="Retirer ce média">
              <Trash2 size={22} />
            </button>
            <button ref={fermerRef} type="button" onClick={() => setMediaOuvertId(null)} aria-label="Fermer">
              <X size={25} />
            </button>
          </div>
          {mediaOuvert.type === 'video' ? (
            <video src={mediaOuvert.url} controls playsInline tabIndex={0} onError={() => setErreur('Cette vidéo ne peut pas être lue sur cet appareil.')} />
          ) : (
            <img src={mediaOuvert.url} alt={mediaOuvert.nom} />
          )}
          {erreur && <p className="calendrier__media-dialogue-erreur" role="alert">{erreur}</p>}
        </div>,
        document.body,
      )}
    </section>
  )
}

export default MediasCalendrier
