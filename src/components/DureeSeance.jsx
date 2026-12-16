import { useLayoutEffect, useRef, useState } from 'react'

function DureeSeance({ titre, onAnnuler, onValider }) {
  const dialogueRef = useRef(null)
  const [valeur, setValeur] = useState('')
  const [unite, setUnite] = useState('minutes')
  const [erreur, setErreur] = useState('')

  useLayoutEffect(() => {
    const dialogue = dialogueRef.current
    dialogue.showModal()
    return () => dialogue.close()
  }, [])

  function valider(event) {
    event.preventDefault()
    const nombre = Number(valeur)
    const minutes = nombre * (unite === 'heures' ? 60 : 1)
    if (!valeur || !Number.isFinite(minutes) || minutes <= 0) {
      setErreur('Indique une durée supérieure à zéro.')
      return
    }
    onValider(minutes)
  }

  return (
    <dialog
      ref={dialogueRef}
      className="duree-seance"
      aria-labelledby="duree-seance-titre"
      onCancel={(event) => {
        event.preventDefault()
        onAnnuler()
      }}
    >
      <form onSubmit={valider}>
        <h2 id="duree-seance-titre">Durée de la séance</h2>
        <p>{titre}</p>
        <label htmlFor="duree-seance-valeur">Durée approximative</label>
        <div className="duree-seance__champs">
          <input
            id="duree-seance-valeur"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="any"
            required
            value={valeur}
            onChange={(event) => setValeur(event.target.value)}
          />
          <select aria-label="Unité de durée" value={unite} onChange={(event) => setUnite(event.target.value)}>
            <option value="minutes">Minutes</option>
            <option value="heures">Heures</option>
          </select>
        </div>
        {erreur && <p className="duree-seance__erreur" role="alert">{erreur}</p>}
        <div className="duree-seance__actions">
          <button type="button" onClick={onAnnuler}>Annuler</button>
          <button type="submit">Enregistrer</button>
        </div>
      </form>
    </dialog>
  )
}

export default DureeSeance
