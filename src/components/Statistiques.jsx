import { useEffect, useState } from 'react'
import { calculerStatistiques, dureeEnMinutes } from './calculStatistiques'

const nombre = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const dateCourte = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })

function Statistiques({ seances, onCompleterDuree }) {
  const [periode, setPeriode] = useState('semaine')
  const [aujourdhui, setAujourdhui] = useState(() => new Date())

  useEffect(() => {
    let timeout
    const actualiser = () => {
      const maintenant = new Date()
      setAujourdhui(maintenant)
      const demain = new Date(maintenant)
      demain.setHours(24, 0, 0, 0)
      window.clearTimeout(timeout)
      timeout = window.setTimeout(actualiser, demain - maintenant)
    }
    window.addEventListener('focus', actualiser)
    document.addEventListener('visibilitychange', actualiser)
    actualiser()
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('focus', actualiser)
      document.removeEventListener('visibilitychange', actualiser)
    }
  }, [])

  const stats = calculerStatistiques(seances, periode, aujourdhui)
  const seancesSansDate = seances.filter((seance) =>
    !seance.date || Number.isNaN(new Date(seance.date).getTime()),
  )
  const dureesACompleter = seances
    .filter((seance) => seance.date && !Number.isNaN(new Date(seance.date).getTime()) && dureeEnMinutes(seance) === null)
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
  const fin = new Date(stats.fin)
  fin.setDate(fin.getDate() - 1)
  const periodeTexte = `${dateCourte.format(stats.debut)} – ${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(fin)}`
  const maximum = Math.max(1, ...stats.points.map((point) => point.minutes))
  const positions = stats.points.map((point, index) => ({
    ...point,
    x: 30 + index * 278 / (stats.points.length - 1),
    y: 145 - point.minutes / maximum * 115,
  }))
  const chemins = []
  let chemin = ''
  positions.forEach((point, index) => {
    if (point.inconnues) {
      if (chemin) chemins.push(chemin)
      chemin = ''
    } else if (!chemin) {
      chemin = `M ${point.x} ${point.y}`
    } else {
      const precedent = positions[index - 1]
      const tiers = (point.x - precedent.x) / 3
      chemin += ` C ${precedent.x + tiers} ${precedent.y}, ${point.x - tiers} ${point.y}, ${point.x} ${point.y}`
    }
  })
  if (chemin) chemins.push(chemin)
  const etiquette = (point) => {
    if (periode === 'semaine') return new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(point.date).replace('.', '')
    if (periode === 'annee') return new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(point.date).replace('.', '')
    return String(point.date.getDate())
  }
  const descriptionGraphique = stats.points.map((point) => {
    const date = periode === 'annee'
      ? new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(point.date)
      : dateCourte.format(point.date)
    return `${date} : ${point.inconnues ? 'durée incomplète' : `${nombre.format(point.minutes)} minutes`}`
  }).join(' ; ')
  const indexPeriode = ['semaine', 'mois', 'annee'].indexOf(periode)

  return (
    <section className="accueil-stats" aria-labelledby="accueil-stats-titre">
      <h2 id="accueil-stats-titre">Statistiques</h2>
      <div className="accueil-stats__periodes" role="group" aria-label="Période des statistiques">
        <span
          className="accueil-stats__selection"
          aria-hidden="true"
          style={{
            transform: `translateX(calc(${indexPeriode * 100}% + ${indexPeriode * 4}px))`,
          }}
        />
        {[
          ['semaine', 'Semaine'],
          ['mois', 'Mois'],
          ['annee', 'Année'],
        ].map(([valeur, label]) => (
          <button key={valeur} type="button" aria-pressed={periode === valeur} onClick={() => setPeriode(valeur)}>
            {label}
          </button>
        ))}
      </div>
      <h3>Temps d’exercices</h3>
      <p key={`dates-${periode}`} className="accueil-stats__dates">{periodeTexte} · {periode === 'annee' ? 'Minutes par mois' : 'Minutes par jour'}</p>
      <svg key={`graphique-${periode}`} className="accueil-stats__graphique" viewBox="0 0 320 180" role="img" aria-label={`Temps d’exercices. ${descriptionGraphique}`}>
        {[0, 0.5, 1].map((fraction) => {
          const y = 145 - fraction * 115
          return (
            <g key={fraction}>
              <line x1="30" x2="308" y1={y} y2={y} className="accueil-stats__grille" />
              <text x="25" y={y + 3} textAnchor="end">{nombre.format(maximum * fraction)}</text>
            </g>
          )
        })}
        {chemins.map((d, index) => <path key={index} d={d} className="accueil-stats__courbe" />)}
        {positions.map((point, index) => (
          <g key={index}>
            {point.inconnues
              ? <text x={point.x} y="137" textAnchor="middle" className="accueil-stats__inconnu">?</text>
              : <circle cx={point.x} cy={point.y} r={periode === 'mois' ? 2 : 3.5} className="accueil-stats__point" />}
            {(periode !== 'mois' || index === 0 || ((index + 1) % 5 === 0 && positions.length - index > 2) || index === positions.length - 1) && (
              <text x={point.x} y="164" textAnchor="middle">{etiquette(point)}</text>
            )}
          </g>
        ))}
      </svg>
      <div key={`indicateurs-${periode}`} className="accueil-stats__indicateurs">
        <div><strong>{stats.nombreSeances}</strong><span>Séances</span></div>
        <div><strong>{stats.aCompleter.length ? '—' : `${nombre.format(stats.moyenne)} min`}</strong><span>Moyenne par jour</span></div>
        <div><strong>{stats.joursActifs}</strong><span>Jours actifs</span></div>
      </div>
      {stats.aCompleter.length > 0 && (
        <p className="accueil-stats__avertissement">
          Certaines durées manquent pour cette période : les points concernés et la moyenne sont indisponibles.
        </p>
      )}
      {seancesSansDate.length > 0 && (
        <p className="accueil-stats__avertissement">
          {seancesSansDate.length} séance(s) sans date valide ne figurent pas dans les statistiques.
        </p>
      )}
      {dureesACompleter.length > 0 && (
        <details className="accueil-stats__incomplet">
          <summary>Durées à compléter ({dureesACompleter.length})</summary>
          {dureesACompleter.map((seance, index) => (
            <button type="button" key={index} onClick={() => onCompleterDuree(seance)}>
              {seance.titre} · {new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(seance.date))}
            </button>
          ))}
        </details>
      )}
    </section>
  )
}

export default Statistiques
