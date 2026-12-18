import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import Accueil from './pages/Accueil'
import {
  clearProfileData,
  enregistrerSuppressionProfil,
  jourLocal,
  lireDonnees,
  lireSuppressionProfil,
  masquerRappelExport,
  messageErreurLecture,
  rappelExportNecessaire,
  terminerSuppressionProfil,
  verifierProfils,
} from './storage'
import { convertHeicToJpeg, isHeicFile } from './imageUtils'
import { supprimerMediasProfil } from './mediaStorage'
import RecadrageProfil from './components/RecadrageProfil'
import Signalement from './pages/Signalement'
import useSauvegardeLocale from './useSauvegardeLocale'
import { ecouterRetourAndroid, executerRetourAndroid, useRetourAndroid } from './retourAndroid'
import { exporterProfil, importerProfil, lireSauvegarde } from './sauvegardeProfil'
import { enregistrerFichier } from './fichierSauvegarde'
import iconeGalerie from '../public/icons/galerie.svg?inline'
import iconeCrayon from '../public/icons/crayon.svg?inline'

const MAX_PROFILE_NAME_LENGTH = 35

function showProfileNameLimitFeedback(input) {
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches

  input.getAnimations().forEach((animation) => animation.cancel())
  if (prefersReducedMotion) return

  input.animate(
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-4px)' },
      { transform: 'translateX(4px)' },
      { transform: 'translateX(-4px)' },
      { transform: 'translateX(4px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 420, easing: 'ease-in-out' },
  )
}

// Fabrique un identifiant unique pour chaque profil.
function createId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  )
}

function loadProfileImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const element = new Image()
    element.onload = () => resolve({ element, url })
    element.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Image illisible'))
    }
    element.src = url
  })
}

// MOTS-CLÉS : carrousel, échelle visuelle, profil centré.
function updateProfileScales(list) {
  if (!list) return

  const listRect = list.getBoundingClientRect()
  const center = listRect.left + list.clientWidth / 2
  const maxDistance = list.clientWidth / 2

  if (maxDistance === 0) return

  list.querySelectorAll('.profile-item').forEach((item) => {
    const itemRect = item.getBoundingClientRect()
    const itemCenter = itemRect.left + itemRect.width / 2
    const distance = Math.abs(itemCenter - center)
    // Les profils proches du centre restent plus grands que ceux sur les côtés.
    const scale = Math.max(0.65, 1.15 - (distance / maxDistance) * 0.5)

    item.style.setProperty('--profile-scale', scale)
  })
}

function trouverProfilCentre(list) {
  if (!list) return null
  const centre = list.getBoundingClientRect().left + list.clientWidth / 2
  return Array.from(list.querySelectorAll('.profile-item')).reduce((proche, item) => {
    const rect = item.getBoundingClientRect()
    const distance = Math.abs(rect.left + rect.width / 2 - centre)
    return !proche || distance < proche.distance ? { item, distance } : proche
  }, null)?.item ?? null
}

function normaliserProfil(profile) {
  return {
    ...profile,
    name: typeof profile.name === 'string' ? profile.name : 'Cheval',
    imageUrl: typeof profile.imageUrl === 'string' ? profile.imageUrl : '',
    race: typeof profile.race === 'string' ? profile.race : '',
    age: typeof profile.age === 'string' ? profile.age : '',
    taille: typeof profile.taille === 'string' ? profile.taille : '',
    robe: typeof profile.robe === 'string' ? profile.robe : '',
    poids: typeof profile.poids === 'string' ? profile.poids : '',
    contacts: typeof profile.contacts === 'string' ? profile.contacts : '',
    antecedentsMedicaux:
      typeof profile.antecedentsMedicaux === 'string' ? profile.antecedentsMedicaux : '',
    maladies: typeof profile.maladies === 'string' ? profile.maladies : '',
  }
}

// MOTS-CLÉS : profils, événements, interface principale.
function App() {
  // MOTS-CLÉS : profils affichés, messages d'erreur, modale.
  const [lectureProfils] = useState(() => lireDonnees(
    'cavaluma-profils',
    verifierProfils,
    ['cavalog-profils'],
  ))
  const [suppression, setSuppression] = useState(lireSuppressionProfil)
  const [suppressionActive, setSuppressionActive] = useState(false)
  const [erreurSuppression, setErreurSuppression] = useState('')
  const suppressionActiveRef = useRef(false)
  const sauvegardesEnEchecRef = useRef(new Map())
  const [nombreSauvegardesEnEchec, setNombreSauvegardesEnEchec] = useState(0)
  const signalerSauvegarde = useCallback((cle, reessayer) => {
    if (reessayer) sauvegardesEnEchecRef.current.set(cle, reessayer)
    else sauvegardesEnEchecRef.current.delete(cle)
    setNombreSauvegardesEnEchec(sauvegardesEnEchecRef.current.size)
  }, [])
  const [profiles, setProfiles, adopterProfils] = useSauvegardeLocale({
    cle: 'cavaluma-profils',
    autorisee: !messageErreurLecture(lectureProfils.etat),
    signaler: signalerSauvegarde,
    preparer: (valeur) => valeur,
    valeurInitiale: (lectureProfils.valeur ?? []).map(normaliserProfil),
  })
  const [selectedProfile, setSelectedProfile] = useState(null)
  const [currentPage, setCurrentPage] = useState('profils')
  const [signalementOuvert, setSignalementOuvert] = useState(false)
  const [error, setError] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [editingProfile, setEditingProfile] = useState(null)
  const [editingProfileName, setEditingProfileName] = useState('')
  const [editingNameError, setEditingNameError] = useState('')
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isAddDialogClosing, setIsAddDialogClosing] = useState(false)
  const [newProfileName, setNewProfileName] = useState('')
  const [addProfileError, setAddProfileError] = useState('')
  const [imageToCrop, setImageToCrop] = useState(null)
  const [transfertEnCours, setTransfertEnCours] = useState(false)
  const [erreurSynchronisation, setErreurSynchronisation] = useState(false)
  const [profilCentreId, setProfilCentreId] = useState(null)
  const [jourRappel, setJourRappel] = useState(jourLocal)
  const [rappelsMasques, setRappelsMasques] = useState({})
  const transfertActifRef = useRef(false)
  const importInputRef = useRef(null)

  const fileInputRef = useRef(null)
  const profileListRef = useRef(null)
  const editingProfileNameInputRef = useRef(null)
  const pendingProfileNameRef = useRef('')
  const pendingProfileImageTargetRef = useRef('')
  const previousProfileCountRef = useRef(0)
  const editingScrollLeftRef = useRef(null)
  const dragProfileListRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
    profileId: null,
  })
  const suppressProfileClickRef = useRef(false)
  const profileSnapTimeoutRef = useRef(null)

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return

    return ecouterRetourAndroid(CapacitorApp, () => {
      if (!executerRetourAndroid()) {
        CapacitorApp.minimizeApp().catch((error) =>
          console.error('Impossible de mettre Cavaluma en arrière-plan', error),
        )
      }
    })
  }, [])

  useRetourAndroid(
    signalementOuvert || imageToCrop || (currentPage === 'profils' && (isAddDialogOpen || isEditing)),
    () => {
      if (signalementOuvert) setSignalementOuvert(false)
      else if (imageToCrop) setImageToCrop(null)
      else if (isAddDialogOpen) setIsAddDialogClosing(true)
      else if (isEditing) saveEditingProfileName()
    },
    100,
  )
  useRetourAndroid(transfertEnCours, () => {}, 1000)

  useEffect(() => () => {
    if (imageToCrop) URL.revokeObjectURL(imageToCrop.url)
  }, [imageToCrop])

  useEffect(() => {
    function avertirAvantFermeture(event) {
      if (!sauvegardesEnEchecRef.current.size) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', avertirAvantFermeture)
    return () => window.removeEventListener('beforeunload', avertirAvantFermeture)
  }, [])

  useEffect(() => {
    const actualiserJour = () => setJourRappel(jourLocal())
    const intervalle = window.setInterval(actualiserJour, 60000)
    document.addEventListener('visibilitychange', actualiserJour)
    window.addEventListener('focus', actualiserJour)
    return () => {
      window.clearInterval(intervalle)
      document.removeEventListener('visibilitychange', actualiserJour)
      window.removeEventListener('focus', actualiserJour)
    }
  }, [])

  useLayoutEffect(() => {
    const input = editingProfileNameInputRef.current
    if (!input) return

    input.style.height = 'auto'
    input.style.height = `${input.scrollHeight}px`
  }, [editingProfileName, editingProfile])

  useLayoutEffect(() => {
    if (!isEditing) return

    const list = profileListRef.current
    if (!list || editingScrollLeftRef.current === null) return

    list.scrollLeft = editingScrollLeftRef.current
  }, [isEditing])

  // MOTS-CLÉS : redimensionnement, défilement, mise à l'échelle des profils.
  useEffect(() => {
    const list = profileListRef.current
    if (!list) return

    const refreshScales = () => {
      updateProfileScales(list)
      setProfilCentreId(trouverProfilCentre(list)?.dataset.profileId ?? null)
    }
    refreshScales()
    if (profiles.length > previousProfileCountRef.current) {
      list.scrollTo({ left: list.scrollWidth, behavior: 'smooth' })
    }
    previousProfileCountRef.current = profiles.length
    window.addEventListener('resize', refreshScales)

    return () => window.removeEventListener('resize', refreshScales)
  }, [profiles])


    // Vide le sélecteur AVANT de l'ouvrir, puis l'ouvre.
  function openImagePicker() {
    const input = fileInputRef.current
    if (!input) return

    input.value = ''
    input.click()
  }

  function changerPhotoProfil() {
    if (!selectedProfile) return
    setError('')
    pendingProfileNameRef.current = ''
    pendingProfileImageTargetRef.current = selectedProfile.id
    openImagePicker()
  }

  // MOTS-CLÉS : validation image, création du profil, nom du cheval.
  async function handleImageSelection(event) {
    const input = event.currentTarget
    const image = input.files?.[0]
    const profileName = pendingProfileNameRef.current
    const targetProfileId = pendingProfileImageTargetRef.current
    pendingProfileNameRef.current = ''
    pendingProfileImageTargetRef.current = ''

    if (!image) return

    const isHeic = isHeicFile(image)
    const isImage =
      image.type.startsWith('image/') ||
      isHeic ||
      /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(image.name)

    if (!isImage) {
      setError('Veuillez choisir un fichier image.')
      return
    }

    const defaultName = (image.name.replace(/\.[^.]+$/, '') || image.name)
      .slice(0, MAX_PROFILE_NAME_LENGTH)

    let cropImage
    try {
      cropImage = await loadProfileImage(image)
    } catch {
      if (!isHeic) {
        setError("Impossible de lire cette image.")
        return
      }

      try {
        const jpegBlob = await convertHeicToJpeg(image)
        cropImage = await loadProfileImage(jpegBlob)
      } catch {
        setError("Impossible de convertir cette image HEIC.")
        return
      }
    }

    setError('')
    setImageToCrop({
      ...cropImage,
      targetProfileId,
      name: profileName.slice(0, MAX_PROFILE_NAME_LENGTH) || defaultName,
    })
  }

  function handleCropConfirm(imageUrl) {
    if (imageToCrop.targetProfileId) {
      const targetProfileId = imageToCrop.targetProfileId
      setProfiles((currentProfiles) =>
        currentProfiles.map((profile) =>
          profile.id === targetProfileId
            ? { ...profile, imageUrl }
            : profile,
        ),
      )
      setSelectedProfile((profile) =>
        profile?.id === targetProfileId ? { ...profile, imageUrl } : profile,
      )
    } else {
      setProfiles((currentProfiles) => [
        ...currentProfiles,
        {
          id: createId(),
          name: imageToCrop.name,
          imageUrl,
          profilIndependant: true,
          race: '',
          age: '',
          taille: '',
          robe: '',
          poids: '',
          contacts: '',
          antecedentsMedicaux: '',
          maladies: '',
        },
      ])
    }
    setImageToCrop(null)
    setError('')
  }

  function handleImageCancel() {
    pendingProfileNameRef.current = ''
    pendingProfileImageTargetRef.current = ''
  }

  // MOTS-CLÉS : formulaire d'ajout, validation du nom, ouverture du sélecteur.
  function handleContinueAddingProfile(event) {
    event.preventDefault()
    const profileName = newProfileName.trim().slice(0, MAX_PROFILE_NAME_LENGTH)
    if (!profileName) {
      setAddProfileError('Veuillez renseigner le nom du cheval.')
      return
    }

    pendingProfileNameRef.current = profileName
    pendingProfileImageTargetRef.current = ''
    setIsAddDialogClosing(true)
    openImagePicker()
  }

  function handleAddDialogAnimationEnd(event) {
    if (
      isAddDialogClosing &&
      event.target === event.currentTarget &&
      event.animationName === 'disparition-fenetre'
    ) {
      setIsAddDialogOpen(false)
      setIsAddDialogClosing(false)
      setNewProfileName('')
      setAddProfileError('')
    }
  }

  // MOTS-CLÉS : carrousel, défilement, échelle visuelle.
  function centerNearestProfileSmooth(list) {
    if (!list || isEditing) return

    const listCenter =
      list.getBoundingClientRect().left + list.clientWidth / 2
    const centeredItem = trouverProfilCentre(list)

    if (!centeredItem) return

    const itemRect = centeredItem.getBoundingClientRect()
    const itemCenter = itemRect.left + itemRect.width / 2
    const centerOffset = itemCenter - listCenter

    if (Math.abs(centerOffset) > 1) {
      list.scrollTo({
        left: list.scrollLeft + centerOffset,
        behavior: 'smooth',
      })
    }
  }

  function scheduleProfileSnap(list) {
    if (isEditing || dragProfileListRef.current.active) return

    if (profileSnapTimeoutRef.current) {
      window.clearTimeout(profileSnapTimeoutRef.current)
    }
    profileSnapTimeoutRef.current = window.setTimeout(() => {
      centerNearestProfileSmooth(list)
      profileSnapTimeoutRef.current = null
    }, 140)
  }

  function handleProfileScroll(event) {
    updateProfileScales(event.currentTarget)
    setProfilCentreId(trouverProfilCentre(event.currentTarget)?.dataset.profileId ?? null)
    if (isEditing) return
    scheduleProfileSnap(event.currentTarget)
  }

  function activateProfile(profileId) {
    if (sauvegardesEnEchecRef.current.size) return
    const profile = profiles.find((item) => item.id === profileId)
    const list = profileListRef.current
    if (!profile || !list) return

    const listCenter =
      list.getBoundingClientRect().left + list.clientWidth / 2
    const item = Array.from(list.querySelectorAll('.profile-item')).find(
      (profileItem) => profileItem.dataset.profileId === profileId,
    )
    if (!item) return

    const itemRect = item.getBoundingClientRect()
    const itemCenter = itemRect.left + itemRect.width / 2
    const centerOffset = itemCenter - listCenter

    if (Math.abs(centerOffset) <= Math.min(16, itemRect.width * 0.1)) {
      setSelectedProfile(profile)
      setCurrentPage('page-accueil')
    } else {
      list.scrollTo({
        left: list.scrollLeft + centerOffset,
        behavior: 'smooth',
      })
    }
  }

  function handleProfileDragStart(event) {
    if (isEditing || event.pointerType === 'touch') return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (event.target.closest?.('.bouton-ajout')) return

    const list = event.currentTarget
    const profileItem = event.target.closest?.('.profile-item')
    dragProfileListRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: list.scrollLeft,
      moved: false,
      profileId: profileItem?.dataset.profileId ?? null,
    }
    suppressProfileClickRef.current = false
    list.setPointerCapture?.(event.pointerId)
    list.classList.add('is-dragging')
  }

  function handleProfileDragMove(event) {
    const drag = dragProfileListRef.current
    if (!drag.active || drag.pointerId !== event.pointerId) return

    const list = event.currentTarget
    const distance = event.clientX - drag.startX
    if (Math.abs(distance) > 3) {
      drag.moved = true
      suppressProfileClickRef.current = true
      list.scrollLeft = drag.startScrollLeft - distance
    }
  }

  function handleProfileDragEnd(event) {
    const drag = dragProfileListRef.current
    if (!drag.active || drag.pointerId !== event.pointerId) return

    const list = event.currentTarget
    list.classList.remove('is-dragging')
    if (list.hasPointerCapture?.(event.pointerId)) {
      list.releasePointerCapture(event.pointerId)
    }
    drag.active = false

    if (!drag.moved) {
      if (drag.profileId && suppressProfileClickRef.current === false) {
        activateProfile(drag.profileId)
        suppressProfileClickRef.current = true
        window.setTimeout(() => {
          suppressProfileClickRef.current = false
        }, 0)
      }
    } else {
      centerNearestProfileSmooth(list)
      window.setTimeout(() => {
        suppressProfileClickRef.current = false
      }, 0)
    }
  }

  async function reprendreSuppression(profileId) {
    if (suppressionActiveRef.current) return
    suppressionActiveRef.current = true
    setSuppressionActive(true)
    setErreurSuppression('')
    try {
      let journal = lireSuppressionProfil()
      if (journal.etat === 'absente' && profileId) {
        enregistrerSuppressionProfil(profileId)
        journal = lireSuppressionProfil()
      }
      if (journal.etat === 'absente') {
        setSuppression(journal)
        return
      }
      if (journal.etat !== 'valide' || (profileId && journal.valeur.profileId !== profileId)) {
        throw new Error('Suppression en attente illisible ou différente')
      }
      const id = journal.valeur.profileId
      setSuppression(journal)
      if (!setProfiles((currentProfiles) =>
        currentProfiles.filter((profile) => profile.id !== id),
      )) {
        throw new Error('Impossible d’enregistrer la liste des profils')
      }
      await supprimerMediasProfil(id)
      clearProfileData(id)
      terminerSuppressionProfil(id)
      if (selectedProfile?.id === id) setSelectedProfile(null)
      setEditingProfile(null)
      setEditingProfileName('')
      setEditingNameError('')
      setIsEditing(false)
      editingScrollLeftRef.current = null
      setSuppression({ etat: 'absente', valeur: null })
    } catch (error) {
      console.error('Impossible de terminer la suppression du profil', error)
      setErreurSuppression(
        'La suppression n’a pas pu être terminée. Réessaie. Si elle a commencé, tu pourras aussi la reprendre après un redémarrage.',
      )
    } finally {
      suppressionActiveRef.current = false
      setSuppressionActive(false)
    }
  }

  function deleteEditingProfile() {
    if (sauvegardesEnEchecRef.current.size || suppressionActiveRef.current) return
    const profileToDelete = profiles.find(
      (profile) => profile.id === editingProfile,
    )
    if (!profileToDelete) return

    if (
      !window.confirm(
        `Voulez-vous vraiment supprimer le profil "${profileToDelete.name}" ?`,
      )
    ) {
      return
    }
    setSuppression({ etat: 'en-attente', valeur: { profileId: profileToDelete.id } })
    reprendreSuppression(profileToDelete.id)
  }

  function saveEditingProfileName() {
    const name = editingProfileName.trim().slice(0, MAX_PROFILE_NAME_LENGTH)
    if (!name) {
      setEditingNameError('Veuillez renseigner le nom du profil.')
      return
    }

    setProfiles((currentProfiles) =>
      currentProfiles.map((profile) =>
        profile.id === editingProfile ? { ...profile, name } : profile,
      ),
    )
    setIsEditing(false)
    setEditingProfileName('')
    setEditingNameError('')
    editingScrollLeftRef.current = null
  }

  function cancelEditingProfileName() {
    setIsEditing(false)
    setEditingProfileName('')
    setEditingNameError('')
    editingScrollLeftRef.current = null
  }

  function updateSelectedProfile(field, value) {
    setProfiles((currentProfiles) =>
      currentProfiles.map((profile) =>
        profile.id === selectedProfile.id
          ? { ...profile, [field]: value }
          : profile,
      ),
    )

    setSelectedProfile((currentProfile) => ({
      ...currentProfile,
      [field]: value,
    }))
  }

  async function exporterDonnees() {
    if (transfertActifRef.current) return
    if (sauvegardesEnEchecRef.current.size) {
      window.alert('Enregistre d’abord les modifications en attente avant d’exporter.')
      return
    }
    const id = trouverProfilCentre(profileListRef.current)?.dataset.profileId
    const profil = profiles.find((item) => item.id === id)
    if (!profil) {
      window.alert('Centre un profil pour exporter ses données.')
      return
    }
    const jour = jourLocal()
    setJourRappel(jour)
    setRappelsMasques((rappels) => ({ ...rappels, [id]: jour }))
    try {
      masquerRappelExport(id, jour)
    } catch (error) {
      console.error('Impossible de mémoriser le rappel d’export', error)
      window.alert('Le rappel ne peut pas être mémorisé et pourra réapparaître au redémarrage.')
    }
    if (!window.confirm(`Exporter les données du profil « ${profil.name} » ?`)) return
    transfertActifRef.current = true
    setTransfertEnCours(true)
    try {
      const blob = await exporterProfil(profil)
      const nom = `cavaluma-profil-${new Date().toISOString().slice(0, 10)}.json`
      const enregistre = await enregistrerFichier(blob, nom)
      if (enregistre) window.alert('La sauvegarde a été créée ou son téléchargement a été lancé.')
    } catch (error) {
      console.error('Impossible d’exporter le profil', error)
      window.alert('Export impossible. Vérifie l’espace disponible et les données du profil : les données anciennes non attribuées ou illisibles ne peuvent pas être exportées. Un fichier incomplet a pu être créé.')
    } finally {
      transfertActifRef.current = false
      setTransfertEnCours(false)
    }
  }

  function ouvrirImport() {
    if (transfertActifRef.current) return
    if (sauvegardesEnEchecRef.current.size) {
      window.alert('Enregistre d’abord les modifications en attente avant d’importer.')
      return
    }
    importInputRef.current?.click()
  }

  function synchroniserProfils() {
    const lecture = lireDonnees('cavaluma-profils', verifierProfils, ['cavalog-profils'])
    if (lecture.etat === 'absente' && profiles.length === 0) {
      adopterProfils([])
    } else if (lecture.etat === 'valide') {
      adopterProfils(lecture.valeur.map(normaliserProfil))
    } else {
      throw new Error('Impossible de relire la liste des profils')
    }
    setErreurSynchronisation(false)
  }

  async function importerDonnees(event) {
    const fichier = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!fichier || transfertActifRef.current) return
    transfertActifRef.current = true
    setTransfertEnCours(true)
    try {
      const sauvegarde = lireSauvegarde(await fichier.text())
      const profil = await importerProfil(sauvegarde, profiles)
      adopterProfils([...profiles, normaliserProfil(profil)])
      window.alert('Profil importé. Il apparaît dans la liste des profils.')
    } catch (error) {
      console.error('Impossible d’importer le profil', error)
      try {
        synchroniserProfils()
        window.alert('L’import n’a pas pu être vérifié. Vérifie le fichier et l’espace disponible, puis consulte la liste des profils avant de réessayer.')
      } catch (synchronisation) {
        console.error('Impossible de synchroniser les profils après l’import', synchronisation)
        setErreurSynchronisation(true)
      }
    } finally {
      transfertActifRef.current = false
      setTransfertEnCours(false)
    }
  }

  if (erreurSynchronisation) {
    return (
      <main className="page-profils">
        <div className="profile-error" role="alert">
          <p>Impossible de vérifier les profils après l’import. Les données sont conservées et les modifications sont bloquées.</p>
          <button type="button" onClick={() => {
            try {
              synchroniserProfils()
              window.alert('Liste des profils récupérée. Vérifie si le profil importé est présent avant de réessayer.')
            } catch (error) {
              console.error('Impossible de synchroniser les profils', error)
              window.alert('La lecture des profils reste impossible. Réessaie.')
            }
          }}>
            Réessayer
          </button>
        </div>
      </main>
    )
  }

  if (messageErreurLecture(lectureProfils.etat)) {
    return (
      <main className="page-profils">
        <p className="profile-error" role="alert">
          {messageErreurLecture(lectureProfils.etat)}
        </p>
      </main>
    )
  }

  if (suppression.etat !== 'absente') {
    return (
      <main className="page-profils">
        <div className="profile-error" role="alert">
          <p>
            {suppression.etat === 'corrompue'
              ? 'Les informations d’une suppression en attente sont illisibles et ont été conservées.'
              : suppression.etat === 'inaccessible'
                ? 'Impossible de vérifier si une suppression est en attente.'
                : 'Une suppression de profil doit être terminée avant de continuer.'}
          </p>
          {erreurSuppression && <p>{erreurSuppression}</p>}
          <button
            type="button"
            disabled={suppressionActive}
            onClick={() => reprendreSuppression(suppression.valeur?.profileId)}
          >
            {suppressionActive ? 'Suppression en cours…' : 'Reprendre la suppression'}
          </button>
        </div>
      </main>
    )
  }

  const profilPourRappel = profiles.find((profil) => profil.id === profilCentreId)
  let afficherRappelExport = false
  if (profilPourRappel && rappelsMasques[profilPourRappel.id] !== jourRappel) {
    try {
      afficherRappelExport = rappelExportNecessaire(profilPourRappel.id, jourRappel)
    } catch (error) {
      console.error('Impossible de lire le rappel d’export', error)
      afficherRappelExport = true
    }
  }

  return (
    <>
      <input
        ref={importInputRef}
        className="profile-image-input"
        type="file"
        accept=".json,application/json"
        aria-label="Choisir une sauvegarde Cavaluma"
        onChange={importerDonnees}
      />
      {transfertEnCours && (
        <div className="transfert-en-cours" role="status" aria-live="polite">
          Transfert des données en cours… Ne ferme pas l’application.
        </div>
      )}
      {nombreSauvegardesEnEchec > 0 && (
        <div className="alerte-sauvegarde" role="alert">
          <p>Des modifications ne sont pas enregistrées. Garde l’application ouverte et réessaie.</p>
          <button type="button" onClick={() => {
            Array.from(sauvegardesEnEchecRef.current.values()).forEach((reessayer) => reessayer())
          }}>
            Réessayer
          </button>
        </div>
      )}
      <div className="conteneur-page-accueil" inert={transfertEnCours || undefined}>
        <Accueil
          key={selectedProfile?.id ?? 'aucun-profil'}
          retourActif={currentPage === 'page-accueil' && !signalementOuvert &&
            !messageErreurLecture(lectureProfils.etat) && suppression.etat === 'absente'}
          selectedProfile={selectedProfile}
          onChangePage={(page) => {
            if (!sauvegardesEnEchecRef.current.size) setCurrentPage(page)
          }}
          onUpdateProfile={updateSelectedProfile}
          onChangerPhotoProfil={changerPhotoProfil}
          erreurPhotoProfil={currentPage === 'page-accueil' ? error : ''}
          onSauvegarde={signalerSauvegarde}
          maxProfileNameLength={MAX_PROFILE_NAME_LENGTH}
          onNameLimitReached={showProfileNameLimitFeedback}
        />
      </div>

      {/* Sélection des profils, au premier plan. */}
      <main
        inert={transfertEnCours || undefined}
        className={`page-profils ${
          currentPage === 'page-accueil' ? 'page-profils--sortie' : ''
        }`}
      >
        {/* MOTS-CLÉS : titre et en-tête de l'écran d'accueil. */}
        <h1 className="titre" aria-live="polite">
          <span
            className={`titre__label ${isEditing ? '' : 'is-visible'}`}
            aria-hidden={isEditing}
          >
            Qui est-ce ?
          </span>
          <span
            className={`titre__label ${isEditing ? 'is-visible' : ''}`}
            aria-hidden={!isEditing}
          >
            Modifier
          </span>
        </h1>

        {/* MOTS-CLÉS : sélecteur d'image masqué, ajout de profil. */}
        <input
          ref={fileInputRef}
          className="profile-image-input"
          type="file"
          accept="image/*,.heic,.heif,image/heic,image/heif"
          onChange={handleImageSelection}
          onCancel={handleImageCancel}
          aria-label="Choisir une image pour le profil"
        />

        <div
          ref={profileListRef}
          className={`profile-list ${
            profiles.length > 0 ? 'has-profiles' : ''
          } ${isEditing ? 'is-editing' : ''}`}
          onScroll={handleProfileScroll}
          onPointerDown={handleProfileDragStart}
          onPointerMove={handleProfileDragMove}
          onPointerUp={handleProfileDragEnd}
          onPointerCancel={handleProfileDragEnd}
        >
          {/* MOTS-CLÉS : liste/carrousel des profils et sélection d'un cheval. */}
          {profiles.map((profile) => (
            <div
              className={`profile-item ${
                editingProfile === profile.id ? 'is-editing-target' : ''
              }`}
              data-profile-id={profile.id}
              key={profile.id}
            >
              <button
                className="profile-card"
                type="button"
                aria-label={
                  isEditing && editingProfile === profile.id
                    ? `Changer la photo de ${profile.name}`
                    : `Sélectionner le profil ${profile.name}`
                }
                disabled={
                  isEditing && editingProfile !== profile.id
                }
                onClick={(event) => {
                  if (suppressProfileClickRef.current) return
                  if (isEditing) {
                    if (
                      editingProfile === profile.id &&
                      event.target.closest('.profile-edit-overlay')
                    ) {
                      pendingProfileImageTargetRef.current = profile.id
                      openImagePicker()
                    }
                    return
                  }
                  activateProfile(profile.id)
                }}
              >
                <img
                  className="profile-image"
                  src={profile.imageUrl}
                  alt=""
                  draggable="false"
                  onDragStart={(event) => event.preventDefault()}
                />
                <span
                  className={`profile-edit-overlay ${
                    isEditing && editingProfile === profile.id
                      ? 'visible'
                      : ''
                  }`}
                  aria-hidden="true"
                >
                  <img src={iconeGalerie} alt="" />
                </span>
              </button>

              <div className="profile-name-container">
                {isEditing && editingProfile === profile.id ? (
                  <div className="profile-name-edit-container">
                    <span
                      className="profile-name profile-name-measure"
                      aria-hidden="true"
                    >
                      {editingProfileName || '\u00a0'}
                    </span>
                    <textarea
                      ref={editingProfileNameInputRef}
                      autoFocus
                      className="profile-name profile-name-input"
                      inputMode="text"
                      rows={1}
                      spellCheck={false}
                      autoCorrect="off"
                      autoCapitalize="off"
                      aria-label={`Modifier le nom de ${profile.name}`}
                      aria-invalid={Boolean(editingNameError)}
                      aria-describedby={
                        editingNameError
                          ? 'editing-profile-name-error'
                          : undefined
                      }
                      value={editingProfileName}
                      onChange={(event) => {
                        const value = event.target.value
                        if (value.length > MAX_PROFILE_NAME_LENGTH) {
                          showProfileNameLimitFeedback(event.currentTarget)
                        }
                        setEditingProfileName(
                          value.slice(0, MAX_PROFILE_NAME_LENGTH),
                        )
                        setEditingNameError('')
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          saveEditingProfileName()
                        } else if (event.key === 'Escape') {
                          cancelEditingProfileName()
                        }
                      }}
                    />
                  </div>
                ) : (
                  <p className="profile-name">{profile.name}</p>
                )}

                {isEditing &&
                  editingProfile === profile.id &&
                  editingNameError && (
                    <p
                      id="editing-profile-name-error"
                      className="profile-name-error"
                      role="alert"
                    >
                      {editingNameError}
                    </p>
                  )}
              </div>
              <div
                className={`profile-delete-slot ${
                  isEditing && editingProfile === profile.id ? 'is-visible' : ''
                }`}
              >
                <div className="profile-delete-slot__content">
                  <button
                    className={`profile-delete-button ${
                      isEditing && editingProfile === profile.id ? 'is-visible' : ''
                    }`}
                    type="button"
                    disabled={!isEditing || editingProfile !== profile.id}
                    aria-hidden={!isEditing || editingProfile !== profile.id}
                    aria-label={`Supprimer le profil ${profile.name}`}
                    onClick={deleteEditingProfile}
                  >
                    <Trash2 size={20} strokeWidth={2.5} aria-hidden="true" />
                    <span>Supprimer</span>
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* MOTS-CLÉS : bouton plus, démarrage du flux d'ajout. */}
          <button
            className={`bouton-ajout ${isEditing ? 'is-hidden' : ''}`}
            type="button"
            aria-label="Ajouter un profil"
            aria-hidden={isEditing}
            disabled={isEditing}
            onClick={() => {
              setNewProfileName('')
              setAddProfileError('')
              setIsAddDialogClosing(false)
              setIsAddDialogOpen(true)
            }}
          >
            <span className="bouton-ajout__plus">+</span>
          </button>
        </div>

        <div className="actions-sauvegarde">
          <button
            type="button"
            className={afficherRappelExport ? 'actions-sauvegarde__rappel' : ''}
            aria-label={afficherRappelExport ? 'Exporter les données, rappel quotidien' : undefined}
            disabled={isEditing || profiles.length === 0}
            onClick={exporterDonnees}
          >
            Exporter les données
          </button>
          <button type="button" disabled={isEditing} onClick={ouvrirImport}>
            Importer les données
          </button>
        </div>

        <button
          className="bouton-signaler-profil"
          type="button"
          onClick={() => setSignalementOuvert(true)}
        >
          Signaler un problème
        </button>

        {/* MOTS-CLÉS : bouton crayon, bascule du mode de modification. */}
        {profiles.length > 0 && (
          <button
            className={`bouton-modifier-profil ${
              isEditing ? 'is-editing' : ''
            }`}
            type="button"
            aria-label={
              isEditing
                ? 'Terminer la modification des profils'
                : 'Modifier les profils'
            }
            onClick={() => {
              if (isEditing) {
                saveEditingProfileName()
              } else {
                const list = profileListRef.current
                if (!list) return
                editingScrollLeftRef.current = list.scrollLeft

                const centeredItem = trouverProfilCentre(list)

                if (!centeredItem) return

                const profileId = centeredItem.dataset.profileId
                const profileToEdit = profiles.find(
                  (profile) => profile.id === profileId,
                )
                if (!profileToEdit) return

                setEditingProfileName(
                  profileToEdit.name.slice(0, MAX_PROFILE_NAME_LENGTH),
                )
                setEditingNameError('')
                setEditingProfile(profileId)
                setIsEditing(true)
              }
            }}
          >
            {isEditing ? (
              <span className="icone-croix">x</span>
            ) : (
              <img
                src={iconeCrayon}
                alt=""
                className="icone-crayon"
              />
            )}
          </button>
        )}

        <div
          className={`editing-backdrop ${isEditing ? 'visible' : ''}`}
          aria-hidden="true"
          onTransitionEnd={(event) => {
            if (event.propertyName === 'opacity' && !isEditing) {
              setEditingProfile(null)
            }
          }}
        />

        {/* MOTS-CLÉS : erreur liée au choix de l'image. */}
        {error && (
          <p className="profile-error" role="alert">
            {error}
          </p>
        )}

        {/* Fenêtre ajouter un profil, modale d'ajout, saisie du nom, annulation/continuer. */}
        {isAddDialogOpen && (
          <div
            className={`profile-dialog-backdrop ${
              isAddDialogClosing ? 'is-closing' : ''
            }`}
          >
            <form
              className={`profile-dialog ${
                isAddDialogClosing ? 'is-closing' : ''
              }`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="profile-dialog-title"
              onSubmit={handleContinueAddingProfile}
              onAnimationEnd={handleAddDialogAnimationEnd}
            >
              <h2 id="profile-dialog-title">Ajouter un profil</h2>
              <label htmlFor="new-profile-name">Nom du cheval</label>
              <input
                id="new-profile-name"
                type="text"
                inputMode="text"
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
                enterKeyHint="done"
                value={newProfileName}
                onChange={(event) => {
                  const value = event.target.value
                  if (value.length > MAX_PROFILE_NAME_LENGTH) {
                    showProfileNameLimitFeedback(event.currentTarget)
                  }
                  setNewProfileName(value.slice(0, MAX_PROFILE_NAME_LENGTH))
                  setAddProfileError('')
                }}
                autoFocus
              />
              {addProfileError && (
                <p className="profile-dialog-error" role="alert">
                  {addProfileError}
                </p>
              )}
              <div className="profile-dialog__actions">
                <button
                  className="profile-dialog__button profile-dialog__button--cancel"
                  type="button"
                  onClick={() => setIsAddDialogClosing(true)}
                >
                  Annuler
                </button>
                <button
                  className="profile-dialog__button profile-dialog__button--continue"
                  type="submit"
                >
                  Continuer
                </button>
              </div>
            </form>
          </div>
        )}
        {imageToCrop && currentPage === 'profils' && (
          <RecadrageProfil
            image={imageToCrop}
            onAnnuler={() => setImageToCrop(null)}
            onValider={handleCropConfirm}
          />
        )}
      </main>

      {imageToCrop && currentPage === 'page-accueil' && (
        <RecadrageProfil
          image={imageToCrop}
          onAnnuler={() => setImageToCrop(null)}
          onValider={handleCropConfirm}
        />
      )}
      {signalementOuvert && (
        <Signalement onRetour={() => setSignalementOuvert(false)} />
      )}
    </>
  )
}

export default App