import { useLayoutEffect } from 'react'

const gestionnaires = new Set()

export function ecouterRetourAndroid(app, retour) {
  let actif = true
  const ecouteurs = []
  const signalerErreur = (error) =>
    console.error('Impossible de gérer le retour Android', error)

  function ecouter(nom, action) {
    app.addListener(nom, (event) => {
      if (actif) action(event)
    }).then((ecouteur) => {
      if (actif) ecouteurs.push(ecouteur)
      else return ecouteur.remove()
    }).catch(signalerErreur)
  }

  ecouter('backButton', retour)
  ecouter('edgeGesture', (event) => {
    if (event.phase === 'commit') retour()
  })

  return () => {
    actif = false
    ecouteurs.forEach((ecouteur) => ecouteur.remove().catch(signalerErreur))
  }
}

export function enregistrerRetourAndroid(action, priorite) {
  const gestionnaire = { action, priorite }
  gestionnaires.add(gestionnaire)
  return () => gestionnaires.delete(gestionnaire)
}

export function executerRetourAndroid() {
  let prochain = null
  for (const gestionnaire of gestionnaires) {
    if (!prochain || gestionnaire.priorite > prochain.priorite) {
      prochain = gestionnaire
    }
  }
  if (!prochain) return false
  prochain.action()
  return true
}

export function useRetourAndroid(actif, action, priorite) {
  useLayoutEffect(() => {
    if (actif) return enregistrerRetourAndroid(action, priorite)
  }, [actif, action, priorite])
}
