import { ajouterMedias, lireMediasProfil, supprimerMediasProfil } from './mediaStorage.js'
import { lireDonneesProfil, profileStorageKey, verifierExercices, verifierNotes, verifierProfils } from './storage.js'

const types = {
  'mes-exercices': verifierExercices,
  'exercices-planifies': verifierExercices,
  'notes-calendrier': verifierNotes,
}

function creerId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

async function encoderBlob(blob) {
  if (!(blob instanceof Blob)) throw new Error('Média illisible')
  const octets = new Uint8Array(await blob.arrayBuffer())
  let base64 = ''
  // Les blocs sont multiples de trois pour pouvoir concaténer leur encodage.
  for (let debut = 0; debut < octets.length; debut += 24576) {
    const bloc = octets.subarray(debut, debut + 24576)
    base64 += btoa(String.fromCharCode(...bloc))
  }
  return { type: blob.type, base64 }
}

function decoderBlob(valeur) {
  if (!valeur || typeof valeur.type !== 'string' || typeof valeur.base64 !== 'string' ||
      valeur.base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(valeur.base64)) {
    throw new Error('Média invalide dans la sauvegarde')
  }
  const binaire = atob(valeur.base64)
  const octets = new Uint8Array(binaire.length)
  for (let index = 0; index < binaire.length; index++) octets[index] = binaire.charCodeAt(index)
  return new Blob([octets], { type: valeur.type })
}

export async function exporterProfil(profil) {
  if (!verifierProfils([profil])) throw new Error('Profil invalide')
  const donnees = {}
  for (const [type, verifier] of Object.entries(types)) {
    const lecture = lireDonneesProfil(profil.id, type, verifier, profil.profilIndependant)
    if (lecture.etat !== 'valide' && lecture.etat !== 'absente') {
      throw new Error(`Impossible de sauvegarder ${type} : données ${lecture.etat}`)
    }
    donnees[type] = lecture.valeur
  }
  const medias = await lireMediasProfil(profil.id)
  const copies = []
  for (const media of medias) {
    copies.push({
      ...media,
      blob: await encoderBlob(media.blob),
      ...(media.vignette ? { vignette: await encoderBlob(media.vignette) } : {}),
    })
  }
  return new Blob([JSON.stringify({ format: 'cavaluma-profil', version: 1, profil, donnees, medias: copies })], {
    type: 'application/json',
  })
}

export function lireSauvegarde(texte) {
  const sauvegarde = JSON.parse(texte)
  if (!sauvegarde || sauvegarde.format !== 'cavaluma-profil' || sauvegarde.version !== 1 ||
      !verifierProfils([sauvegarde.profil]) || !sauvegarde.donnees ||
      typeof sauvegarde.donnees !== 'object' || Array.isArray(sauvegarde.donnees) ||
      !Array.isArray(sauvegarde.medias)) throw new Error('Fichier de sauvegarde invalide')
  for (const [type, verifier] of Object.entries(types)) {
    if (!Object.hasOwn(sauvegarde.donnees, type) ||
        (sauvegarde.donnees[type] !== null && !verifier(sauvegarde.donnees[type]))) {
      throw new Error(`Données ${type} invalides`)
    }
  }
  const medias = sauvegarde.medias.map((media) => {
    if (!media || typeof media !== 'object' || Array.isArray(media) ||
        typeof media.id !== 'string' || !media.id || media.profileId !== sauvegarde.profil.id ||
        typeof media.date !== 'string' || typeof media.nom !== 'string' ||
        !['image', 'video'].includes(media.type) ||
        typeof media.ordre !== 'number' || !Number.isFinite(media.ordre)) {
      throw new Error('Média invalide dans la sauvegarde')
    }
    return {
      ...media,
      blob: decoderBlob(media.blob),
      ...(media.vignette ? { vignette: decoderBlob(media.vignette) } : {}),
    }
  })
  return { profil: sauvegarde.profil, donnees: sauvegarde.donnees, medias }
}

export async function importerProfil(sauvegarde, profils) {
  if (!verifierProfils(profils)) throw new Error('Liste des profils invalide')
  const id = creerId()
  const cles = Object.keys(types).map((type) => profileStorageKey(id, type))
  if (profils.some((profil) => profil.id === id) || cles.some((cle) => localStorage.getItem(cle) !== null)) {
    throw new Error('Identifiant de profil déjà utilisé')
  }
  const profil = { ...sauvegarde.profil, id, profilIndependant: true }
  const medias = sauvegarde.medias.map((media) => ({ ...media, id: creerId(), profileId: id }))
  let publicationCommencee = false
  let mediasAjoutes = false
  try {
    for (const [type, valeur] of Object.entries(sauvegarde.donnees)) {
      if (!Object.hasOwn(types, type) || valeur === null) continue
      const cle = profileStorageKey(id, type)
      const json = JSON.stringify(valeur)
      localStorage.setItem(cle, json)
      if (localStorage.getItem(cle) !== json) throw new Error('Vérification des données impossible')
    }
    await ajouterMedias(medias)
    mediasAjoutes = true
    const liste = JSON.stringify([...profils, profil])
    publicationCommencee = true
    localStorage.setItem('cavaluma-profils', liste)
    if (localStorage.getItem('cavaluma-profils') !== liste) throw new Error('Vérification du profil impossible')
  } catch (error) {
    if (!publicationCommencee) {
      for (const cle of cles) {
        try {
          localStorage.removeItem(cle)
        } catch (nettoyage) {
          console.error('Nettoyage des données importées incomplet', nettoyage)
        }
      }
      if (mediasAjoutes) {
        try {
          await supprimerMediasProfil(id)
        } catch (nettoyage) {
          console.error('Nettoyage des médias importés incomplet', nettoyage)
        }
      }
    }
    throw error
  }
  return profil
}
