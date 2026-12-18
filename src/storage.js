import { verifierListeContacts } from './contacts.js'

export function lireDonnees(cle, verifier, anciennesCles = []) {
  if (!cle) return { etat: 'absente', valeur: null }

  let valeurBrute = null
  try {
    for (const cleCandidate of [cle, ...anciennesCles]) {
      valeurBrute = localStorage.getItem(cleCandidate)
      if (valeurBrute !== null) break
    }
  } catch {
    return { etat: 'inaccessible', valeur: null }
  }

  if (valeurBrute === null) return { etat: 'absente', valeur: null }

  try {
    const valeur = JSON.parse(valeurBrute)
    if (verifier(valeur)) return { etat: 'valide', valeur }
  } catch {
    // La valeur brute reste dans le stockage pour permettre sa récupération.
  }
  return { etat: 'corrompue', valeur: null }
}

export function profileStorageKey(profileId, type) {
  if (!profileId) return null
  return `cavaluma:${profileId}:${type}`
}

export function jourLocal(date = new Date()) {
  const mois = String(date.getMonth() + 1).padStart(2, '0')
  const jour = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${mois}-${jour}`
}

export function rappelExportNecessaire(profileId, jour) {
  return localStorage.getItem(profileStorageKey(profileId, 'rappel-export')) !== jour
}

export function masquerRappelExport(profileId, jour) {
  const cle = profileStorageKey(profileId, 'rappel-export')
  if (!cle) throw new Error('Profil invalide')
  localStorage.setItem(cle, jour)
  if (localStorage.getItem(cle) !== jour) throw new Error('Vérification du rappel impossible')
}

export function verifierProfils(profils) {
  if (!Array.isArray(profils)) return false
  const ids = new Set()
  return profils.every((profil) => {
    if (!profil || typeof profil !== 'object' || Array.isArray(profil)) return false
    if (typeof profil.id !== 'string' || !profil.id || ids.has(profil.id)) return false
    ids.add(profil.id)
    return (profil.contactsListe === undefined || verifierListeContacts(profil.contactsListe)) && [
      'name', 'imageUrl', 'race', 'age', 'taille', 'robe', 'poids',
      'contacts', 'antecedentsMedicaux', 'maladies', 'dateNaissance',
    ].every((champ) => profil[champ] === undefined || typeof profil[champ] === 'string')
  })
}

export function verifierNotes(valeur) {
  return valeur && typeof valeur === 'object' && !Array.isArray(valeur) &&
    Object.values(valeur).every((note) => typeof note === 'string')
}

const CLE_SUPPRESSION_PROFIL = 'cavaluma-suppression-profil'

export function lireSuppressionProfil() {
  return lireDonnees(CLE_SUPPRESSION_PROFIL, (valeur) =>
    valeur && typeof valeur === 'object' && !Array.isArray(valeur) &&
    valeur.version === 1 && typeof valeur.profileId === 'string' &&
    valeur.profileId.length > 0 && valeur.confirmation === valeur.profileId,
  )
}

export function enregistrerSuppressionProfil(profileId) {
  if (typeof profileId !== 'string' || !profileId) throw new Error('Profil invalide')
  if (lireSuppressionProfil().etat !== 'absente') {
    throw new Error('Une suppression existe déjà ou ne peut pas être lue')
  }
  const journal = JSON.stringify({ version: 1, profileId, confirmation: profileId })
  localStorage.setItem(CLE_SUPPRESSION_PROFIL, journal)
  if (localStorage.getItem(CLE_SUPPRESSION_PROFIL) !== journal) {
    throw new Error('Vérification de la suppression impossible')
  }
}

export function terminerSuppressionProfil(profileId) {
  const journal = lireSuppressionProfil()
  if (journal.etat !== 'valide' || journal.valeur.profileId !== profileId) {
    throw new Error('Suppression en attente illisible ou différente')
  }
  localStorage.removeItem(CLE_SUPPRESSION_PROFIL)
  if (localStorage.getItem(CLE_SUPPRESSION_PROFIL) !== null) {
    throw new Error('Vérification de la fin de suppression impossible')
  }
}

export function verifierExercices(exercices) {
  const champsTexte = [
    'titre', 'categorie', 'iconeNom', 'objectif', 'difficulte',
    'duree', 'materiel', 'allure',
  ]
  return Array.isArray(exercices) && exercices.every((exercice) => {
    if (!exercice || typeof exercice !== 'object' || Array.isArray(exercice)) return false
    if (!champsTexte.every((champ) =>
      exercice[champ] === undefined || typeof exercice[champ] === 'string' ||
      (exercice[champ] === null && champ !== 'titre' && champ !== 'categorie')
    )) return false
    if (
      exercice.deroulement !== undefined &&
      exercice.deroulement !== null &&
      typeof exercice.deroulement !== 'string' &&
      !(Array.isArray(exercice.deroulement) && exercice.deroulement.every((etape) => typeof etape === 'string'))
    ) return false
    return exercice.date === undefined || exercice.date === null ||
      typeof exercice.date === 'string' || typeof exercice.date === 'number'
  })
}

export function lireAnciennesDonneesGlobales() {
  let presentes = false
  try {
    for (const type of ['mes-exercices', 'exercices-planifies', 'notes-calendrier']) {
      for (const prefixe of ['cavaluma', 'cavalog']) {
        if (localStorage.getItem(`${prefixe}-${type}`) !== null) presentes = true
      }
    }
  } catch {
    return presentes ? 'presentes-inaccessibles' : 'inaccessibles'
  }
  return presentes ? 'presentes' : 'absentes'
}

export function lireDonneesProfil(profileId, type, verifier, profilIndependant = false) {
  const resultat = lireDonnees(profileStorageKey(profileId, type), verifier)
  if (!profileId || resultat.etat !== 'absente') return resultat

  try {
    const ancienneCavaluma = localStorage.getItem(`cavaluma-${type}`)
    const ancienneCavalog = localStorage.getItem(`cavalog-${type}`)
    if ((ancienneCavaluma !== null || ancienneCavalog !== null) && profilIndependant !== true) {
      return { etat: 'ancienne', valeur: null }
    }
  } catch {
    return { etat: 'inaccessible', valeur: null }
  }
  return resultat
}

export function messageErreurLecture(etat) {
  if (etat === 'ancienne') {
    return 'Des données anciennes ne peuvent pas être attribuées automatiquement à ce profil. Elles ont été conservées.'
  }
  if (etat === 'corrompue') {
    return 'Des données enregistrées sont illisibles. Elles ont été conservées et ne seront pas remplacées.'
  }
  if (etat === 'inaccessible') {
    return 'Impossible de lire les données enregistrées. Elles ne seront pas remplacées.'
  }
  return ''
}

export function creerSauvegardeLocale({ cle, valeurInitiale, autorisee, preparer, signaler }) {
  let valeur = valeurInitiale
  let enEchec = false

  function enregistrer() {
    try {
      const json = JSON.stringify(preparer(valeur))
      if (typeof json !== 'string') throw new Error('Données non sérialisables')
      localStorage.setItem(cle, json)
      if (localStorage.getItem(cle) !== json) throw new Error('Vérification de la sauvegarde impossible')
    } catch (error) {
      if (!enEchec) {
        enEchec = true
        console.error('Impossible de sauvegarder les données locales.', error)
        signaler(cle, enregistrer)
      }
      return false
    }
    if (enEchec) {
      enEchec = false
      signaler(cle, null)
    }
    return true
  }

  return {
    get valeur() {
      return valeur
    },
    adopter(nouvelleValeur) {
      if (!cle || !autorisee || enEchec) {
        throw new Error('Synchronisation interdite : sauvegarde non disponible')
      }
      valeur = nouvelleValeur
    },
    modifier(modification) {
      if (!cle || !autorisee) {
        throw new Error('Sauvegarde interdite : données non disponibles')
      }
      const suivante = typeof modification === 'function' ? modification(valeur) : modification
      if (Object.is(suivante, valeur)) return true
      valeur = suivante
      return enregistrer()
    },
  }
}

export function clearProfileData(profileId) {
  if (typeof profileId !== 'string' || !profileId) throw new Error('Profil invalide')

  ;[
    'mes-exercices',
    'exercices-planifies',
    'notes-calendrier',
    'rappel-export',
  ].forEach((type) => {
    const cle = profileStorageKey(profileId, type)
    localStorage.removeItem(cle)
    if (localStorage.getItem(cle) !== null) {
      throw new Error('Vérification de la suppression des données impossible')
    }
  })
}
