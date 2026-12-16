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

  return [valeur, modifier]
}
