import test from 'node:test'
import assert from 'node:assert/strict'
import { exporterProfil, importerProfil, lireSauvegarde } from './sauvegardeProfil.js'

function sauvegarde() {
  return {
    format: 'cavaluma-profil',
    version: 1,
    profil: {
      id: 'profil', name: 'Cheval', imageUrl: 'data:image/png;base64,AA==',
      contacts: 'Ancien contact',
      contactsListe: [{ id: 'contact', nom: 'Vétérinaire', telephone: '06 12 34 56 78' }],
    },
    donnees: {
      'mes-exercices': [{ titre: 'Exercice', categorie: 'Dressage' }],
      'exercices-planifies': [{ titre: 'Séance', date: '2026-01-02' }],
      'notes-calendrier': { '2026-01-02': 'Note' },
    },
    medias: [{
      id: 'media', profileId: 'profil', date: '2026-01-02', nom: 'video.mp4',
      type: 'video', ordre: 1, blob: { type: 'video/mp4', base64: 'AAEC/w==' },
      vignette: { type: 'image/jpeg', base64: 'AQI=' },
    }],
  }
}

test('restaure les données, les octets et les types des médias et vignettes', async () => {
  const resultat = lireSauvegarde(JSON.stringify(sauvegarde()))
  assert.equal(resultat.profil.name, 'Cheval')
  assert.equal(resultat.profil.contacts, 'Ancien contact')
  assert.equal(resultat.profil.contactsListe[0].telephone, '06 12 34 56 78')
  assert.equal(resultat.donnees['notes-calendrier']['2026-01-02'], 'Note')
  assert.equal(resultat.medias[0].blob.type, 'video/mp4')
  assert.deepEqual([...new Uint8Array(await resultat.medias[0].blob.arrayBuffer())], [0, 1, 2, 255])
  assert.deepEqual([...new Uint8Array(await resultat.medias[0].vignette.arrayBuffer())], [1, 2])
})

test('refuse une sauvegarde incomplète, incompatible ou contenant un média invalide', () => {
  for (const modifier of [
    (valeur) => { valeur.version = 2 },
    (valeur) => { delete valeur.donnees['notes-calendrier'] },
    (valeur) => { valeur.donnees['mes-exercices'] = {} },
    (valeur) => { valeur.medias[0].profileId = 'autre' },
    (valeur) => { valeur.medias[0].blob.base64 = 'incorrect!' },
  ]) {
    const valeur = sauvegarde()
    modifier(valeur)
    assert.throws(() => lireSauvegarde(JSON.stringify(valeur)))
  }
})

test('accepte un média volumineux sans dépasser la pile de validation', async () => {
  const valeur = sauvegarde()
  valeur.medias[0].blob.base64 = 'AAAA'.repeat(2_000_000)
  const resultat = lireSauvegarde(JSON.stringify(valeur))
  assert.equal(resultat.medias[0].blob.size, 6_000_000)
})

test('refuse d’exporter des données corrompues ou anciennes non attribuées', async () => {
  const valeurs = new Map([['cavaluma:profil:mes-exercices', '{']])
  globalThis.localStorage = { getItem: (cle) => valeurs.get(cle) ?? null }
  await assert.rejects(exporterProfil({ id: 'profil' }), /corrompue/)
  valeurs.clear()
  valeurs.set('cavaluma-notes-calendrier', '{}')
  await assert.rejects(exporterProfil({ id: 'profil' }), /ancienne/)
})

test('nettoie les données locales si le stockage des médias est inaccessible', async () => {
  const valeurs = new Map()
  let ouvertures = 0
  globalThis.localStorage = {
    getItem: (cle) => valeurs.get(cle) ?? null,
    setItem: (cle, valeur) => valeurs.set(cle, valeur),
    removeItem: (cle) => valeurs.delete(cle),
  }
  globalThis.indexedDB = {
    open() {
      ouvertures++
      throw new Error('Stockage inaccessible')
    },
  }
  try {
    await assert.rejects(importerProfil(lireSauvegarde(JSON.stringify(sauvegarde())), []), /Stockage inaccessible/)
    assert.equal(valeurs.size, 0)
    assert.equal(ouvertures, 1)
  } finally {
    delete globalThis.indexedDB
    delete globalThis.localStorage
  }
})

test('nettoie les écritures locales partielles lorsque le quota est dépassé', async () => {
  const valeurs = new Map()
  let ecritures = 0
  globalThis.localStorage = {
    getItem: (cle) => valeurs.get(cle) ?? null,
    setItem(cle, valeur) {
      if (++ecritures === 2) throw new Error('Quota dépassé')
      valeurs.set(cle, valeur)
    },
    removeItem: (cle) => valeurs.delete(cle),
  }
  try {
    await assert.rejects(importerProfil(lireSauvegarde(JSON.stringify(sauvegarde())), []), /Quota dépassé/)
    assert.equal(valeurs.size, 0)
  } finally {
    delete globalThis.localStorage
  }
})
