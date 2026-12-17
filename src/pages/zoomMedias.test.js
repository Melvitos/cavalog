import test from 'node:test'
import assert from 'node:assert/strict'
import { limiterPositionMedia, positionZoomMedia } from './zoomMedias.js'

const fenetre = { left: 10, top: 20, width: 400, height: 600 }
const image = { largeur: 1200, hauteur: 600 }

test('limite le déplacement selon la taille visible de la photo, même en format paysage', () => {
  assert.deepEqual(limiterPositionMedia({ x: 500, y: -500 }, 3, fenetre, image), { x: 400, y: 0 })
  assert.deepEqual(limiterPositionMedia({ x: 100, y: 100 }, 1, fenetre, image), { x: 0, y: 0 })
  assert.deepEqual(limiterPositionMedia({ x: 100, y: 100 }, 3, fenetre, { largeur: 0, hauteur: 0 }), { x: 0, y: 0 })
})

test('conserve le point du pincement pendant le zoom et revient au centre au dézoom', () => {
  const carre = { largeur: 400, hauteur: 600 }
  const point = { x: 260, y: 370 }
  const position = positionZoomMedia({ x: 0, y: 0 }, 1, 2, point, point, fenetre, carre)
  assert.deepEqual(position, { x: -50, y: -50 })
  assert.deepEqual(positionZoomMedia(position, 2, 1, point, point, fenetre, carre), { x: 0, y: 0 })
})

test('déplace la photo lorsque le centre des deux doigts se déplace', () => {
  const depart = { x: 210, y: 320 }
  const arrivee = { x: 250, y: 360 }
  assert.deepEqual(
    positionZoomMedia({ x: 0, y: 0 }, 2, 2, depart, arrivee, fenetre, { largeur: 400, hauteur: 600 }),
    { x: 40, y: 40 },
  )
})
