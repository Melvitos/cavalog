import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { ajouterMedia, enregistrerVignetteMedia, lireMediasProfil } from './mediaStorage.js'

afterEach(() => {
  delete globalThis.indexedDB
})

test('initialise la base lors de la première lecture', async () => {
  const indexes = []
  let fermee = false
  const transaction = {
    objectStore: () => ({ index: () => ({ getAll: () => ({ result: [] }) }) }),
  }
  const db = {
    createObjectStore(nom, options) {
      assert.equal(nom, 'medias')
      assert.deepEqual(options, { keyPath: 'id' })
      return { createIndex: (nomIndex, cle) => indexes.push([nomIndex, cle]) }
    },
    transaction() {
      queueMicrotask(() => transaction.oncomplete())
      return transaction
    },
    close() { fermee = true },
  }
  globalThis.indexedDB = {
    open() {
      const request = { result: db }
      queueMicrotask(() => {
        request.onupgradeneeded()
        request.onsuccess()
      })
      return request
    },
  }

  assert.deepEqual(await lireMediasProfil('profil'), [])
  assert.deepEqual(indexes, [['jour', ['profileId', 'date']], ['profil', 'profileId']])
  assert.equal(fermee, true)
})

test('rejette une initialisation qui échoue et annule sa transaction', async () => {
  const erreur = new Error('Création impossible')
  let annulee = false
  globalThis.indexedDB = {
    open() {
      const request = {
        result: { createObjectStore() { throw erreur } },
        transaction: { abort() { annulee = true } },
      }
      queueMicrotask(() => request.onupgradeneeded())
      return request
    },
  }

  await assert.rejects(lireMediasProfil('profil'), erreur)
  assert.equal(annulee, true)
})

test('ferme une connexion ouverte après le rejet pour blocage', async () => {
  let fermee = false
  globalThis.indexedDB = {
    open() {
      const request = { result: { close() { fermee = true } } }
      queueMicrotask(() => {
        request.onblocked()
        request.onsuccess()
      })
      return request
    },
  }

  await assert.rejects(lireMediasProfil('profil'), /bloqué/)
  assert.equal(fermee, true)
})

test('annule une mise à niveau qui commence après un blocage', async () => {
  let annulee = false
  let creee = false
  globalThis.indexedDB = {
    open() {
      const request = {
        result: { createObjectStore() { creee = true } },
        transaction: { abort() { annulee = true } },
      }
      queueMicrotask(() => {
        request.onblocked()
        request.onupgradeneeded()
      })
      return request
    },
  }

  await assert.rejects(lireMediasProfil('profil'), /bloqué/)
  assert.equal(annulee, true)
  assert.equal(creee, false)
})

test('remonte une erreur d’ouverture et une erreur de transaction', async () => {
  const erreurOuverture = new Error('Ouverture impossible')
  globalThis.indexedDB = {
    open() {
      const request = { error: erreurOuverture }
      queueMicrotask(() => request.onerror())
      return request
    },
  }
  await assert.rejects(lireMediasProfil('profil'), erreurOuverture)

  const erreurTransaction = new Error('Transaction impossible')
  let fermee = false
  globalThis.indexedDB = {
    open() {
      const request = { result: {
        transaction() { throw erreurTransaction },
        close() { fermee = true },
      } }
      queueMicrotask(() => request.onsuccess())
      return request
    },
  }
  await assert.rejects(ajouterMedia({ id: 'media', profileId: 'profil' }), erreurTransaction)
  assert.equal(fermee, true)
})

test('remonte une transaction annulée par IndexedDB', async () => {
  const erreur = new Error('Quota dépassé')
  let fermee = false
  const transaction = {
    error: erreur,
    objectStore: () => ({ add() {} }),
  }
  globalThis.indexedDB = {
    open() {
      const request = { result: {
        transaction() {
          queueMicrotask(() => transaction.onabort())
          return transaction
        },
        close() { fermee = true },
      } }
      queueMicrotask(() => request.onsuccess())
      return request
    },
  }

  await assert.rejects(ajouterMedia({ id: 'media', profileId: 'profil' }), erreur)
  assert.equal(fermee, true)
})

test('annule et signale une erreur dans une écriture asynchrone', async () => {
  const erreur = new Error('Écriture impossible')
  let fermee = false
  const requestMedia = { result: { id: 'media' } }
  const transaction = {
    objectStore: () => ({
      get() {
        queueMicrotask(() => requestMedia.onsuccess())
        return requestMedia
      },
      put() { throw erreur },
    }),
    abort() { queueMicrotask(() => transaction.onabort()) },
  }
  globalThis.indexedDB = {
    open() {
      const request = { result: {
        transaction: () => transaction,
        close() { fermee = true },
      } }
      queueMicrotask(() => request.onsuccess())
      return request
    },
  }

  await assert.rejects(enregistrerVignetteMedia('media', new Blob()), erreur)
  assert.equal(fermee, true)
})
