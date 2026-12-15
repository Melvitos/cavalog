import {
  Activity,
  AlignHorizontalSpaceAround,
  ArrowLeft,
  ArrowLeftRight,
  Brain,
  Circle,
  CircleStop,
  Compass,
  Expand,
  Footprints,
  Hand,
  Layers,
  Minus,
  Mountain,
  Move,
  MoveHorizontal,
  MoveRight,
  Pause,
  PersonStanding,
  Repeat,
  RotateCcw,
  Scale,
  ShieldCheck,
  Shrink,
  Target,
  Waves,
  Wind,
  Workflow,
} from 'lucide-react'

export const iconesDisponibles = {
  Activité: Activity,
  Espacement: AlignHorizontalSpaceAround,
  Reculer: ArrowLeft,
  Transitions: ArrowLeftRight,
  Réflexion: Brain,
  Cercle: Circle,
  Arrêt: CircleStop,
  Direction: Compass,
  Extension: Expand,
  Empreintes: Footprints,
  Main: Hand,
  Étapes: Layers,
  Réduction: Minus,
  Obstacle: Mountain,
  Mouvement: Move,
  Déplacement: MoveHorizontal,
  Latéral: MoveRight,
  Pause: Pause,
  Posture: PersonStanding,
  Répétition: Repeat,
  Rotation: RotateCcw,
  Équilibre: Scale,
  Protection: ShieldCheck,
  Contraction: Shrink,
  Cible: Target,
  Ondes: Waves,
  Vent: Wind,
  Enchaînement: Workflow,
}

export function trouverNomIcone(Icone, iconeNom) {
  if (typeof iconeNom === 'string' && iconesDisponibles[iconeNom]) {
    return iconeNom
  }

  if (typeof iconeNom === 'string') {
    const nomNormalise = iconeNom.toLowerCase()
    const correspondanceNom = Object.entries(iconesDisponibles).find(
      ([, Composant]) =>
        [
          Composant?.name,
          Composant?.displayName,
          Composant?.render?.name,
          Composant?.render?.displayName,
        ]
          .filter(Boolean)
          .some(
            (nom) =>
              String(nom).toLowerCase().replace(/[^a-z]/g, '') ===
              nomNormalise.replace(/[^a-z]/g, ''),
          ),
    )
    if (correspondanceNom) return correspondanceNom[0]
  }

  if (typeof Icone === 'function' || (Icone && typeof Icone === 'object')) {
    const correspondanceComposant = Object.entries(iconesDisponibles).find(
      ([, Composant]) => Composant === Icone,
    )
    if (correspondanceComposant) return correspondanceComposant[0]
  }

  return ''
}

export function trouverIcone(Icone, iconeNom) {
  if (typeof iconeNom === 'string' && iconesDisponibles[iconeNom]) {
    return iconesDisponibles[iconeNom]
  }

  const nomTrouve = trouverNomIcone(Icone, iconeNom)
  return iconesDisponibles[nomTrouve] ??
    (typeof Icone === 'function' ? Icone : null)
}
