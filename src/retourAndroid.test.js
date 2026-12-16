import test from 'node:test'
import assert from 'node:assert/strict'
import { ecouterRetourAndroid, enregistrerRetourAndroid, executerRetourAndroid } from './retourAndroid.js'

test('le retour vise uniquement l’écran le plus prioritaire encore ouvert', () => {
  const appels = []
  const retirerPage = enregistrerRetourAndroid(() => appels.push('page'), 20)
  const retirerModale = enregistrerRetourAndroid(() => appels.push('modale'), 30)

  assert.equal(executerRetourAndroid(), true)
  assert.deepEqual(appels, ['modale'])

  retirerModale()
  assert.equal(executerRetourAndroid(), true)
  assert.deepEqual(appels, ['modale', 'page'])

  retirerPage()
  assert.equal(executerRetourAndroid(), false)
})

test('le geste confirmé et le retour classique déclenchent un seul retour chacun', async () => {
  const callbacks = new Map()
  const retraits = []
  const app = {
    addListener(nom, callback) {
      callbacks.set(nom, callback)
      return Promise.resolve({ remove: async () => retraits.push(nom) })
    },
  }
  let retours = 0
  const arreter = ecouterRetourAndroid(app, () => { retours += 1 })
  await Promise.resolve()

  for (const phase of ['start', 'progress', 'cancel']) callbacks.get('edgeGesture')({ phase })
  assert.equal(retours, 0)
  callbacks.get('edgeGesture')({ phase: 'commit' })
  callbacks.get('backButton')({})
  assert.equal(retours, 2)

  arreter()
  callbacks.get('edgeGesture')({ phase: 'commit' })
  assert.equal(retours, 2)
  assert.deepEqual(retraits.sort(), ['backButton', 'edgeGesture'])
})

test('retire les écouteurs inscrits après le démontage', async () => {
  const resolutions = []
  const retraits = []
  const app = {
    addListener(nom) {
      return new Promise((resolve) => resolutions.push(() =>
        resolve({ remove: async () => retraits.push(nom) }),
      ))
    },
  }
  const arreter = ecouterRetourAndroid(app, () => {})
  arreter()
  resolutions.forEach((resoudre) => resoudre())
  await Promise.resolve()
  assert.deepEqual(retraits.sort(), ['backButton', 'edgeGesture'])
})
