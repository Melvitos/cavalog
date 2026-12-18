import { useLayoutEffect, useRef, useState } from 'react'
import flecheDroite from '../../public/icons/arrow-right.svg?inline'
import iconeCrayon from '../../public/icons/crayon.svg?inline'
import {
  Activity,
  AlignHorizontalSpaceAround,
  ArrowLeft,
  ArrowLeftRight,
  Brain,
  Circle,
  CircleStop,
  Clock,
  Compass,
  Expand,
  Footprints,
  Gauge,
  Hand,
  Layers,
  Minus,
  Mountain,
  Move,
  MoveHorizontal,
  MoveRight,
  Package,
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
  Trash2,
} from 'lucide-react'
import './InExercice.css'
import { useRetourAndroid } from '../retourAndroid'

const pictogrammes = [
  { nom: 'Activité', Icone: Activity },
  { nom: 'Espacement', Icone: AlignHorizontalSpaceAround },
  { nom: 'Reculer', Icone: ArrowLeft },
  { nom: 'Transitions', Icone: ArrowLeftRight },
  { nom: 'Réflexion', Icone: Brain },
  { nom: 'Cercle', Icone: Circle },
  { nom: 'Arrêt', Icone: CircleStop },
  { nom: 'Direction', Icone: Compass },
  { nom: 'Extension', Icone: Expand },
  { nom: 'Empreintes', Icone: Footprints },
  { nom: 'Main', Icone: Hand },
  { nom: 'Étapes', Icone: Layers },
  { nom: 'Réduction', Icone: Minus },
  { nom: 'Obstacle', Icone: Mountain },
  { nom: 'Mouvement', Icone: Move },
  { nom: 'Déplacement', Icone: MoveHorizontal },
  { nom: 'Latéral', Icone: MoveRight },
  { nom: 'Pause', Icone: Pause },
  { nom: 'Posture', Icone: PersonStanding },
  { nom: 'Répétition', Icone: Repeat },
  { nom: 'Rotation', Icone: RotateCcw },
  { nom: 'Équilibre', Icone: Scale },
  { nom: 'Protection', Icone: ShieldCheck },
  { nom: 'Contraction', Icone: Shrink },
  { nom: 'Cible', Icone: Target },
  { nom: 'Ondes', Icone: Waves },
  { nom: 'Vent', Icone: Wind },
  { nom: 'Enchaînement', Icone: Workflow },
]

function InExercice({
  exercice,
  dureeSeance,
  onClose,
  modeCreation = false,
  modeEdition = false,
  isPersonal = false,
  onChange,
  onSave,
  onEdit,
  onDelete,
  retourActif,
  fermetureEnCours,
}) {
  const [selecteurOuvert, setSelecteurOuvert] = useState(false)
  const objectifRef = useRef(null)
  const deroulementRef = useRef(null)
  const materielRef = useRef(null)

  function ajusterHauteur(textarea) {
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.max(84, textarea.scrollHeight)}px`
  }

  useLayoutEffect(() => {
    ajusterHauteur(objectifRef.current)
    ajusterHauteur(deroulementRef.current)
    ajusterHauteur(materielRef.current)
  }, [exercice?.objectif, exercice?.deroulement, exercice?.materiel, modeCreation])

  useRetourAndroid(retourActif, () => {
    if (!fermetureEnCours) {
      setSelecteurOuvert(false)
      onClose()
    }
  }, 30)

  if (!exercice) return null

  const Icone = exercice.icone
  const deroulementTexte = Array.isArray(exercice.deroulement)
    ? exercice.deroulement.join('\n')
    : exercice.deroulement ?? ''

  function modifierChamp(champ, valeur) {
    onChange?.(champ, valeur)
  }

  function fermer() {
    setSelecteurOuvert(false)
    onClose()
  }

  return (
    <section className="page-in-exercice">
      <button
        className="bouton-retour-fiche bouton-retour-fiche--exercice"
        onClick={fermer}
        type="button"
        aria-label="Retour"
      >
        <img src={flecheDroite} alt="" />
      </button>

      <div className="exercice__entete">
        {modeCreation ? (
          <button
            className={`exercice__icone exercice__icone--choix ${selecteurOuvert ? 'est-ouvert' : ''}`}
            type="button"
            aria-label="Choisir un pictogramme"
            aria-expanded={selecteurOuvert}
            onClick={() => setSelecteurOuvert((ouvert) => !ouvert)}
          >
            {Icone ? <Icone size={32} /> : <span aria-hidden="true">+</span>}
          </button>
        ) : (
          <div className="exercice__icone">
            {Icone && <Icone size={40} />}
          </div>
        )}

        <div className="exercice__entete-champs">
          {modeCreation ? (
            <>
              <input
                type="text"
                aria-label="Nom de l'exercice"
                placeholder="Nom de l'exercice"
                value={exercice.titre ?? ''}
                onChange={(event) =>
                  modifierChamp('titre', event.target.value)
                }
              />
              <select
                aria-label="Catégorie de l'exercice"
                className={!exercice.categorie ? 'exercice__champ--vide' : ''}
                value={exercice.categorie ?? ''}
                onChange={(event) =>
                  modifierChamp('categorie', event.target.value)
                }
              >
                <option value="">Choisir une catégorie</option>
                <option value="Dressage">Dressage</option>
                <option value="Saut">Saut</option>
                <option value="Travail à pied">Travail à pied</option>
                <option value="Travail de soi">Travail de soi</option>
              </select>
            </>
          ) : (
            <>
              <h2>{exercice.titre}</h2>
              <p>{exercice.categorie}</p>
            </>
          )}
                </div>

        {isPersonal && !modeCreation && (
          <div className="exercice__actions">
            <button
              type="button"
              className="exercice__action exercice__action--modifier"
              onClick={onEdit}
              aria-label="Modifier l'exercice"
              title="Modifier"
            >
              <img src={iconeCrayon} alt="" />
            </button>

            <button
              type="button"
              className="exercice__action exercice__action--supprimer"
              onClick={onDelete}
              aria-label="Supprimer l'exercice"
              title="Supprimer"
            >
              <Trash2 size={19} />
            </button>
          </div>
        )}
      </div>

      {modeCreation && (
        <div
          className={`exercice__choix-icones ${selecteurOuvert ? 'est-ouvert' : ''}`}
          aria-hidden={!selecteurOuvert}
        >
          <p>Choisir un pictogramme</p>
          <div className="exercice__choix-icones-grille">
            {pictogrammes.map(({ nom, Icone: IconeOption }) => (
              <button
                key={nom}
                type="button"
                aria-label={nom}
                title={nom}
                tabIndex={selecteurOuvert ? 0 : -1}
                className={
                  exercice.icone === IconeOption
                    ? 'exercice__choix-icone exercice__choix-icone--actif'
                    : 'exercice__choix-icone'
                }
                onClick={() => {
                    modifierChamp('icone', IconeOption)
                    modifierChamp('iconeNom', nom)
                    setSelecteurOuvert(false)
                }}
              >
                <IconeOption size={22} />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="exercice__section">
        <h3>Objectif</h3>
        {modeCreation ? (
          <textarea
            ref={objectifRef}
            aria-label="Objectif de l'exercice"
            placeholder="Décris l'objectif de cet exercice..."
            rows={3}
            value={exercice.objectif ?? ''}
            onChange={(event) => {
              ajusterHauteur(event.currentTarget)
              modifierChamp('objectif', event.target.value)
            }}
          />
        ) : (
          <p>{exercice.objectif || 'Objectif à compléter.'}</p>
        )}
      </div>

      <div className="exercice__section">
        <h3>Déroulement</h3>
        {modeCreation ? (
          <textarea
            ref={deroulementRef}
            aria-label="Déroulement de l'exercice"
            placeholder="Décris les étapes de l'exercice, une par ligne..."
            rows={5}
            value={deroulementTexte}
            onChange={(event) => {
              ajusterHauteur(event.currentTarget)
              modifierChamp('deroulement', event.target.value.split('\n'))
            }}
          />
        ) : Array.isArray(exercice.deroulement) &&
          exercice.deroulement.length > 0 ? (
          <ol>
            {exercice.deroulement.map((etape, index) => (
              <li key={index}>{etape}</li>
            ))}
          </ol>
        ) : (
          <p>{exercice.deroulement || 'Déroulement à compléter.'}</p>
        )}
      </div>

      <div className="exercice__section">
        <h3>Informations</h3>
        <div className="exercice__informations">
          {!modeCreation && dureeSeance !== undefined && (
            <div className="exercice__information">
              <div className="exercice__information-titre">
                <Clock size={17} aria-hidden="true" />
                <h4>Durée de la séance</h4>
              </div>
              <p>{dureeSeance === null
                ? 'À compléter'
                : `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 20 }).format(dureeSeance)} min`}</p>
            </div>
          )}
          <div className="exercice__information">
            <div className="exercice__information-titre">
              <Gauge size={17} />
              <h4>Difficulté</h4>
            </div>
            {modeCreation ? (
              <select
                aria-label="Difficulté"
                className={!exercice.difficulte ? 'exercice__champ--vide' : ''}
                value={exercice.difficulte ?? ''}
                onChange={(event) =>
                  modifierChamp('difficulte', event.target.value)
                }
              >
                <option value="">Choisir</option>
                <option value="Facile">Facile</option>
                <option value="Intermédiaire">Intermédiaire</option>
                <option value="Difficile">Difficile</option>
              </select>
            ) : (
              <p>{exercice.difficulte || 'À compléter'}</p>
            )}
          </div>

          <div className={`exercice__information ${modeCreation ? 'exercice__information--pleine-largeur' : ''}`}>
            <div className="exercice__information-titre">
              <Package size={17} />
              <h4>Matériel</h4>
            </div>
            {modeCreation ? (
              <textarea
  ref={materielRef}
  aria-label="Matériel"
  placeholder="Ex. : 4 plots, ..."
  value={exercice.materiel ?? ''}
  onChange={(event) => {
    ajusterHauteur(event.currentTarget)
    modifierChamp('materiel', event.target.value)
  }}
/>
            ) : (
              <p>{exercice.materiel || 'À compléter'}</p>
            )}
          </div>

          <div className={`exercice__information ${modeCreation ? 'exercice__information--pleine-largeur' : ''}`}>
            <div className="exercice__information-titre">
              <Footprints size={17} />
              <h4>Allure(s)</h4>
            </div>
            {modeCreation ? (
              <select
                aria-label="Allure"
                className={!exercice.allure ? 'exercice__champ--vide' : ''}
                value={exercice.allure ?? ''}
                onChange={(event) =>
                  modifierChamp('allure', event.target.value)
                }
              >
                <option value="">Choisir</option>
                <option value="Pas">Pas</option>
                <option value="Trot">Trot</option>
                <option value="Galop">Galop</option>
                <option value="Pas et trot">Pas et trot</option>
                <option value="Pas et galop">Pas et galop</option>
                <option value="Trot et galop">Trot et galop</option>
                <option value="Toutes les allures">Toutes les allures</option>
              </select>
            ) : (
              <p>{exercice.allure || 'À compléter'}</p>
            )}
          </div>
        </div>
            </div>

      {modeCreation && (
        <button
          className="exercice__enregistrer exercice__enregistrer--modification"
          type="button"
          onClick={onSave}
        >
          {modeEdition ? 'Enregistrer les modifications' : 'Enregistrer l’exercice'}
        </button>
      )}
    </section>
  )
}

export default InExercice
