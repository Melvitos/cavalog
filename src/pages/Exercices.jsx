import { useState } from 'react';
import './Exercices.css'
import ExerciceCard from '../components/ExerciceCard';

// Pour importer les pictogrammes de Lucide-React //
import {
  ArrowLeftRight, Compass, Move,
  Circle, Waves, MoveHorizontal, MoveRight,
  CircleStop, Expand, Shrink, Repeat,
  Mountain, AlignHorizontalSpaceAround, Footprints,
  Activity, Workflow, Minus, Layers, Target,
  ArrowLeft, RotateCcw, ShieldCheck, Pause,
  Scale, PersonStanding, Hand, Brain, Wind
} from 'lucide-react';

function Exercices() {
    const [ongletActif, setOngletActif] = useState(0);
    const [filtreActif, setFiltreActif] = useState('Tous');

  return (
    <section className="page-slide page-exercices">
      
        <div className="exercices__onglets">

            <div
                className="exercices__curseur"
                style={{
                    transform: ongletActif === 1
                        ? 'translateX(calc(100% + 8px))'
                        : 'translateX(0)'
                }}
            />

            <button onClick={() => setOngletActif(0)}>
                Mes exercices
            </button>

            <button onClick={() => setOngletActif(1)}>
                Exercices de base
            </button>

        </div>

<div className="exercices__filtres">
  {['Tous', 'Saut', 'Dressage', 'Travail de soi', 'Travail à pied'].map((filtre) => (
    <button
      key={filtre}
      className={filtreActif === filtre ? 'actif' : ''}
      onClick={() => setFiltreActif(filtre)}
    >
      {filtre}
    </button>
  ))}
</div>

{ongletActif === 0 && (
    <button className="exercices__creer">
        + Créer un exercice
    </button>
)}

{ongletActif === 1 && (
  <>

    {/* LISTE DE TOUS LES EXERCICES DE BASE */}

    <ExerciceCard
      titre="Transitions"
      categorie="Dressage"
      icone={ArrowLeftRight}
      visible={filtreActif === 'Tous' || filtreActif === 'Dressage'}
    />

    <ExerciceCard
      titre="Direction"
      categorie="Saut"
      icone={Compass}
      visible={filtreActif === 'Tous' || filtreActif === 'Saut'}
    />

    <ExerciceCard
      titre="Mobilité"
      categorie="Travail à pied"
      icone={Move}
      visible={filtreActif === 'Tous' || filtreActif === 'Travail à pied'}
    />

    {/* DRESSAGE */}

<ExerciceCard titre="Cercles de 20 mètres" categorie="Dressage" icone={Circle} visible={filtreActif === 'Tous' || filtreActif === 'Dressage'} />
<ExerciceCard titre="Serpentines" categorie="Dressage" icone={Waves} visible={filtreActif === 'Tous' || filtreActif === 'Dressage'} />
<ExerciceCard titre="Épaules en dedans" categorie="Dressage" icone={MoveHorizontal} visible={filtreActif === 'Tous' || filtreActif === 'Dressage'} />
<ExerciceCard titre="Cessions à la jambe" categorie="Dressage" icone={MoveRight} visible={filtreActif === 'Tous' || filtreActif === 'Dressage'} />
<ExerciceCard titre="Déplacements latéraux" categorie="Dressage" icone={ArrowLeftRight} visible={filtreActif === 'Tous' || filtreActif === 'Dressage'} />
<ExerciceCard titre="Arrêts et immobilité" categorie="Dressage" icone={CircleStop} visible={filtreActif === 'Tous' || filtreActif === 'Dressage'} />
<ExerciceCard titre="Allongements" categorie="Dressage" icone={Expand} visible={filtreActif === 'Tous' || filtreActif === 'Dressage'} />
<ExerciceCard titre="Rassembler" categorie="Dressage" icone={Shrink} visible={filtreActif === 'Tous' || filtreActif === 'Dressage'} />
<ExerciceCard titre="Contre-galop" categorie="Dressage" icone={Repeat} visible={filtreActif === 'Tous' || filtreActif === 'Dressage'} />

{/* SAUT */}

<ExerciceCard titre="Sauts isolés" categorie="Saut" icone={Mountain} visible={filtreActif === 'Tous' || filtreActif === 'Saut'} />
<ExerciceCard titre="Ligne de gymnastique" categorie="Saut" icone={AlignHorizontalSpaceAround} visible={filtreActif === 'Tous' || filtreActif === 'Saut'} />
<ExerciceCard titre="Sauts au trot" categorie="Saut" icone={Footprints} visible={filtreActif === 'Tous' || filtreActif === 'Saut'} />
<ExerciceCard titre="Sauts au galop" categorie="Saut" icone={Activity} visible={filtreActif === 'Tous' || filtreActif === 'Saut'} />
<ExerciceCard titre="Enchaînement de deux obstacles" categorie="Saut" icone={Workflow} visible={filtreActif === 'Tous' || filtreActif === 'Saut'} />
<ExerciceCard titre="Barres au sol" categorie="Saut" icone={Minus} visible={filtreActif === 'Tous' || filtreActif === 'Saut'} />
<ExerciceCard titre="Cavalettis" categorie="Saut" icone={Layers} visible={filtreActif === 'Tous' || filtreActif === 'Saut'} />
<ExerciceCard titre="Parcours de précision" categorie="Saut" icone={Target} visible={filtreActif === 'Tous' || filtreActif === 'Saut'} />

{/* TRAVAIL À PIED */}

<ExerciceCard titre="Reculer" categorie="Travail à pied" icone={ArrowLeft} visible={filtreActif === 'Tous' || filtreActif === 'Travail à pied'} />
<ExerciceCard titre="Déplacements des hanches" categorie="Travail à pied" icone={RotateCcw} visible={filtreActif === 'Tous' || filtreActif === 'Travail à pied'} />
<ExerciceCard titre="Déplacements des épaules" categorie="Travail à pied" icone={MoveHorizontal} visible={filtreActif === 'Tous' || filtreActif === 'Travail à pied'} />
<ExerciceCard titre="Flexions d'encolure" categorie="Travail à pied" icone={Activity} visible={filtreActif === 'Tous' || filtreActif === 'Travail à pied'} />
<ExerciceCard titre="Désensibilisation" categorie="Travail à pied" icone={ShieldCheck} visible={filtreActif === 'Tous' || filtreActif === 'Travail à pied'} />
<ExerciceCard titre="Suivi en main" categorie="Travail à pied" icone={Footprints} visible={filtreActif === 'Tous' || filtreActif === 'Travail à pied'} />
<ExerciceCard titre="Immobilité" categorie="Travail à pied" icone={Pause} visible={filtreActif === 'Tous' || filtreActif === 'Travail à pied'} />

{/* TRAVAIL DE SOI */}

<ExerciceCard titre="Équilibre du cavalier" categorie="Travail de soi" icone={Scale} visible={filtreActif === 'Tous' || filtreActif === 'Travail de soi'} />
<ExerciceCard titre="Position en équilibre" categorie="Travail de soi" icone={PersonStanding} visible={filtreActif === 'Tous' || filtreActif === 'Travail de soi'} />
<ExerciceCard titre="Travail sans étriers" categorie="Travail de soi" icone={Footprints} visible={filtreActif === 'Tous' || filtreActif === 'Travail de soi'} />
<ExerciceCard titre="Indépendance des aides" categorie="Travail de soi" icone={Hand} visible={filtreActif === 'Tous' || filtreActif === 'Travail de soi'} />
<ExerciceCard titre="Fixité des mains" categorie="Travail de soi" icone={Hand} visible={filtreActif === 'Tous' || filtreActif === 'Travail de soi'} />
<ExerciceCard titre="Assiette au trot" categorie="Travail de soi" icone={Activity} visible={filtreActif === 'Tous' || filtreActif === 'Travail de soi'} />
<ExerciceCard titre="Coordination" categorie="Travail de soi" icone={Brain} visible={filtreActif === 'Tous' || filtreActif === 'Travail de soi'} />
<ExerciceCard titre="Respiration et décontraction" categorie="Travail de soi" icone={Wind} visible={filtreActif === 'Tous' || filtreActif === 'Travail de soi'} />
  </>
)}

    </section>
  )
}

export default Exercices
