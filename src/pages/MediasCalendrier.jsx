import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { Pause, Play, Trash2, X, ZoomIn, ZoomOut } from 'lucide-react'
import { convertHeicToJpeg, isHeicFile } from '../imageUtils'
import { ajouterMedia, enregistrerVignetteMedia, lireMedias, supprimerMedia } from '../mediaStorage'
import { useRetourAndroid } from '../retourAndroid'
import { limiterPositionMedia, positionZoomMedia } from './zoomMedias'

const orientationMedias = registerPlugin('OrientationMedias')
let changementOrientation = Promise.resolve()

function reglerOrientation(visionneuseOuverte) {
  if (Capacitor.getPlatform() !== 'android') return
  changementOrientation = changementOrientation
    .then(() => visionneuseOuverte ? orientationMedias.autoriserRotation() : orientationMedias.verrouillerPortrait())
    .catch((error) => {
      console.error('Impossible de modifier l’orientation', error)
      window.alert(visionneuseOuverte
        ? 'Impossible d’activer la rotation des médias.'
        : 'Impossible de rétablir l’orientation portrait.')
    })
}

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

function extraireVignetteVideo(blob, signal) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const video = document.createElement('video')
    let termine = false
    let captureEnCours = false
    const timer = window.setTimeout(() => finir(new Error('Délai de génération de la vignette dépassé')), 15000)

    function finir(error, vignette) {
      if (termine) return
      termine = true
      window.clearTimeout(timer)
      signal.removeEventListener('abort', annuler)
      video.onloadedmetadata = null
      video.onloadeddata = null
      video.onseeked = null
      video.onerror = null
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
      if (error) reject(error)
      else resolve(vignette)
    }

    function annuler() {
      finir(new DOMException('Génération annulée', 'AbortError'))
    }

    function capturer() {
      if (termine || captureEnCours || video.seeking || video.readyState < 2) return
      const { videoWidth, videoHeight } = video
      if (!videoWidth || !videoHeight) {
        finir(new Error('Dimensions de la vidéo indisponibles'))
        return
      }
      const ratio = Math.min(1, 320 / Math.max(videoWidth, videoHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(videoWidth * ratio))
      canvas.height = Math.max(1, Math.round(videoHeight * ratio))
      const contexte = canvas.getContext('2d')
      if (!contexte) {
        finir(new Error('Canvas indisponible'))
        return
      }
      try {
        captureEnCours = true
        contexte.drawImage(video, 0, 0, canvas.width, canvas.height)
        canvas.toBlob((vignette) => {
          if (vignette) finir(null, vignette)
          else finir(new Error('Impossible de créer la vignette'))
        }, 'image/jpeg', 0.8)
      } catch (error) {
        finir(error)
      }
    }

    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.onloadedmetadata = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        try {
          video.currentTime = Math.min(1, video.duration / 2)
        } catch (error) {
          finir(error)
        }
      }
    }
    video.onloadeddata = capturer
    video.onseeked = capturer
    video.onerror = () => finir(new Error('Vidéo illisible pour la vignette'))
    if (signal.aborted) {
      annuler()
      return
    }
    signal.addEventListener('abort', annuler, { once: true })
    video.src = url
    video.load()
  })
}

function ApercuVideo({ media }) {
  const [apercu, setApercu] = useState({ url: '', erreur: false })

  useEffect(() => {
    const controleur = new AbortController()
    let url = ''

    async function chargerVignette() {
      try {
        const vignette = media.vignette || await extraireVignetteVideo(media.blob, controleur.signal)
        if (controleur.signal.aborted) return
        url = URL.createObjectURL(vignette)
        setApercu({ url, erreur: false })
        if (!media.vignette) {
          try {
            await enregistrerVignetteMedia(media.id, vignette)
          } catch (error) {
            console.error('Impossible de sauvegarder la vignette vidéo', error)
          }
        }
      } catch (error) {
        if (controleur.signal.aborted) return
        console.error('Impossible de créer la vignette vidéo', error)
        setApercu({ url: '', erreur: true })
      }
    }

    chargerVignette()
    return () => {
      controleur.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [media.id, media.blob, media.vignette])

  if (apercu.erreur) {
    return <span className="calendrier__media-erreur">Aperçu vidéo indisponible</span>
  }
  if (!apercu.url) {
    return <span className="calendrier__media-erreur">Préparation de l’aperçu…</span>
  }
  return (
    <>
      <img src={apercu.url} alt="" draggable="false" onError={() => setApercu({ url: '', erreur: true })} />
      <Play className="calendrier__media-lecture" aria-hidden="true" />
    </>
  )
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
      onClick={(event) => {
        if (ignorerClicRef.current) {
          ignorerClicRef.current = false
          return
        }
        onOuvrir(media, event.currentTarget)
      }}
    >
      {illisible ? (
        <span className="calendrier__media-erreur">Aperçu indisponible</span>
      ) : media.type === 'video' ? (
        <ApercuVideo key={media.url} media={media} />
      ) : (
        <img src={media.url} alt="" draggable="false" onError={() => setIllisible(true)} />
      )}
    </button>
  )
}

function formaterTemps(secondes) {
  const temps = Number.isFinite(secondes) ? Math.floor(secondes) : 0
  const heures = Math.floor(temps / 3600)
  const minutes = Math.floor((temps % 3600) / 60)
  const secondesRestantes = String(temps % 60).padStart(2, '0')
  return heures ? `${heures}:${String(minutes).padStart(2, '0')}:${secondesRestantes}` : `${minutes}:${secondesRestantes}`
}

function LecteurVideo({ media, actif, videoRef, onLoadedMetadata, onError, onErreurLecture }) {
  const videoLocaleRef = useRef(null)
  const [lecture, setLecture] = useState(false)
  const [temps, setTemps] = useState(0)
  const [duree, setDuree] = useState(0)

  async function basculerLecture() {
    const video = videoLocaleRef.current
    if (video.paused) {
      try {
        await video.play()
      } catch (error) {
        console.error('Impossible de lire la vidéo', error)
        if (videoRef.current === video) onErreurLecture()
      }
    } else {
      video.pause()
    }
  }

  return (
    <div className="calendrier__lecteur">
      <video
        ref={(element) => {
          videoLocaleRef.current = element
          if (actif) videoRef.current = element
        }}
        src={media.url}
        playsInline
        preload="metadata"
        onPlay={() => setLecture(true)}
        onPause={() => setLecture(false)}
        onTimeUpdate={(event) => setTemps(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          setDuree(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)
          onLoadedMetadata()
        }}
        onError={onError}
      />
      {actif && (
        <div className="calendrier__lecteur-commandes">
          <button type="button" onClick={basculerLecture} aria-label={lecture ? 'Mettre en pause' : 'Lire la vidéo'}>
            {lecture ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <span aria-hidden="true">{formaterTemps(temps)}</span>
          <input
            type="range"
            min="0"
            max={duree}
            step="0.1"
            value={Math.min(temps, duree)}
            disabled={!duree}
            aria-label="Position de lecture"
            aria-valuetext={`${formaterTemps(temps)} sur ${formaterTemps(duree)}`}
            onChange={(event) => {
              const position = Number(event.target.value)
              videoLocaleRef.current.currentTime = position
              setTemps(position)
            }}
          />
          <span aria-hidden="true">{formaterTemps(duree)}</span>
        </div>
      )}
    </div>
  )
}

function MediasCalendrier({ profileId, date, retourActif }) {
  const [medias, setMedias] = useState([])
  const [mediasDisponibles, setMediasDisponibles] = useState(false)
  const [chargement, setChargement] = useState(true)
  const [importEnCours, setImportEnCours] = useState(false)
  const [erreur, setErreur] = useState('')
  const [videosIllisibles, setVideosIllisibles] = useState([])
  const [mediaOuvertId, setMediaOuvertId] = useState(null)
  const [decalage, setDecalage] = useState(0)
  const [glissementActif, setGlissementActif] = useState(false)
  const [zoomImage, setZoomImage] = useState({ echelle: 1, x: 0, y: 0 })
  const indexMediaOuvert = medias.findIndex((media) => media.id === mediaOuvertId)
  const mediaOuvert = medias[indexMediaOuvert]
  const urlsRef = useRef(new Set())
  const monteRef = useRef(false)
  const fermerRef = useRef(null)
  const visionneuseRef = useRef(null)
  const vignetteOuverteRef = useRef(null)
  const balayageRef = useRef(null)
  const gesteImageRef = useRef(null)
  const zoomImageRef = useRef({ echelle: 1, x: 0, y: 0 })
  const fenetreRef = useRef(null)
  const videoRef = useRef(null)
  const visionneuseOuverte = Boolean(mediaOuvert)

  useRetourAndroid(retourActif && visionneuseOuverte, () => setMediaOuvertId(null), 30)

  useLayoutEffect(() => {
    const vignette = vignetteOuverteRef.current
    const visionneuse = visionneuseRef.current
    if (!visionneuseOuverte || !vignette || !visionneuse) return
    vignetteOuverteRef.current = null
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !visionneuse.animate) return

    const slide = visionneuse.querySelector('.calendrier__media-slide[aria-hidden="false"]')
    if (!slide) return
    const destination = slide.getBoundingClientRect()
    if (!destination.width || !destination.height || !vignette.width || !vignette.height) return

    const ratio = vignette.ratio || destination.width / destination.height
    const largeur = Math.min(destination.width, destination.height * ratio)
    const hauteur = largeur / ratio
    const echelle = Math.min(vignette.width / largeur, vignette.height / hauteur, 1)
    const x = vignette.left + vignette.width / 2 - (destination.left + destination.width / 2)
    const y = vignette.top + vignette.height / 2 - (destination.top + destination.height / 2)
    const options = { duration: 350, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }
    const animations = [
      visionneuse.animate(
        [{ backgroundColor: 'rgba(0, 0, 0, 0)' }, { backgroundColor: getComputedStyle(visionneuse).backgroundColor }],
        options,
      ),
      slide.animate(
        [
          { transform: `translate(${x}px, ${y}px) scale(${echelle})`, backgroundColor: 'rgba(0, 0, 0, 0)' },
          { transform: 'translate(0, 0) scale(1)', backgroundColor: getComputedStyle(slide).backgroundColor },
        ],
        options,
      ),
      ...Array.from(visionneuse.querySelectorAll(
        '.calendrier__media-actions, .calendrier__media-compteur, .calendrier__lecteur-commandes, .calendrier__media-dialogue-erreur',
      ), (element) => element.animate([{ opacity: 0 }, { opacity: 1 }], options)),
    ]
    return () => animations.forEach((animation) => animation.cancel())
  }, [mediaOuvertId, visionneuseOuverte])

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
        setMediasDisponibles(true)
        setChargement(false)
      }).catch((error) => {
        console.error('Impossible de charger les médias', error)
        if (actif && versionCourante === version) {
          setErreur('Impossible de charger les médias de cette journée.')
          setMediasDisponibles(false)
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
    if (!visionneuseOuverte) return
    document.documentElement.classList.add('calendrier-visionneuse-ouverte')
    reglerOrientation(true)
    const elementPrecedent = document.activeElement
    fermerRef.current?.focus()
    const fermer = (event) => {
      if (event.key === 'Escape') setMediaOuvertId(null)
    }
    document.addEventListener('keydown', fermer)
    return () => {
      document.removeEventListener('keydown', fermer)
      document.documentElement.classList.remove('calendrier-visionneuse-ouverte')
      reglerOrientation(false)
      elementPrecedent?.focus()
    }
  }, [visionneuseOuverte])

  useEffect(() => {
    if (!visionneuseOuverte) return
    function ajusterPosition() {
      const fenetre = fenetreRef.current
      const image = fenetre?.querySelector('.calendrier__media-slide[aria-hidden="false"] img')
      if (!fenetre || !image) return
      const actuel = zoomImageRef.current
      const position = limiterPositionMedia(actuel, actuel.echelle, fenetre.getBoundingClientRect(), {
        largeur: image.naturalWidth,
        hauteur: image.naturalHeight,
      })
      zoomImageRef.current = { echelle: actuel.echelle, ...position }
      setZoomImage(zoomImageRef.current)
    }
    window.addEventListener('resize', ajusterPosition)
    return () => window.removeEventListener('resize', ajusterPosition)
  }, [visionneuseOuverte])

  function naviguerMedia(direction) {
    const suivant = medias[indexMediaOuvert + direction]
    if (!suivant) return
    if (videoRef.current) {
      if (videoRef.current.parentElement.contains(document.activeElement)) {
        fermerRef.current?.focus()
      }
      videoRef.current.pause()
      videoRef.current.currentTime = 0
    }
    setErreur(videosIllisibles.includes(suivant.id) ? 'Cette vidéo ne peut pas être lue sur cet appareil.' : '')
    reinitialiserZoom()
    setMediaOuvertId(suivant.id)
  }

  function appliquerZoom(valeur) {
    zoomImageRef.current = valeur
    setZoomImage(valeur)
  }

  function reinitialiserZoom() {
    gesteImageRef.current = null
    appliquerZoom({ echelle: 1, x: 0, y: 0 })
  }

  function dimensionsImage() {
    const fenetre = fenetreRef.current
    const image = fenetre?.querySelector('.calendrier__media-slide[aria-hidden="false"] img')
    if (!fenetre || !image) return null
    return {
      fenetre: fenetre.getBoundingClientRect(),
      image: { largeur: image.naturalWidth, hauteur: image.naturalHeight },
    }
  }

  function zoomer(echelle, depart, arrivee = depart, initial = zoomImageRef.current) {
    const dimensions = dimensionsImage()
    if (!dimensions) return
    const zoom = Math.max(1, Math.min(4, echelle))
    const position = positionZoomMedia(initial, initial.echelle, zoom, depart, arrivee, dimensions.fenetre, dimensions.image)
    appliquerZoom({ echelle: zoom, ...position })
  }

  function zoomerAuCentre(delta) {
    const dimensions = dimensionsImage()
    if (!dimensions) return
    const { fenetre } = dimensions
    const centre = { x: fenetre.left + fenetre.width / 2, y: fenetre.top + fenetre.height / 2 }
    zoomer(zoomImageRef.current.echelle + delta, centre)
  }

  function commencerDeplacementImage(x, y) {
    gesteImageRef.current = { type: 'deplacement', x, y, initial: zoomImageRef.current }
  }

  function deplacerImage(x, y) {
    const geste = gesteImageRef.current
    const dimensions = dimensionsImage()
    if (geste?.type !== 'deplacement' || !dimensions) return
    const position = limiterPositionMedia({
      x: geste.initial.x + x - geste.x,
      y: geste.initial.y + y - geste.y,
    }, geste.initial.echelle, dimensions.fenetre, dimensions.image)
    appliquerZoom({ echelle: geste.initial.echelle, ...position })
  }

  function pointsPincement(touches) {
    const [a, b] = touches
    return {
      centre: { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 },
      distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    }
  }

  function commencerBalayage(x, y, cible) {
    if (cible.closest('.calendrier__lecteur-commandes')) return
    balayageRef.current = { x, y, horizontal: false }
  }

  function deplacerBalayage(x, y) {
    const geste = balayageRef.current
    if (!geste) return
    const deltaX = x - geste.x
    const deltaY = y - geste.y
    if (!geste.horizontal) {
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 8) return
      if (Math.abs(deltaY) >= Math.abs(deltaX)) {
        balayageRef.current = null
        return
      }
      geste.horizontal = true
      setGlissementActif(true)
    }
    const limite = (deltaX > 0 && indexMediaOuvert === 0) ||
      (deltaX < 0 && indexMediaOuvert === medias.length - 1)
    setDecalage(limite ? deltaX / 4 : deltaX)
  }

  function terminerBalayage(x, annule = false) {
    const geste = balayageRef.current
    balayageRef.current = null
    if (geste?.horizontal && !annule && Math.abs(x - geste.x) >= 50) {
      naviguerMedia(x < geste.x ? 1 : -1)
    }
    setGlissementActif(false)
    setDecalage(0)
  }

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
        <h3
          aria-live="polite"
          aria-label={mediasDisponibles
            ? `${medias.length} média${medias.length === 1 ? '' : 's'} du jour`
            : 'Médias du jour'}
        >
          <span aria-hidden="true">{mediasDisponibles ? medias.length : '–'}</span>{' '}
          {mediasDisponibles && medias.length === 1 ? 'Média' : 'Médias'}
        </h3>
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
      {erreur && <p className="calendrier__medias-erreur" role="alert">{erreur}</p>}
      <div className="calendrier__medias-grille">
        {medias.map((media) => (
          <VignetteMedia
            key={media.id}
            media={media}
            onOuvrir={(element, bouton) => {
              const rectangle = bouton.getBoundingClientRect()
              const apercu = bouton.querySelector('img, video')
              const largeur = apercu?.naturalWidth || apercu?.videoWidth
              const hauteur = apercu?.naturalHeight || apercu?.videoHeight
              vignetteOuverteRef.current = {
                left: rectangle.left,
                top: rectangle.top,
                width: rectangle.width,
                height: rectangle.height,
                ratio: largeur && hauteur ? largeur / hauteur : null,
              }
              setErreur('')
              balayageRef.current = null
              setGlissementActif(false)
              setDecalage(0)
              reinitialiserZoom()
              setMediaOuvertId(element.id)
            }}
            onSupprimer={retirer}
          />
        ))}
      </div>
      {mediaOuvert && createPortal(
        <div
          className="calendrier__media-fond"
          ref={visionneuseRef}
          role="dialog"
          aria-modal="true"
          aria-label={mediaOuvert.nom}
          onKeyDown={(event) => {
            const directions = {
              ArrowLeft: [-40, 0],
              ArrowRight: [40, 0],
              ArrowUp: [0, -40],
              ArrowDown: [0, 40],
            }
            if (event.target.tagName === 'IMG' && zoomImageRef.current.echelle > 1 && directions[event.key]) {
              event.preventDefault()
              const dimensions = dimensionsImage()
              if (!dimensions) return
              const actuel = zoomImageRef.current
              const [x, y] = directions[event.key]
              const position = limiterPositionMedia({ x: actuel.x + x, y: actuel.y + y }, actuel.echelle, dimensions.fenetre, dimensions.image)
              appliquerZoom({ echelle: actuel.echelle, ...position })
              return
            }
            if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && event.target.tagName !== 'INPUT') {
              event.preventDefault()
              naviguerMedia(event.key === 'ArrowLeft' ? -1 : 1)
              return
            }
            if (event.key !== 'Tab') return
            const elements = Array.from(event.currentTarget.querySelectorAll('button:not([disabled]), input:not([disabled]), img[tabindex="0"]'))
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
            {mediaOuvert.type === 'image' && (
              <>
                <button type="button" onClick={() => zoomerAuCentre(-0.5)} disabled={zoomImage.echelle <= 1} aria-label="Dézoomer la photo">
                  <ZoomOut size={22} />
                </button>
                <button type="button" onClick={() => zoomerAuCentre(0.5)} disabled={zoomImage.echelle >= 4} aria-label="Zoomer la photo">
                  <ZoomIn size={22} />
                </button>
              </>
            )}
            <button type="button" className="calendrier__media-supprimer" onClick={() => retirer(mediaOuvert)} aria-label="Retirer ce média">
              <Trash2 size={22} />
            </button>
            <button ref={fermerRef} type="button" onClick={() => setMediaOuvertId(null)} aria-label="Fermer">
              <X size={25} />
            </button>
          </div>
          {medias.length > 1 && (
            <p className="calendrier__media-compteur" aria-live="polite">
              {indexMediaOuvert + 1} / {medias.length}
            </p>
          )}
          <div
            ref={fenetreRef}
            className={`calendrier__media-fenetre${mediaOuvert.type === 'image' ? ' calendrier__media-fenetre--image' : ''}`}
            onTouchStart={(event) => {
              if (mediaOuvert.type === 'image' && event.touches.length >= 2) {
                terminerBalayage(0, true)
                gesteImageRef.current = { type: 'pincement', ...pointsPincement(event.touches), initial: zoomImageRef.current }
                return
              }
              if (mediaOuvert.type === 'image' && zoomImageRef.current.echelle > 1 && event.touches.length === 1) {
                terminerBalayage(0, true)
                commencerDeplacementImage(event.touches[0].clientX, event.touches[0].clientY)
                return
              }
              if (event.touches.length !== 1) {
                terminerBalayage(0, true)
                return
              }
              const toucher = event.touches[0]
              commencerBalayage(toucher.clientX, toucher.clientY, event.target)
            }}
            onTouchMove={(event) => {
              const geste = gesteImageRef.current
              if (geste?.type === 'pincement' && event.touches.length >= 2) {
                const points = pointsPincement(event.touches)
                if (geste.distance) zoomer(geste.initial.echelle * points.distance / geste.distance, geste.centre, points.centre, geste.initial)
                return
              }
              if (geste && event.touches.length === 1) {
                deplacerImage(event.touches[0].clientX, event.touches[0].clientY)
                return
              }
              if (event.touches.length !== 1) {
                terminerBalayage(0, true)
                return
              }
              deplacerBalayage(event.touches[0].clientX, event.touches[0].clientY)
            }}
            onTouchEnd={(event) => {
              if (gesteImageRef.current) {
                if (event.touches.length === 1 && zoomImageRef.current.echelle > 1) {
                  commencerDeplacementImage(event.touches[0].clientX, event.touches[0].clientY)
                } else if (event.touches.length === 0) {
                  gesteImageRef.current = null
                } else {
                  gesteImageRef.current = { type: 'attente' }
                }
                return
              }
              terminerBalayage(event.changedTouches[0].clientX)
            }}
            onTouchCancel={() => {
              gesteImageRef.current = null
              terminerBalayage(0, true)
            }}
            onPointerDown={(event) => {
              if (event.pointerType === 'mouse' && event.button === 0) {
                if (mediaOuvert.type === 'image' && zoomImageRef.current.echelle > 1) {
                  commencerDeplacementImage(event.clientX, event.clientY)
                  event.currentTarget.setPointerCapture(event.pointerId)
                  return
                }
                commencerBalayage(event.clientX, event.clientY, event.target)
              }
            }}
            onPointerMove={(event) => {
              if (event.pointerType === 'mouse' && gesteImageRef.current?.type === 'deplacement') {
                deplacerImage(event.clientX, event.clientY)
                return
              }
              if (event.pointerType !== 'mouse' || !balayageRef.current) return
              deplacerBalayage(event.clientX, event.clientY)
              if (balayageRef.current?.horizontal) event.currentTarget.setPointerCapture(event.pointerId)
            }}
            onPointerUp={(event) => {
              if (event.pointerType === 'mouse') {
                if (gesteImageRef.current) gesteImageRef.current = null
                else terminerBalayage(event.clientX)
              }
            }}
            onPointerCancel={(event) => {
              if (event.pointerType === 'mouse') {
                gesteImageRef.current = null
                terminerBalayage(0, true)
              }
            }}
          >
            <div
              className={`calendrier__media-piste${glissementActif ? ' calendrier__media-piste--glissement' : ''}`}
              style={{ transform: `translate3d(calc(-${indexMediaOuvert * 100}% + ${decalage}px), 0, 0)` }}
            >
              {medias.map((media, index) => {
                const actif = index === indexMediaOuvert
                return (
                  <div className="calendrier__media-slide" key={media.id} aria-hidden={!actif}>
                    {Math.abs(index - indexMediaOuvert) <= 1 && (media.type === 'video' ? (
                      <LecteurVideo
                        media={media}
                        actif={actif}
                        videoRef={videoRef}
                        onLoadedMetadata={() => {
                          setVideosIllisibles((ids) => ids.filter((id) => id !== media.id))
                          if (actif) {
                            setErreur((message) => message === 'Cette vidéo ne peut pas être lue sur cet appareil.' ? '' : message)
                          }
                        }}
                        onError={() => {
                          setVideosIllisibles((ids) => ids.includes(media.id) ? ids : [...ids, media.id])
                          if (actif) setErreur('Cette vidéo ne peut pas être lue sur cet appareil.')
                        }}
                        onErreurLecture={(message = 'Cette vidéo ne peut pas être lue sur cet appareil.') => setErreur(message)}
                      />
                    ) : (
                      <img
                        src={media.url}
                        alt={media.nom}
                        aria-label={`${media.nom}. Une fois zoomée, déplace la photo avec les flèches du clavier.`}
                        tabIndex={actif ? 0 : -1}
                        draggable="false"
                        style={actif ? { transform: `translate3d(${zoomImage.x}px, ${zoomImage.y}px, 0) scale(${zoomImage.echelle})` } : undefined}
                      />
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
          {erreur && <p className="calendrier__media-dialogue-erreur" role="alert">{erreur}</p>}
        </div>,
        document.body,
      )}
    </section>
  )
}

export default MediasCalendrier
