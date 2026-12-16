import { useEffect, useRef, useState } from 'react'

const limiter = (valeur) => Math.max(0, Math.min(100, valeur))

function RecadrageProfil({ image, onAnnuler, onValider }) {
  const [zoom, setZoom] = useState(1)
  const [position, setPosition] = useState({ x: 50, y: 50 })
  const [erreur, setErreur] = useState('')
  const apercuRef = useRef(null)
  const glissementRef = useRef(null)
  const cote =
    Math.min(image.element.naturalWidth, image.element.naturalHeight) / zoom
  const largeurDisponible = image.element.naturalWidth - cote
  const hauteurDisponible = image.element.naturalHeight - cote

  useEffect(() => {
    apercuRef.current?.focus()
  }, [])

  function deplacer(event) {
    const glissement = glissementRef.current
    if (!glissement || glissement.pointerId !== event.pointerId) return

    setPosition({
      x: largeurDisponible
        ? limiter(
          glissement.x -
            (event.clientX - glissement.departX) * cote / glissement.taille / largeurDisponible * 100,
        )
        : 50,
      y: hauteurDisponible
        ? limiter(
          glissement.y -
            (event.clientY - glissement.departY) * cote / glissement.taille / hauteurDisponible * 100,
        )
        : 50,
    })
  }

  function valider() {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = Math.max(1, Math.min(600, Math.round(cote)))
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas indisponible')
      context.drawImage(
        image.element,
        largeurDisponible * position.x / 100,
        hauteurDisponible * position.y / 100,
        cote,
        cote,
        0,
        0,
        canvas.width,
        canvas.height,
      )
      onValider(canvas.toDataURL('image/jpeg', 0.8))
    } catch (error) {
      console.error("Impossible de recadrer l'image du profil", error)
      setErreur("Impossible de recadrer cette image. Réessaie.")
    }
  }

  return (
    <div className="profile-dialog-backdrop">
      <div
        className="profile-dialog profile-crop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-crop-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onAnnuler()
        }}
      >
        <h2 id="profile-crop-title">Recadrer la photo</h2>
        <p>Déplace la photo pour choisir le cadrage.</p>
        <div
          ref={apercuRef}
          className="profile-crop__preview"
          tabIndex={0}
          role="group"
          aria-label="Cadrage carré. Déplace la photo avec les flèches du clavier ou en la faisant glisser."
          onKeyDown={(event) => {
            const directions = {
              ArrowLeft: [-2, 0],
              ArrowRight: [2, 0],
              ArrowUp: [0, -2],
              ArrowDown: [0, 2],
            }
            const direction = directions[event.key]
            if (!direction) return
            event.preventDefault()
            setPosition((actuelle) => ({
              x: limiter(actuelle.x + direction[0]),
              y: limiter(actuelle.y + direction[1]),
            }))
          }}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return
            event.currentTarget.setPointerCapture(event.pointerId)
            glissementRef.current = {
              pointerId: event.pointerId,
              departX: event.clientX,
              departY: event.clientY,
              x: position.x,
              y: position.y,
              taille: event.currentTarget.getBoundingClientRect().width,
            }
          }}
          onPointerMove={deplacer}
          onPointerUp={() => { glissementRef.current = null }}
          onPointerCancel={() => { glissementRef.current = null }}
        >
          <img
            src={image.url}
            alt=""
            draggable="false"
            style={{
              width: `${image.element.naturalWidth / cote * 100}%`,
              height: `${image.element.naturalHeight / cote * 100}%`,
              left: `${-largeurDisponible * position.x / cote}%`,
              top: `${-hauteurDisponible * position.y / cote}%`,
            }}
          />
        </div>
        <label htmlFor="profile-crop-zoom">Zoom</label>
        <input
          id="profile-crop-zoom"
          className="profile-crop__zoom"
          type="range"
          min="1"
          max="3"
          step="0.01"
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
        />
        {erreur && (
          <p className="profile-dialog-error" role="alert">{erreur}</p>
        )}
        <div className="profile-dialog__actions">
          <button
            className="profile-dialog__button profile-dialog__button--cancel"
            type="button"
            onClick={onAnnuler}
          >
            Annuler
          </button>
          <button
            className="profile-dialog__button profile-dialog__button--continue"
            type="button"
            onClick={valider}
          >
            Valider
          </button>
        </div>
      </div>
    </div>
  )
}

export default RecadrageProfil
