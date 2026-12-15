export function lireAvecMigration(nouvelleCle, ancienneCle) {
  try {
    const valeurActuelle = localStorage.getItem(nouvelleCle)
    if (valeurActuelle !== null) return valeurActuelle

    const ancienneValeur = localStorage.getItem(ancienneCle)
    if (ancienneValeur !== null) {
      localStorage.setItem(nouvelleCle, ancienneValeur)
      localStorage.removeItem(ancienneCle)
    }
    return ancienneValeur
  } catch {
    return null
  }
}

export function profileStorageKey(profileId, type) {
  if (!profileId) return null
  return `cavaluma:${profileId}:${type}`
}

export function migrateLegacyProfileData(profileId) {
  if (!profileId) return

  const migrations = [
    ['mes-exercices', 'cavaluma-mes-exercices', 'cavalog-mes-exercices'],
    ['exercices-planifies', 'cavaluma-exercices-planifies', 'cavalog-exercices-planifies'],
    ['notes-calendrier', 'cavaluma-notes-calendrier', 'cavalog-notes-calendrier'],
  ]

  migrations.forEach(([type, nouvelleCleLegacy, ancienneCleLegacy]) => {
    const cleProfil = profileStorageKey(profileId, type)
    if (localStorage.getItem(cleProfil) !== null) return

    const valeur = lireAvecMigration(nouvelleCleLegacy, ancienneCleLegacy)
    if (valeur !== null) localStorage.setItem(cleProfil, valeur)
    localStorage.removeItem(nouvelleCleLegacy)
    localStorage.removeItem(ancienneCleLegacy)
  })
}

export function clearProfileData(profileId) {
  if (!profileId) return

  ;[
    'mes-exercices',
    'exercices-planifies',
    'notes-calendrier',
  ].forEach((type) => {
    localStorage.removeItem(profileStorageKey(profileId, type))
  })
}
