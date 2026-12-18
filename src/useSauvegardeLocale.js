import { useState } from 'react'
import { creerSauvegardeLocale } from './storage'

export default function useSauvegardeLocale(options) {
  const [sauvegarde] = useState(() => creerSauvegardeLocale(options))
  const [valeur, setValeur] = useState(() => sauvegarde.valeur)

  function modifier(modification) {
    const resultat = sauvegarde.modifier(modification)
    setValeur(sauvegarde.valeur)
    return resultat
  }

  function adopter(nouvelleValeur) {
    sauvegarde.adopter(nouvelleValeur)
    setValeur(sauvegarde.valeur)
  }

  return [valeur, modifier, adopter]
}
