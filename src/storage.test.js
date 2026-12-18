import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clearProfileData,
  creerSauvegardeLocale,
  enregistrerSuppressionProfil,
  jourLocal,
  lireAnciennesDonneesGlobales,
  lireDonnees,
  lireDonneesProfil,
  lireSuppressionProfil,
  masquerRappelExport,
  rappelExportNecessaire,
  terminerSuppressionProfil,
  verifierExercices,
  verifierProfils,
} from './storage.js'

function stockageFictif(valeurs = {}, cleInaccessible = '') {
  const donnees = new Map(Object.entries(valeurs))
  const modifications = []
  globalThis.localStorage = {
    getItem(cle) {
      if (cle === cleInaccessible) throw new Error('Stockage inaccessible')
      return donnees.has(cle) ? donnees.get(cle) : null
    },
    setItem(cle, valeur) {
      modifications.push(['set', cle, valeur])
      donnees.set(cle, valeur)
    },
    removeItem(cle) {
      modifications.push(['remove', cle])
      donnees.delete(cle)
    },
  }
  return { donnees, modifications }
}

test('rappelle chaque jour l’export de chaque profil indépendamment', () => {
  stockageFictif()
  const aujourdhui = jourLocal(new Date(2026, 11, 18, 23, 59))
  const demain = jourLocal(new Date(2026, 11, 19, 0, 0))
  assert.equal(aujourdhui, '2026-12-18')
  assert.equal(rappelExportNecessaire('a', aujourdhui), true)
  masquerRappelExport('a', aujourdhui)
  assert.equal(rappelExportNecessaire('a', aujourdhui), false)
  assert.equal(rappelExportNecessaire('b', aujourdhui), true)
  assert.equal(rappelExportNecessaire('a', demain), true)
  clearProfileData('a')
  assert.equal(rappelExportNecessaire('a', aujourdhui), true)
})

test('signale les échecs de lecture et d’écriture du rappel', () => {
  stockageFictif({}, 'cavaluma:a:rappel-export')
  assert.throws(() => rappelExportNecessaire('a', '2026-12-18'), /inaccessible/)
  assert.throws(() => masquerRappelExport('a', '2026-12-18'), /inaccessible/)
})

test('distingue les données absentes, valides, corrompues et inaccessibles sans écriture', () => {
  const stockage = stockageFictif({
    valide: '[{"titre":"Exercice fictif"}]',
    jsonInvalide: '[{',
    mauvaisFormat: '{}',
  }, 'inaccessible')
  assert.equal(lireDonnees('absente', Array.isArray).etat, 'absente')
  assert.deepEqual(lireDonnees('valide', Array.isArray), {
    etat: 'valide',
    valeur: [{ titre: 'Exercice fictif' }],
  })
  assert.equal(lireDonnees('jsonInvalide', Array.isArray).etat, 'corrompue')
  assert.equal(lireDonnees('mauvaisFormat', Array.isArray).etat, 'corrompue')
  assert.equal(lireDonnees('inaccessible', Array.isArray).etat, 'inaccessible')
  assert.equal(stockage.donnees.get('jsonInvalide'), '[{')
  assert.deepEqual(stockage.modifications, [])
})

test('lit une ancienne liste de profils sans supprimer ni remplacer la source', () => {
  const stockage = stockageFictif({ 'cavalog-profils': '[{"id":"fictif"}]' })
  const resultat = lireDonnees('cavaluma-profils', Array.isArray, ['cavalog-profils'])
  assert.deepEqual(resultat.valeur, [{ id: 'fictif' }])
  assert.equal(stockage.donnees.get('cavalog-profils'), '[{"id":"fictif"}]')
  assert.deepEqual(stockage.modifications, [])
})

test('ne contourne pas une donnée actuelle corrompue avec une ancienne valeur', () => {
  const stockage = stockageFictif({
    'cavaluma-profils': '{',
    'cavalog-profils': '[]',
  })
  assert.equal(lireDonnees('cavaluma-profils', Array.isArray, ['cavalog-profils']).etat, 'corrompue')
  assert.deepEqual(stockage.modifications, [])
})

test('préserve les données globales non attribuées et privilégie les données du profil', () => {
  const stockage = stockageFictif({
    'cavalog-mes-exercices': '[{"titre":"Ancien"}]',
    'cavaluma:profil-a:mes-exercices': '[{"titre":"Actuel"}]',
  })
  assert.equal(lireDonneesProfil('profil-b', 'mes-exercices', Array.isArray).etat, 'ancienne')
  assert.deepEqual(
    lireDonneesProfil('profil-a', 'mes-exercices', Array.isArray).valeur,
    [{ titre: 'Actuel' }],
  )
  assert.equal(stockage.donnees.get('cavalog-mes-exercices'), '[{"titre":"Ancien"}]')
  assert.deepEqual(stockage.modifications, [])
})

test('ne considère pas une ancienne donnée inaccessible comme absente', () => {
  const stockage = stockageFictif({}, 'cavaluma-notes-calendrier')
  assert.equal(lireDonneesProfil('profil-a', 'notes-calendrier', () => true).etat, 'inaccessible')
  assert.deepEqual(stockage.modifications, [])
})

test('isole plusieurs nouveaux profils tout en conservant les anciennes données globales', () => {
  const anciennes = {
    'cavaluma-mes-exercices': '[{"titre":"Ancien Cavaluma"}]',
    'cavalog-mes-exercices': '[{"titre":"Ancien Cavalog"}]',
    'cavaluma-exercices-planifies': '[{"titre":"Ancienne séance"}]',
    'cavalog-notes-calendrier': '{"2020-01-01":"Ancienne note"}',
  }
  const stockage = stockageFictif(anciennes)
  const types = ['mes-exercices', 'exercices-planifies', 'notes-calendrier']
  for (const type of types) {
    assert.equal(lireDonneesProfil('profil-existant', type, () => true).etat, 'ancienne')
    assert.equal(lireDonneesProfil('profil-existant', type, () => true, 'true').etat, 'ancienne')
    assert.equal(lireDonneesProfil('profil-nouveau', type, () => true, true).etat, 'absente')
  }

  for (const [profil, titre, note] of [
    ['profil-nouveau', 'Exercice A', 'Note A'],
    ['profil-autre', 'Exercice B', 'Note B'],
  ]) {
    for (const [type, valeur] of [
      ['mes-exercices', [{ titre }]],
      ['notes-calendrier', { '2026-01-01': note }],
    ]) {
      const sauvegarde = creerSauvegardeLocale({
        cle: `cavaluma:${profil}:${type}`,
        valeurInitiale: type === 'mes-exercices' ? [] : {},
        autorisee: true,
        preparer: (donnees) => donnees,
        signaler: () => { throw new Error('Sauvegarde fictive inattendue en échec') },
      })
      assert.equal(sauvegarde.modifier(valeur), true)
      assert.deepEqual(lireDonneesProfil(profil, type, () => true, true).valeur, valeur)
    }
  }

  assert.equal(lireAnciennesDonneesGlobales(), 'presentes')
  for (const [cle, valeur] of Object.entries(anciennes)) {
    assert.equal(stockage.donnees.get(cle), valeur)
  }
  assert.equal(stockage.modifications.some(([, cle]) => Object.hasOwn(anciennes, cle)), false)
})

test('ne contourne pas les données propres corrompues ou inaccessibles pour un nouveau profil', () => {
  const cle = 'cavaluma:profil-nouveau:mes-exercices'
  const stockage = stockageFictif({ [cle]: '{', 'cavaluma-mes-exercices': '[]' })
  assert.equal(lireDonneesProfil('profil-nouveau', 'mes-exercices', Array.isArray, true).etat, 'corrompue')
  assert.equal(stockage.donnees.get(cle), '{')
  const inaccessible = stockageFictif({ [cle]: '[]' }, cle)
  assert.equal(lireDonneesProfil('profil-nouveau', 'mes-exercices', Array.isArray, true).etat, 'inaccessible')
  assert.deepEqual(inaccessible.modifications, [])
})

test('signale une vérification des anciennes données inaccessible sans autoriser une lecture incertaine', () => {
  const stockage = stockageFictif({ 'cavaluma-notes-calendrier': '{}' }, 'cavalog-notes-calendrier')
  assert.equal(lireAnciennesDonneesGlobales(), 'presentes-inaccessibles')
  assert.equal(lireDonneesProfil('profil-nouveau', 'notes-calendrier', () => true, true).etat, 'inaccessible')
  assert.deepEqual(stockage.modifications, [])
  stockageFictif({}, 'cavaluma-mes-exercices')
  assert.equal(lireAnciennesDonneesGlobales(), 'inaccessibles')
})

test('préserve une liste dont les champs imbriqués ne sont pas utilisables', () => {
  assert.equal(verifierExercices([{
    titre: 'Exercice fictif',
    categorie: 'Dressage',
    deroulement: ['Étape'],
    objectif: null,
    date: '2026-12-16T12:00:00.000Z',
  }]), true)
  const valeurBrute = '[{"titre":"Exercice fictif","deroulement":[{}]}]'
  const stockage = stockageFictif({ 'cavaluma:profil-a:mes-exercices': valeurBrute })
  assert.equal(lireDonneesProfil('profil-a', 'mes-exercices', verifierExercices).etat, 'corrompue')
  assert.equal(stockage.donnees.get('cavaluma:profil-a:mes-exercices'), valeurBrute)
  assert.deepEqual(stockage.modifications, [])
})

test('accepte les anciens contacts et protège une liste de contacts invalide', () => {
  const profil = { id: 'profil', contacts: 'Ancien contact', contactsListe: [
    { id: 'contact', nom: 'Maréchal', telephone: '06 12 34 56 78' },
  ] }
  assert.equal(verifierProfils([profil]), true)
  assert.equal(verifierProfils([{ id: 'ancien', contacts: 'Ancien contact' }]), true)
  const invalide = JSON.stringify([{ ...profil, contactsListe: [{ id: 'contact', nom: 'Maréchal' }] }])
  const stockage = stockageFictif({ profils: invalide })
  assert.equal(lireDonnees('profils', verifierProfils).etat, 'corrompue')
  assert.equal(stockage.donnees.get('profils'), invalide)
  assert.deepEqual(stockage.modifications, [])
})

test('conserve les modifications en mémoire après échec et réessaie la dernière version', (t) => {
  t.mock.method(console, 'error', () => {})
  const stockage = stockageFictif({ notes: '{"jour":"Avant"}' })
  const enregistrer = localStorage.setItem
  let bloquer = true
  localStorage.setItem = (cle, valeur) => {
    if (bloquer) throw new Error('Quota fictif dépassé')
    enregistrer(cle, valeur)
  }
  const erreurs = new Map()
  const sauvegarde = creerSauvegardeLocale({
    cle: 'notes',
    valeurInitiale: { jour: 'Avant' },
    autorisee: true,
    preparer: (valeur) => valeur,
    signaler: (cle, reessayer) => {
      if (reessayer) erreurs.set(cle, reessayer)
      else erreurs.delete(cle)
    },
  })

  assert.equal(sauvegarde.modifier({ jour: 'Premier essai' }), false)
  assert.equal(sauvegarde.modifier({ jour: 'Dernier essai' }), false)
  assert.equal(stockage.donnees.get('notes'), '{"jour":"Avant"}')
  assert.equal(sauvegarde.valeur.jour, 'Dernier essai')
  assert.equal(erreurs.size, 1)
  assert.equal(erreurs.get('notes')(), false)
  bloquer = false
  assert.equal(erreurs.get('notes')(), true)
  assert.equal(stockage.donnees.get('notes'), '{"jour":"Dernier essai"}')
  assert.equal(erreurs.size, 0)
})

test('synchronise une valeur déjà enregistrée sans écriture ni perte d’une modification en échec', (t) => {
  t.mock.method(console, 'error', () => {})
  const stockage = stockageFictif({ profils: '["avant"]' })
  const sauvegarde = creerSauvegardeLocale({
    cle: 'profils',
    valeurInitiale: ['avant'],
    autorisee: true,
    preparer: (valeur) => valeur,
    signaler: () => {},
  })
  stockage.donnees.set('profils', '["avant","importé"]')
  sauvegarde.adopter(['avant', 'importé'])
  assert.deepEqual(sauvegarde.valeur, ['avant', 'importé'])
  assert.deepEqual(stockage.modifications, [])
  sauvegarde.modifier((profils) => [...profils, 'suivant'])
  assert.equal(stockage.donnees.get('profils'), '["avant","importé","suivant"]')
  localStorage.setItem = () => { throw new Error('Quota fictif dépassé') }
  assert.equal(sauvegarde.modifier(['modification en attente']), false)
  assert.throws(() => sauvegarde.adopter(['autre']), /Synchronisation interdite/)
  assert.deepEqual(sauvegarde.valeur, ['modification en attente'])
})

test('signale une vérification impossible et interdit l’écriture après une erreur de lecture', (t) => {
  t.mock.method(console, 'error', () => {})
  const stockage = stockageFictif({ notes: '{"jour":"Avant"}' })
  const original = localStorage.getItem
  localStorage.getItem = (cle) => cle === 'notes' ? null : original(cle)
  const erreurs = new Map()
  const sauvegarde = creerSauvegardeLocale({
    cle: 'notes',
    valeurInitiale: { jour: 'Avant' },
    autorisee: true,
    preparer: (valeur) => valeur,
    signaler: (cle, reessayer) => erreurs.set(cle, reessayer),
  })
  assert.equal(sauvegarde.modifier({ jour: 'Après' }), false)
  assert.equal(erreurs.size, 1)
  assert.equal(sauvegarde.valeur.jour, 'Après')

  const bloquee = creerSauvegardeLocale({
    cle: 'corrompue',
    valeurInitiale: [],
    autorisee: false,
    preparer: (valeur) => valeur,
    signaler: () => { throw new Error('Ne devrait pas être appelé') },
  })
  assert.throws(() => bloquee.modifier(['nouveau']), /Sauvegarde interdite/)
  assert.equal(stockage.donnees.has('corrompue'), false)
})

test('reprend le nettoyage ciblé sans toucher aux autres profils ni aux données globales', () => {
  const stockage = stockageFictif({
    'cavaluma:profil-a:mes-exercices': '[1]',
    'cavaluma:profil-a:exercices-planifies': '[2]',
    'cavaluma:profil-a:notes-calendrier': '{"jour":"note"}',
    'cavaluma:profil-b:mes-exercices': '[3]',
    'cavaluma:profil-b:exercices-planifies': '[4]',
    'cavaluma:profil-b:notes-calendrier': '{"jour":"autre"}',
    'cavaluma-mes-exercices': '[5]',
  })
  enregistrerSuppressionProfil('profil-a')
  const retirer = localStorage.removeItem
  localStorage.removeItem = (cle) => {
    if (cle === 'cavaluma:profil-a:exercices-planifies') throw new Error('Interruption fictive')
    retirer(cle)
  }
  assert.throws(() => clearProfileData('profil-a'), /Interruption fictive/)
  assert.equal(lireSuppressionProfil().valeur.profileId, 'profil-a')
  localStorage.removeItem = retirer
  clearProfileData(lireSuppressionProfil().valeur.profileId)
  terminerSuppressionProfil('profil-a')
  assert.equal(lireSuppressionProfil().etat, 'absente')
  assert.equal(stockage.donnees.has('cavaluma:profil-a:mes-exercices'), false)
  assert.equal(stockage.donnees.has('cavaluma:profil-a:exercices-planifies'), false)
  assert.equal(stockage.donnees.has('cavaluma:profil-a:notes-calendrier'), false)
  assert.equal(stockage.donnees.get('cavaluma:profil-b:mes-exercices'), '[3]')
  assert.equal(stockage.donnees.get('cavaluma:profil-b:exercices-planifies'), '[4]')
  assert.equal(stockage.donnees.get('cavaluma:profil-b:notes-calendrier'), '{"jour":"autre"}')
  assert.equal(stockage.donnees.get('cavaluma-mes-exercices'), '[5]')
})

test('ne remplace pas un journal illisible ni ne termine une autre suppression', () => {
  const stockage = stockageFictif({ 'cavaluma-suppression-profil': '{"version":1,"profileId":"profil-a","confirmation":"profil-b"}' })
  assert.equal(lireSuppressionProfil().etat, 'corrompue')
  assert.throws(() => enregistrerSuppressionProfil('profil-b'))
  assert.throws(() => terminerSuppressionProfil('profil-b'))
  assert.deepEqual(stockage.modifications, [])
  stockage.donnees.delete('cavaluma-suppression-profil')
  enregistrerSuppressionProfil('profil-a')
  assert.throws(() => terminerSuppressionProfil('profil-b'))
  assert.equal(lireSuppressionProfil().valeur.profileId, 'profil-a')
})

test('préserve le journal lorsque sa vérification ou sa suppression échoue', () => {
  const stockage = stockageFictif()
  const lire = localStorage.getItem
  let masquer = true
  localStorage.getItem = (cle) =>
    masquer && cle === 'cavaluma-suppression-profil' ? null : lire(cle)
  assert.throws(() => enregistrerSuppressionProfil('profil-a'), /Vérification/)
  masquer = false
  assert.equal(lireSuppressionProfil().valeur.profileId, 'profil-a')
  localStorage.removeItem = () => { throw new Error('Suppression fictive impossible') }
  assert.throws(() => terminerSuppressionProfil('profil-a'), /Suppression fictive/)
  assert.equal(stockage.donnees.has('cavaluma-suppression-profil'), true)
})
