const profilsSupprimes = new Set()

function ouvrirBase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('cavaluma-medias', 1)
    let abandonnee = false
    request.onupgradeneeded = () => {
      try {
        if (abandonnee) {
          request.transaction.abort()
          return
        }
        const store = request.result.createObjectStore('medias', { keyPath: 'id' })
        store.createIndex('jour', ['profileId', 'date'])
        store.createIndex('profil', 'profileId')
      } catch (error) {
        abandonnee = true
        try {
          request.transaction.abort()
        } catch (annulation) {
          console.error('Impossible d’annuler l’initialisation des médias', annulation)
        }
        reject(error)
      }
    }
    request.onsuccess = () => {
      if (abandonnee) request.result.close()
      else resolve(request.result)
    }
    request.onerror = () => {
      abandonnee = true
      reject(request.error || new Error('Impossible d’ouvrir le stockage des médias'))
    }
    request.onblocked = () => {
      abandonnee = true
      reject(new Error('Stockage des médias bloqué'))
    }
  })
}

async function transactionMedias(mode, operation) {
  const db = await ouvrirBase()
  return new Promise((resolve, reject) => {
    let transaction
    let store
    try {
      transaction = db.transaction('medias', mode)
      store = transaction.objectStore('medias')
    } catch (error) {
      db.close()
      reject(error)
      return
    }
    let result
    let erreurOperation
    function echouer(error) {
      erreurOperation = error
      try {
        transaction.abort()
      } catch (annulation) {
        console.error('Impossible d’annuler la transaction des médias', annulation)
        db.close()
        reject(error)
      }
    }
    transaction.oncomplete = () => {
      db.close()
      resolve(result?.result)
    }
    transaction.onabort = () => {
      db.close()
      reject(erreurOperation || transaction.error || new Error('Transaction des médias annulée'))
    }
    try {
      result = operation(store, echouer)
    } catch (error) {
      echouer(error)
    }
  })
}

export function lireMedias(profileId, date) {
  return transactionMedias('readonly', (store) =>
    store.index('jour').getAll([profileId, date]),
  )
}

export function lireMediasProfil(profileId) {
  return transactionMedias('readonly', (store) =>
    store.index('profil').getAll(profileId),
  )
}

export function ajouterMedias(medias) {
  return transactionMedias('readwrite', (store) => {
    for (const media of medias) {
      if (profilsSupprimes.has(media.profileId)) throw new Error('Profil supprimé')
      store.add(media)
    }
  })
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
  return transactionMedias('readwrite', (store, echouer) => {
    const request = store.get(id)
    request.onsuccess = () => {
      try {
        if (request.result) {
          store.put({ ...request.result, vignette })
        }
      } catch (error) {
        echouer(error)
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
    await transactionMedias('readwrite', (store, echouer) => {
      const request = store.index('profil').openKeyCursor(IDBKeyRange.only(profileId))
      request.onsuccess = () => {
        try {
          const cursor = request.result
          if (!cursor) return
          store.delete(cursor.primaryKey)
          cursor.continue()
        } catch (error) {
          echouer(error)
        }
      }
    })
  } catch (error) {
    profilsSupprimes.delete(profileId)
    throw error
  }
}
