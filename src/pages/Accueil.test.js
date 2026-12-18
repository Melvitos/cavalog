import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let serveur
let Accueil

before(async () => {
  serveur = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  ;({ default: Accueil } = await serveur.ssrLoadModule('/src/pages/Accueil.jsx'))
})

after(async () => {
  await serveur?.close()
  delete globalThis.localStorage
})

function afficher(valeurs, inaccessible, profilIndependant = true) {
  globalThis.localStorage = {
    getItem(cle) {
      if (cle === inaccessible) throw new Error('Stockage inaccessible')
      return valeurs[cle] ?? null
    },
  }
  return renderToStaticMarkup(React.createElement(Accueil, {
    selectedProfile: { id: 'profil', name: 'Cheval', imageUrl: 'data:image/png;base64,AA==', profilIndependant },
    onSauvegarde: () => {},
  }))
}

test('ne signale plus la présence de données anciennes mais les conserve', () => {
  const valeurs = { 'cavaluma-mes-exercices': '[]' }
  assert.doesNotMatch(afficher(valeurs), /Des données anciennes non attribuées sont conservées/)
  assert.equal(valeurs['cavaluma-mes-exercices'], '[]')
})

test('signale toujours les erreurs de lecture et les données non attribuables au profil', () => {
  assert.match(afficher({}, 'cavaluma-mes-exercices'), /Impossible de vérifier la présence de données anciennes/)
  assert.match(afficher({ 'cavalog-mes-exercices': '[]' }, 'cavaluma-exercices-planifies'), /Impossible de vérifier toutes les données anciennes/)
  assert.match(afficher({ 'cavaluma-mes-exercices': '[]' }, null, false), /Des données anciennes ne peuvent pas être attribuées automatiquement/)
})
