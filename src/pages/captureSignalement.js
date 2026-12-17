// Garde une marge sous 50 Ko pour l'enveloppe JSON ajoutée par le SDK EmailJS.
const TAILLE_MAX_PARAMETRES = 44000
const QUALITES = [0.75, 0.6, 0.45, 0.3, 0.2]

export class ErreurCapture extends Error {}

export function redimensionnerCapture(fichier, parametres) {
  const tailleSansCapture = new TextEncoder().encode(JSON.stringify({
    ...parametres,
    screenshot: '',
  })).length
  const tailleDisponible = TAILLE_MAX_PARAMETRES - tailleSansCapture

  if (tailleDisponible <= 0) {
    return Promise.reject(new ErreurCapture('Le signalement est trop volumineux pour y ajouter une capture.'))
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier)
    const image = new Image()

    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        const contexte = canvas.getContext('2d')
        if (!contexte || !image.width || !image.height) {
          throw new ErreurCapture('Impossible de traiter la capture.')
        }

        const ratio = Math.min(1, 1280 / Math.max(image.width, image.height))
        let largeur = Math.max(1, Math.round(image.width * ratio))
        let hauteur = Math.max(1, Math.round(image.height * ratio))

        while (true) {
          canvas.width = largeur
          canvas.height = hauteur
          contexte.drawImage(image, 0, 0, largeur, hauteur)

          for (const qualite of QUALITES) {
            const capture = canvas.toDataURL('image/jpeg', qualite)
            if (!capture.startsWith('data:image/jpeg;base64,')) {
              throw new ErreurCapture('Impossible de convertir la capture en JPEG.')
            }
            if (capture.length <= tailleDisponible) {
              resolve(capture)
              return
            }
          }

          if (largeur === 1 && hauteur === 1) {
            throw new ErreurCapture('La capture est trop volumineuse pour être envoyée.')
          }
          largeur = Math.max(1, Math.floor(largeur * 0.75))
          hauteur = Math.max(1, Math.floor(hauteur * 0.75))
        }
      } catch (error) {
        reject(error instanceof ErreurCapture ? error : new ErreurCapture('Impossible de traiter la capture.'))
      } finally {
        URL.revokeObjectURL(url)
      }
    }

    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new ErreurCapture('Cette capture est illisible.'))
    }
    image.src = url
  })
}
