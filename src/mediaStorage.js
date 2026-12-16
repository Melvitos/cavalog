const profilsSupprimes = new Set()

function ouvrirBase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('cavaluma-medias', 1)
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('medias', { keyPath: 'id' })
      store.createIndex('jour', ['profileId', 'date'])
      store.createIndex('profil', 'profileId')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Stockage des médias bloqué'))
  })
}

async function transactionMedias(mode, operation) {
  const db = await ouvrirBase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('medias', mode)
    const store = transaction.objectStore('medias')
    let result
    try {
      result = operation(store)
    } catch (error) {
      db.close()
      reject(error)
      return
    }
    transaction.oncomplete = () => {
      db.close()
      resolve(result?.result)
    }
    transaction.onabort = () => {
      db.close()
      reject(transaction.error || new Error('Transaction des médias annulée'))
    }
  })
}

export function lireMedias(profileId, date) {
  return transactionMedias('readonly', (store) =>
    store.index('jour').getAll([profileId, date]),
  )
}

export function ajouterMedia(media) {
  return transactionMedias('readwrite', (store) => {
    if (profilsSupprimes.has(media.profileId)) {
      throw new Error('Profil supprimé')
    }
    return store.add(media)
  })
}

export function enregistrerVignetteMedia(id, vignette) {
  return transactionMedias('readwrite', (store) => {
    const request = store.get(id)
    request.onsuccess = () => {
      if (request.result) {
        store.put({ ...request.result, vignette })
      }
    }
  })
}

export function supprimerMedia(id) {
  return transactionMedias('readwrite', (store) => store.delete(id))
}

export async function supprimerMediasProfil(profileId) {
  profilsSupprimes.add(profileId)
  try {
    await transactionMedias('readwrite', (store) => {
      const request = store.index('profil').openKeyCursor(IDBKeyRange.only(profileId))
      request.onsuccess = () => {
        const cursor = request.result
        if (!cursor) return
        store.delete(cursor.primaryKey)
        cursor.continue()
      }
    })
  } catch (error) {
    profilsSupprimes.delete(profileId)
    throw error
  }
}
