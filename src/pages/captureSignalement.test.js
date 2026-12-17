import test from 'node:test'
import assert from 'node:assert/strict'
import { ErreurCapture, redimensionnerCapture } from './captureSignalement.js'

function simulerNavigateur({ invalide = false, erreurEncodage = false } = {}) {
  const imageOriginale = globalThis.Image
  const documentOriginal = globalThis.document
  const creerUrl = URL.createObjectURL
  const revoquerUrl = URL.revokeObjectURL
  const appels = []
  const urlsRevoquees = []

  globalThis.Image = class {
    width = 3000
    height = 2000
    set src(_) {
      queueMicrotask(() => invalide ? this.onerror() : this.onload())
    }
  }
  globalThis.document = {
    createElement() {
      return {
        width: 0,
        height: 0,
        getContext: () => ({ drawImage() {} }),
        toDataURL(type, qualite) {
          if (erreurEncodage) throw new Error('Canvas inaccessible')
          appels.push({ largeur: this.width, hauteur: this.height, qualite })
          return `data:${type};base64,${'a'.repeat(Math.ceil(this.width * this.height * qualite))}`
        },
      }
    },
  }
  URL.createObjectURL = () => 'blob:test'
  URL.revokeObjectURL = (url) => urlsRevoquees.push(url)

  return {
    appels,
    urlsRevoquees,
    restaurer() {
      globalThis.Image = imageOriginale
      globalThis.document = documentOriginal
      URL.createObjectURL = creerUrl
      URL.revokeObjectURL = revoquerUrl
    },
  }
}

test('compresse la capture jusqu’à tenir dans la requête, même avec du texte multioctet', async () => {
  const navigateur = simulerNavigateur()
  try {
    const parametres = { description: '🐴'.repeat(3000), screenshot: '', screenshot_name: 'écran.png' }
    parametres.screenshot = await redimensionnerCapture({}, parametres)
    const requete = {
      lib_version: '5.0.3',
      user_id: 'PZsTEUTgeCo_Re36x',
      service_id: 'cavaluma_outlook',
      template_id: 'template_cavaluma_signal',
      template_params: parametres,
    }
    assert.ok(new TextEncoder().encode(JSON.stringify(requete)).length < 50000)
    assert.match(parametres.screenshot, /^data:image\/jpeg;base64,/)
    assert.ok(navigateur.appels.some(({ largeur }) => largeur < 1280))
    assert.deepEqual(navigateur.urlsRevoquees, ['blob:test'])
  } finally {
    navigateur.restaurer()
  }
})

test('signale une image illisible ou un échec du traitement et libère son URL', async () => {
  for (const options of [{ invalide: true }, { erreurEncodage: true }]) {
    const navigateur = simulerNavigateur(options)
    try {
      await assert.rejects(redimensionnerCapture({}, {}), ErreurCapture)
      assert.deepEqual(navigateur.urlsRevoquees, ['blob:test'])
    } finally {
      navigateur.restaurer()
    }
  }
})

test('refuse une capture si les autres paramètres dépassent déjà le budget', async () => {
  await assert.rejects(redimensionnerCapture({}, { description: '🐴'.repeat(12000) }), ErreurCapture)
})
