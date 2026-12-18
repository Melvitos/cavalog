import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let serveur
let Fiche

before(async () => {
  serveur = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  ;({ default: Fiche } = await serveur.ssrLoadModule('/src/pages/Fiche.jsx'))
})

after(async () => {
  await serveur?.close()
})

test('associe chaque libellé à son champ sans conflit avec les titres des rubriques', () => {
  const html = renderToStaticMarkup(React.createElement(Fiche, {
    selectedProfile: {
      name: 'Cheval',
      contacts: 'Ancien contact',
      contactsListe: [{ id: 'contact', nom: 'Vétérinaire', telephone: '+33 6 12 34 56 78' }],
    },
    isOpen: true,
    onClose: () => {},
    onUpdateProfile: () => {},
  }))
  const labels = [...html.matchAll(/<label for="([^"]+)"/g)].map((match) => match[1])
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])

  assert.equal(labels.length, 8)
  assert.match(html, /href="tel:\+33612345678"/)
  assert.match(html, /aria-label="Appeler Vétérinaire"/)
  assert.doesNotMatch(html, />Appeler</)
  assert.doesNotMatch(html, /Ancien contact/)
  assert.match(html, /aria-label="Ajouter un contact"/)
  assert.doesNotMatch(html, /> Ajouter un contact</)
  for (const id of labels) {
    assert.equal(ids.filter((valeur) => valeur === id).length, 1)
    assert.ok(new RegExp(`<(?:input|textarea)\\b[^>]*\\bid="${id}"`).test(html))
  }
})

test('propose le bouton complet sans afficher de message lorsque la liste est vide', () => {
  const html = renderToStaticMarkup(React.createElement(Fiche, {
    selectedProfile: { name: 'Cheval', contacts: 'Ancien contact' },
    isOpen: true,
    onClose: () => {},
    onUpdateProfile: () => {},
  }))
  assert.match(html, /> Ajouter un contact</)
  assert.doesNotMatch(html, /aria-label="Ajouter un contact"/)
  assert.doesNotMatch(html, /Aucun contact pour le moment|Ancien contact/)
  assert.doesNotMatch(html, /Les informations essentielles|Les informations à retenir|Les personnes à garder sous la main/)
})
