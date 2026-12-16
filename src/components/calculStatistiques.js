import { getDebutSemaine } from './semaineUtils.js'

export function dureeEnMinutes(seance) {
  if (typeof seance.dureeMinutes === 'number') {
    return Number.isFinite(seance.dureeMinutes) && seance.dureeMinutes > 0
      ? seance.dureeMinutes
      : null
  }
  if (typeof seance.duree !== 'string') return null
  const correspondance = seance.duree.trim().match(/^(\d+(?:[.,]\d+)?)\s*(minutes?|min|heures?|h)$/i)
  if (!correspondance) return null
  const valeur = Number(correspondance[1].replace(',', '.'))
  if (!Number.isFinite(valeur) || valeur <= 0) return null
  const minutes = valeur * (/^(h|heures?)$/i.test(correspondance[2]) ? 60 : 1)
  return Number.isFinite(minutes) ? minutes : null
}

export function calculerStatistiques(seances, periode, aujourdhui) {
  const debut = periode === 'semaine'
    ? getDebutSemaine(aujourdhui)
    : new Date(aujourdhui.getFullYear(), periode === 'mois' ? aujourdhui.getMonth() : 0, 1)
  const fin = new Date(debut)
  if (periode === 'semaine') fin.setDate(fin.getDate() + 7)
  else if (periode === 'mois') fin.setMonth(fin.getMonth() + 1)
  else fin.setFullYear(fin.getFullYear() + 1)

  const nombreJours = periode === 'semaine'
    ? 7
    : periode === 'mois'
      ? new Date(debut.getFullYear(), debut.getMonth() + 1, 0).getDate()
      : (new Date(debut.getFullYear(), 1, 29).getMonth() === 1 ? 366 : 365)
  const nombrePoints = periode === 'annee' ? 12 : nombreJours
  const points = Array.from({ length: nombrePoints }, (_, index) => {
    const date = new Date(debut)
    if (periode === 'annee') date.setMonth(index)
    else date.setDate(date.getDate() + index)
    return { date, minutes: 0, inconnues: 0 }
  })
  const joursActifs = new Set()
  const aCompleter = []
  let nombreSeances = 0
  let totalMinutes = 0

  seances.forEach((seance) => {
    const date = seance.date ? new Date(seance.date) : new Date(NaN)
    if (Number.isNaN(date.getTime()) || date < debut || date >= fin) return
    const index = periode === 'annee'
      ? date.getMonth()
      : periode === 'mois'
        ? date.getDate() - 1
        : (date.getDay() + 6) % 7
    const minutes = dureeEnMinutes(seance)
    nombreSeances += 1
    joursActifs.add(`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`)
    if (minutes === null) {
      points[index].inconnues += 1
      aCompleter.push(seance)
    } else {
      points[index].minutes += minutes
      totalMinutes += minutes
    }
  })

  return {
    debut,
    fin,
    points,
    nombreSeances,
    joursActifs: joursActifs.size,
    moyenne: totalMinutes / nombreJours,
    aCompleter,
  }
}
