export function memeJour(date1, date2) {
  return (
    date1.getDate() === date2.getDate() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear()
  )
}

export function getDebutSemaine(date) {
  const debut = new Date(date)
  const jour = debut.getDay()
  debut.setDate(debut.getDate() - (jour === 0 ? 6 : jour - 1))
  debut.setHours(0, 0, 0, 0)
  return debut
}

export function getJoursSemaine(debutSemaine, exercicesPlanifies) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(debutSemaine)
    date.setDate(date.getDate() + index)
    return {
      date,
      nom: new Intl.DateTimeFormat('fr-FR', { weekday: 'short' })
        .format(date)
        .replace('.', ''),
      numero: date.getDate(),
      aDesExercices: exercicesPlanifies.some((exercice) =>
        memeJour(new Date(exercice.date), date),
      ),
    }
  })
}
