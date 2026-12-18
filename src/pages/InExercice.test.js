import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let serveur
let InExercice

before(async () => {
  serveur = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  ;({ default: InExercice } = await serveur.ssrLoadModule('/src/pages/InExercice.jsx'))
})

after(async () => {
  await serveur?.close()
})

function afficher(proprietes) {
  return renderToStaticMarkup(React.createElement(InExercice, {
    exercice: { titre: 'Exercice', categorie: 'Dressage' },
    ...proprietes,
  }))
}

test('affiche la durée de la séance et indique les durées inconnues', () => {
  assert.match(afficher({ dureeSeance: 90.5 }), /Durée de la séance<\/h4>.*90,5 min/)
  assert.match(afficher({ dureeSeance: null }), /Durée de la séance<\/h4>.*À compléter/)
})

test('ne présente pas de durée de séance dans le catalogue ou en modification', () => {
  assert.doesNotMatch(afficher({}), /Durée de la séance/)
  assert.doesNotMatch(afficher({ dureeSeance: 45, modeCreation: true }), /Durée de la séance/)
})
