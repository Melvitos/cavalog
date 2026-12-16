import test from 'node:test'
import assert from 'node:assert/strict'
import { calculerStatistiques, dureeEnMinutes } from './calculStatistiques.js'

test('accepte une durée unique et refuse les durées manquantes ou en fourchette', () => {
  assert.equal(dureeEnMinutes({ dureeMinutes: 45, duree: '10 à 15 minutes' }), 45)
  assert.equal(dureeEnMinutes({ duree: '1,5 heure' }), 90)
  assert.equal(dureeEnMinutes({ duree: '10 minutes' }), 10)
  assert.equal(dureeEnMinutes({ duree: '10 à 15 minutes' }), null)
  assert.equal(dureeEnMinutes({ duree: '' }), null)
  assert.equal(dureeEnMinutes({ dureeMinutes: 0 }), null)
})

test('calcule la semaine du lundi au dimanche sans confondre durée inconnue et zéro', () => {
  const seances = [
    { date: new Date(2026, 11, 14), dureeMinutes: 30 },
    { date: new Date(2026, 11, 14), duree: '1 heure' },
    { date: new Date(2026, 11, 16), duree: '10 à 15 minutes' },
    { date: new Date(2026, 11, 21), dureeMinutes: 500 },
  ]
  const stats = calculerStatistiques(seances, 'semaine', new Date(2026, 11, 16))
  assert.deepEqual(stats.points.map((point) => point.minutes), [90, 0, 0, 0, 0, 0, 0])
  assert.equal(stats.points[2].inconnues, 1)
  assert.equal(stats.nombreSeances, 3)
  assert.equal(stats.joursActifs, 2)
  assert.equal(stats.moyenne, 90 / 7)
  assert.deepEqual(stats.aCompleter, [seances[2]])
})

test('utilise les jours du mois et les mois de l’année, y compris les années bissextiles', () => {
  const seances = [
    { date: new Date(2024, 1, 29), dureeMinutes: 60 },
    { date: new Date(2024, 2, 1), dureeMinutes: 30 },
    { date: new Date(2023, 11, 31), dureeMinutes: 99 },
  ]
  const mois = calculerStatistiques(seances, 'mois', new Date(2024, 1, 12))
  assert.equal(mois.points.length, 29)
  assert.equal(mois.points[28].minutes, 60)
  assert.equal(mois.moyenne, 60 / 29)
  const annee = calculerStatistiques(seances, 'annee', new Date(2024, 1, 12))
  assert.equal(annee.points.length, 12)
  assert.equal(annee.points[1].minutes, 60)
  assert.equal(annee.points[2].minutes, 30)
  assert.equal(annee.nombreSeances, 2)
  assert.equal(annee.moyenne, 90 / 366)
})
