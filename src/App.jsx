import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import Accueil from './pages/Accueil'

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
    crypto.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  )
}

// Réduit l'image et la transforme en texte (data URL) pour pouvoir la sauvegarder.
function resizeImage(file, maxSize = 600) {
  return new Promise((resolve, reject) => {
    const tempUrl = URL.createObjectURL(file)
    const img = new Image()

    img.onload = () => {
      const ratio = Math.min(1, maxSize / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * ratio)
      canvas.height = Math.round(img.height * ratio)
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(tempUrl)
        reject(new Error('Canvas indisponible'))
        return
      }
      context.drawImage(img, 0, 0, canvas.width, canvas.height)

      URL.revokeObjectURL(tempUrl)
      resolve(canvas.toDataURL('image/jpeg', 0.8))
    }

    img.onerror = () => {
      URL.revokeObjectURL(tempUrl)
      reject(new Error('Image illisible'))
    }

    img.src = tempUrl
  })
}

function isHeicFile(file) {
  const name = file.name?.toLowerCase() ?? ''
  const type = file.type?.toLowerCase() ?? ''
  return (
    type === 'image/heic' ||
    type === 'image/heif' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  )
}

async function convertHeicToJpeg(file) {
  const { default: heic2any } = await import('heic2any')
  const converted = await heic2any({
    blob: file,
    toType: 'image/jpeg',
    quality: 0.8,
  })

  return Array.isArray(converted) ? converted[0] : converted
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

// MOTS-CLÉS : profils, événements, interface principale.
function App() {
  // MOTS-CLÉS : profils affichés, messages d'erreur, modale.
  const [profiles, setProfiles] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('cavalog-profils')) || []
      if (!Array.isArray(saved)) return []

      return saved
        .filter((profile) => profile && typeof profile === 'object')
        .map((profile) => ({
        ...profile,
        id: profile.id ?? createId(),
        name:
          typeof profile.name === 'string'
            ? profile.name.slice(0, MAX_PROFILE_NAME_LENGTH)
            : 'Cheval',
        imageUrl:
          typeof profile.imageUrl === 'string' ? profile.imageUrl : '',
        race: typeof profile.race === 'string' ? profile.race : '',
        age: typeof profile.age === 'string' ? profile.age : '',
        taille: typeof profile.taille === 'string' ? profile.taille : '',
        robe: typeof profile.robe === 'string' ? profile.robe : '',
        poids: typeof profile.poids === 'string' ? profile.poids : '',
        contacts: typeof profile.contacts === 'string' ? profile.contacts : '',
        antecedentsMedicaux:
          typeof profile.antecedentsMedicaux === 'string'
            ? profile.antecedentsMedicaux
            : '',
        maladies:
          typeof profile.maladies === 'string' ? profile.maladies : '',
      }))
    } catch {
      return []
    }
  })
  const [selectedProfile, setSelectedProfile] = useState(null)
  const [currentPage, setCurrentPage] = useState('profils')
  const [error, setError] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [editingProfile, setEditingProfile] = useState(null)
  const [editingProfileName, setEditingProfileName] = useState('')
  const [editingNameError, setEditingNameError] = useState('')
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isAddDialogClosing, setIsAddDialogClosing] = useState(false)
  const [newProfileName, setNewProfileName] = useState('')
  const [addProfileError, setAddProfileError] = useState('')

  const fileInputRef = useRef(null)
  const profileListRef = useRef(null)
  const editingProfileNameInputRef = useRef(null)
  const pendingProfileNameRef = useRef('')
  const pendingProfileImageTargetRef = useRef('')
  const previousProfileCountRef = useRef(0)

    // Sauvegarde les profils à chaque modification.
  useEffect(() => {
    try {
      localStorage.setItem('cavalog-profils', JSON.stringify(profiles))
    } catch {
      console.warn('Impossible de sauvegarder les profils (stockage plein ?)')
    }
  }, [profiles])

  useLayoutEffect(() => {
    const input = editingProfileNameInputRef.current
    if (!input) return

    input.style.height = 'auto'
    input.style.height = `${input.scrollHeight}px`
  }, [editingProfileName, editingProfile])

  // MOTS-CLÉS : redimensionnement, défilement, mise à l'échelle des profils.
  useEffect(() => {
    const list = profileListRef.current
    if (!list) return

    const refreshScales = () => updateProfileScales(list)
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

    let imageUrl
    try {
      imageUrl = await resizeImage(image)
    } catch {
      if (!isHeic) {
        setError("Impossible de lire cette image.")
        return
      }

      try {
        const jpegBlob = await convertHeicToJpeg(image)
        imageUrl = await resizeImage(jpegBlob)
      } catch {
        setError("Impossible de convertir cette image HEIC.")
        return
      }
    }

    if (targetProfileId) {
      setProfiles((currentProfiles) =>
        currentProfiles.map((profile) =>
          profile.id === targetProfileId
            ? { ...profile, imageUrl }
            : profile,
        ),
      )
      setError('')
      return
    }

    setProfiles((currentProfiles) => [
      ...currentProfiles,
      {
        id: createId(),
        name: profileName.slice(0, MAX_PROFILE_NAME_LENGTH) || defaultName,
        imageUrl,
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
  function handleProfileScroll(event) {
    updateProfileScales(event.currentTarget)
    if (!isEditing) return

    const list = event.currentTarget
    const listCenter = list.getBoundingClientRect().left + list.clientWidth / 2
    const centeredItem = Array.from(
      list.querySelectorAll('.profile-item'),
    ).reduce((closest, item) => {
      const rect = item.getBoundingClientRect()
      const distance = Math.abs(rect.left + rect.width / 2 - listCenter)
      return !closest || distance < closest.distance
        ? { item, distance }
        : closest
    }, null)

    if (!centeredItem) return

    const profileId = centeredItem.item.dataset.profileId
    if (profileId === editingProfile) return

    const profileToEdit = profiles.find(
      (profile) => profile.id === profileId,
    )
    if (!profileToEdit) return

    setEditingProfile(profileId)
    setEditingProfileName(profileToEdit.name.slice(0, MAX_PROFILE_NAME_LENGTH))
    setEditingNameError('')
  }

  function deleteEditingProfile() {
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

    setProfiles((currentProfiles) =>
      currentProfiles.filter((profile) => profile.id !== editingProfile),
    )
    if (selectedProfile?.id === editingProfile) {
      setSelectedProfile(null)
    }
    setEditingProfile(null)
    setEditingProfileName('')
    setEditingNameError('')
    setIsEditing(false)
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
  }

  function cancelEditingProfileName() {
    setIsEditing(false)
    setEditingProfileName('')
    setEditingNameError('')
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

  return (
    <>
      <div className="conteneur-page-accueil">
        <Accueil
          selectedProfile={selectedProfile}
          onChangePage={setCurrentPage}
          onUpdateProfile={updateSelectedProfile}
          maxProfileNameLength={MAX_PROFILE_NAME_LENGTH}
          onNameLimitReached={showProfileNameLimitFeedback}
        />
      </div>

      {/* Sélection des profils, au premier plan. */}
      <main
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

                  const list = profileListRef.current
                  const item = event.currentTarget.closest('.profile-item')
                  if (!list || !item) return

                  const listRect = list.getBoundingClientRect()
                  const itemRect = item.getBoundingClientRect()
                  const listCenter = listRect.left + list.clientWidth / 2
                  const itemCenter = itemRect.left + itemRect.width / 2
                  const centerOffset = itemCenter - listCenter

                  if (
                    Math.abs(centerOffset) <= Math.min(16, itemRect.width * 0.1)
                  ) {
                    setSelectedProfile(profile)
                    setCurrentPage('page-accueil')
                  } else {
                    list.scrollTo({
                      left: list.scrollLeft + centerOffset,
                      behavior: 'smooth',
                    })
                  }
                }}
              >
                <img
                  className="profile-image"
                  src={profile.imageUrl}
                  alt=""
                />
                <span
                  className={`profile-edit-overlay ${
                    isEditing && editingProfile === profile.id
                      ? 'visible'
                      : ''
                  }`}
                  aria-hidden="true"
                >
                  <img src="/icons/galerie.svg" alt="" />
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
              {editingProfile === profile.id && (
                <button
                  className={`profile-delete-button ${
                    isEditing ? 'is-visible' : ''
                  }`}
                  type="button"
                  disabled={!isEditing}
                  aria-hidden={!isEditing}
                  aria-label={`Supprimer le profil ${profile.name}`}
                  onClick={deleteEditingProfile}
                >
                  <Trash2 size={20} strokeWidth={2.5} aria-hidden="true" />
                  <span>Supprimer</span>
                </button>
              )}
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

                const listCenter =
                  list.getBoundingClientRect().left + list.clientWidth / 2
                const centeredItem = Array.from(
                  list.querySelectorAll('.profile-item'),
                ).reduce((closest, item) => {
                  const rect = item.getBoundingClientRect()
                  const distance = Math.abs(
                    rect.left + rect.width / 2 - listCenter,
                  )
                  return !closest || distance < closest.distance
                    ? { item, distance }
                    : closest
                }, null)

                if (!centeredItem) return

                const profileId = centeredItem.item.dataset.profileId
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
                src="/icons/crayon.svg"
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
      </main>
    </>
  )
}

export default App