export function normaliserTelephone(telephone) {
  const valeur = telephone.trim()
  if (!/^\+?[0-9\s().-]+$/.test(valeur)) return ''
  const chiffres = valeur.replace(/\D/g, '')
  if (!chiffres) return ''
  return `${valeur.startsWith('+') ? '+' : ''}${chiffres}`
}

export function verifierListeContacts(contacts) {
  if (!Array.isArray(contacts)) return false
  const ids = new Set()
  return contacts.every((contact) => {
    if (!contact || typeof contact !== 'object' || Array.isArray(contact) ||
        typeof contact.id !== 'string' || !contact.id || ids.has(contact.id) ||
        typeof contact.nom !== 'string' || typeof contact.telephone !== 'string') return false
    ids.add(contact.id)
    return true
  })
}
