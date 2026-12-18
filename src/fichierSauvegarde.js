import { Capacitor, registerPlugin } from '@capacitor/core'

const fichiers = registerPlugin('FichierSauvegarde')

export async function enregistrerFichier(blob, nom) {
  if (Capacitor.getPlatform() !== 'android') {
    const url = URL.createObjectURL(blob)
    const lien = document.createElement('a')
    lien.href = url
    lien.download = nom
    document.body.appendChild(lien)
    lien.click()
    lien.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
    return true
  }

  const resultat = await fichiers.creer({ nom })
  if (resultat.annule) return false
  try {
    for (let debut = 0; debut < blob.size; debut += 196608) {
      const octets = new Uint8Array(await blob.slice(debut, debut + 196608).arrayBuffer())
      let binaire = ''
      for (let index = 0; index < octets.length; index += 24576) {
        binaire += String.fromCharCode(...octets.subarray(index, index + 24576))
      }
      await fichiers.ecrire({ base64: btoa(binaire) })
    }
    await fichiers.fermer()
    return true
  } catch (error) {
    try {
      await fichiers.fermer()
    } catch (fermeture) {
      console.error('Impossible de fermer le fichier de sauvegarde', fermeture)
    }
    throw error
  }
}
