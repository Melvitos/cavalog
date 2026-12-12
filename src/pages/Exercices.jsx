import { useLayoutEffect, useRef, useState } from 'react'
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
  Search,
} from 'lucide-react'
import ExerciceCard from '../components/ExerciceCard'
import './Exercices.css'

function normaliserTexte(texte) {
  return texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

const iconesDisponibles = {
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

// Pour importer les pictogrammes de Lucide-React //
function Exercices({
  onOpenExercice,
  onCreateExercice,
  onRetourCalendrier,
  onAjouterCalendrier,
  mesExercices = [],
  modeAjoutCalendrier = false,
}) {
  const [ongletActif, setOngletActif] = useState(0)
  const [filtreActif, setFiltreActif] = useState('Tous')
  const [recherche, setRecherche] = useState('')
  const pagesRef = useRef([])
  const transitionOngletEnCours = useRef(false)
  const [hauteurContenu, setHauteurContenu] = useState(0)

  useLayoutEffect(() => {
    const pageActive = pagesRef.current[ongletActif]

    if (!pageActive) return

    const ajusterHauteur = () => {
      const nouvelleHauteur = pageActive.scrollHeight
      setHauteurContenu((hauteurActuelle) =>
        transitionOngletEnCours.current && nouvelleHauteur < hauteurActuelle
          ? hauteurActuelle
          : nouvelleHauteur
      )
    }

    ajusterHauteur()

    const observer = new ResizeObserver(ajusterHauteur)
    observer.observe(pageActive)

    return () => observer.disconnect()
  }, [ongletActif, mesExercices, filtreActif, recherche])

  const changerOnglet = (index) => {
    if (index === ongletActif) return

    transitionOngletEnCours.current = true
    const pageCible = pagesRef.current[index]
    if (pageCible) {
      const hauteurCible = pageCible.scrollHeight
      setHauteurContenu((hauteurActuelle) =>
        Math.max(hauteurActuelle, hauteurCible)
      )
    }

    setOngletActif(index)
  }

  const terminerTransitionOnglet = (event) => {
    if (
      event.target !== event.currentTarget ||
      event.propertyName !== 'transform'
    ) {
      return
    }

    transitionOngletEnCours.current = false
    const pageActive = pagesRef.current[ongletActif]

    if (pageActive) setHauteurContenu(pageActive.scrollHeight)
  }

  const rechercheNormalisee = normaliserTexte(recherche)
  const correspondAuFiltre = (titre, categorie) =>
    (filtreActif === 'Tous' || filtreActif === categorie) &&
    normaliserTexte(titre).includes(rechercheNormalisee)

  return (
    <section className="page-slide page-exercices">
      {modeAjoutCalendrier && (
        <>
          <button
            type="button"
            className="bouton-retour-fiche exercices__retour-calendrier"
            aria-label="Retour au calendrier"
            onClick={onRetourCalendrier}
          >
            <img src="/icons/arrow-right.svg" alt="" />
          </button>
          <h2 className="exercices__titre-ajout">
            Ajouter un exercice
          </h2>
        </>
      )}

  <div className="exercices__onglets">
        <div
          className="exercices__curseur"
          style={{
            transform:
              ongletActif === 1
                ? 'translateX(calc(100% + 8px))'
                : 'translateX(0)',
          }}
        />

        <button onClick={() => changerOnglet(0)}>Mes exercices</button>
        <button onClick={() => changerOnglet(1)}>Exercices de base</button>
      </div>

      <div className="exercices__recherche">
        <Search size={20} />
        <input
          type="search"
          placeholder="Rechercher un exercice..."
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
      </div>

      <div className="exercices__filtres">
                {[
                  'Tous',
                  'Saut',
                  'Dressage',
                  'Travail de soi',
                  'Travail à pied',
                ].map((filtre) => (
                  <button
                    key={filtre}
                    className={filtreActif === filtre ? 'actif' : ''}
                    onClick={() => setFiltreActif(filtre)}
                  >
                    {filtre}
                  </button>
                ))}
              </div>

      <div className="exercices__ecrans">
        <div
          className="exercices__contenu"
          style={{ height: `${hauteurContenu}px` }}
        >
          <div
            className="exercices__slider"
            style={{
              transform: `translateX(-${ongletActif * 50}%)`,
            }}
            onTransitionEnd={terminerTransitionOnglet}
          >
            {/* PAGE MES EXERCICES */}
<div
  className="exercices__page"
  ref={(element) => (pagesRef.current[0] = element)}
>
  {!modeAjoutCalendrier && (
  <button
    className="exercices__creer"
    onClick={onCreateExercice}
  >
    + Créer un exercice
  </button>
)}

  {mesExercices
    .filter((exercice) =>
  correspondAuFiltre(exercice.titre, exercice.categorie)
)
    .map((exercice) => {
      const Icone = iconesDisponibles[exercice.iconeNom]

      return (
        <ExerciceCard
          key={exercice.id}
          id={exercice.id}
          titre={exercice.titre}
          categorie={exercice.categorie}
          icone={Icone}
          objectif={exercice.objectif}
          deroulement={exercice.deroulement}
          difficulte={exercice.difficulte}
          duree={exercice.duree}
          materiel={exercice.materiel}
          allure={exercice.allure}
          visible={true}
          modeAjoutCalendrier={modeAjoutCalendrier}
          onAjouter={onAjouterCalendrier}
          onDetails={() => onOpenExercice(exercice)}
        />
      )
    })}
</div>

            {/* PAGE EXERCICES DE BASE */}
            <div
  className="exercices__page"
  ref={(element) => (pagesRef.current[1] = element)}
>
              

              {/* LISTE DE TOUS LES EXERCICES DE BASE */}
              <ExerciceCard
                titre="Transitions"
                categorie="Dressage"
                objectif="Améliorer la communication entre le cavalier et le cheval lors des changements d'allure."

                deroulement={[
                  "Commencer au pas sur une piste ou un grand cercle.",
                  "Demander progressivement le passage au trot à l'aide des aides habituelles.",
                  "Maintenir une allure régulière pendant quelques foulées.",
                  "Revenir au pas en utilisant des aides discrètes.",
                  "Répéter l'exercice plusieurs fois, aux deux mains."
                ]}

                difficulte="Facile"
                duree="10 à 15 minutes"
                materiel="Aucun matériel spécifique"
                allure="Pas et trot"
                icone={ArrowLeftRight}
                visible={correspondAuFiltre("Transitions", "Dressage")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Direction"
                categorie="Saut"
                objectif="Améliorer la précision des trajectoires et la capacité à diriger son cheval vers un obstacle."

deroulement={[
  "Installer quelques obstacles isolés à faible hauteur.",
  "Aborder chaque obstacle sur une trajectoire définie.",
  "Conserver une allure régulière et un cheval droit.",
  "Soigner les virages et les changements de direction.",
  "Répéter en variant les trajectoires."
]}

difficulte="Facile"
duree="10 à 15 minutes"
materiel="Cônes et barres au sol"
allure="Pas et trot"
                icone={Compass}
                visible={correspondAuFiltre("Direction", "Saut")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Mobilité"
                categorie="Travail à pied"
                objectif="Améliorer la souplesse et la mobilité générale du cheval."

deroulement={[
  "Commencer dans un espace calme, avec le cheval en main.",
  "Marcher sur des lignes droites et de grandes courbes.",
  "Effectuer progressivement des changements de direction.",
  "Varier les trajectoires en conservant une allure régulière.",
  "Terminer par quelques minutes de marche détendue."
]}

difficulte="Facile"
duree="10 minutes"
materiel="Licol et longe"
allure="Pas"
                icone={Move}
                visible={correspondAuFiltre("Mobilité", "Travail à pied")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />

              {/* DRESSAGE */}
              <ExerciceCard
                titre="Cercles de 20 mètres"
                categorie="Dressage"
                objectif="Améliorer la précision des trajectoires et la régularité de l'incurvation."

              deroulement={[
                "Se placer sur un cercle de 20 mètres.",
                "Maintenir une trajectoire parfaitement ronde.",
                "Veiller à conserver une allure régulière.",
                "Garder le cheval incurvé autour de la jambe intérieure.",
                "Répéter l'exercice aux deux mains."
              ]}

              difficulte="Facile"
              duree="10 minutes"
              materiel="Lettres de dressage ou repères au sol"
              allure="Pas et trot"
                icone={Circle}
                visible={correspondAuFiltre("Cercles de 20 mètres", "Dressage")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Serpentines"
                categorie="Dressage"
                objectif="Améliorer la souplesse, les changements de direction et l'équilibre."

deroulement={[
  "Traverser la carrière en suivant une trajectoire en plusieurs boucles.",
  "Arrondir chaque boucle de manière régulière.",
  "Changer progressivement l'incurvation à chaque changement de direction.",
  "Conserver une allure stable tout au long de l'exercice.",
  "Réaliser l'exercice dans les deux sens."
]}

difficulte="Facile"
duree="10 minutes"
materiel="Lettres de dressage ou repères au sol"
allure="Pas et trot"
                icone={Waves}
                visible={correspondAuFiltre("Serpentines", "Dressage")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Épaules en dedans"
                categorie="Dressage"
                objectif="Développer la souplesse latérale et l'engagement des postérieurs."

deroulement={[
  "Commencer au pas sur la piste.",
  "Demander une légère incurvation autour de la jambe intérieure.",
  "Orienter progressivement les épaules vers l'intérieur de la carrière.",
  "Maintenir un déplacement régulier sur quelques foulées.",
  "Revenir à une trajectoire droite et répéter aux deux mains."
]}

difficulte="Intermédiaire"
duree="10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas"
                icone={MoveHorizontal}
                visible={correspondAuFiltre("Épaules en dedans", "Dressage")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Cessions à la jambe"
                categorie="Dressage"
                objectif="Améliorer la réponse aux aides latérales et la mobilité du cheval."

deroulement={[
  "Commencer sur une ligne droite ou une diagonale.",
  "Demander au cheval de se déplacer latéralement sous l'action de la jambe.",
  "Conserver une progression régulière vers le côté opposé.",
  "Maintenir une attitude calme et une allure constante.",
  "Répéter dans les deux directions."
]}

difficulte="Intermédiaire"
duree="10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas et trot"
                icone={MoveRight}
                visible={correspondAuFiltre("Cessions à la jambe", "Dressage")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Déplacements latéraux"
                categorie="Dressage"
                objectif="Développer la souplesse et la réactivité aux aides du cavalier."

deroulement={[
  "Commencer sur une trajectoire simple.",
  "Demander un déplacement latéral progressif.",
  "Veiller à conserver un rythme régulier.",
  "Alterner les directions après quelques foulées.",
  "Terminer par une ligne droite au pas."
]}

difficulte="Intermédiaire"
duree="10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas et trot"
                icone={ArrowLeftRight}
                visible={correspondAuFiltre("Déplacements latéraux", "Dressage")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Arrêts et immobilité"
                categorie="Dressage"
                objectif="Améliorer la réponse aux aides et la stabilité à l'arrêt."

deroulement={[
  "Marcher au pas sur une ligne droite.",
  "Demander un arrêt progressif à l'aide des aides habituelles.",
  "Veiller à obtenir une position stable et calme.",
  "Maintenir l'immobilité quelques secondes.",
  "Repartir tranquillement au pas et répéter."
]}

difficulte="Facile"
duree="5 à 10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas et arrêt"
                icone={CircleStop}
                visible={correspondAuFiltre("Arrêts et immobilité", "Dressage")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Allongements"
                categorie="Dressage"
                objectif="Développer l'amplitude des foulées tout en conservant l'équilibre."

deroulement={[
  "Commencer sur une allure régulière.",
  "Sur une ligne droite, demander progressivement davantage d'amplitude.",
  "Accompagner le mouvement sans précipiter le cheval.",
  "Revenir progressivement à l'allure initiale.",
  "Répéter sur une autre ligne droite si le cheval reste équilibré."
]}

difficulte="Intermédiaire"
duree="10 minutes"
materiel="Lettres de dressage ou repères au sol"
allure="Trot et galop"
                icone={Expand}
                visible={correspondAuFiltre("Allongements", "Dressage")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Rassembler"
                categorie="Dressage"
                objectif="Améliorer l'équilibre et la capacité du cheval à reporter davantage de poids sur ses postérieurs."

deroulement={[
  "Commencer par obtenir une allure régulière et équilibrée.",
  "Travailler sur des transitions et des exercices préparatoires adaptés.",
  "Rechercher progressivement des foulées plus courtes sans perte d'activité.",
  "Conserver une attitude détendue et un contact souple.",
  "Alterner avec des phases de travail plus libre."
]}

difficulte="Avancé"
duree="5 à 10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas, trot et galop"
                icone={Shrink}
                visible={correspondAuFiltre("Rassembler", "Dressage")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Contre-galop"
                categorie="Dressage"
                objectif="Développer l'équilibre, la rectitude et la maîtrise du galop."

deroulement={[
  "Commencer sur un grand espace avec un cheval équilibré au galop.",
  "Aborder une courbe simple en conservant le pied de galop initial.",
  "Maintenir une trajectoire régulière sans changer de pied.",
  "Revenir au trot si l'équilibre devient difficile.",
  "Répéter progressivement sur des courbes adaptées."
]}

difficulte="Avancé"
duree="5 à 10 minutes"
materiel="Lettres de dressage ou repères au sol"
allure="Galop"
                icone={Repeat}
                visible={correspondAuFiltre("Contre-galop", "Dressage")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />

              {/* SAUT */}
              <ExerciceCard
                titre="Sauts isolés"
                categorie="Saut"
                objectif="Travailler la régularité de l'abord et la confiance du cheval à l'obstacle."

deroulement={[
  "Choisir un obstacle isolé et adapté au niveau du couple.",
  "Aborder l'obstacle sur une ligne droite.",
  "Conserver une allure régulière avant le saut.",
  "Accompagner le mouvement pendant le franchissement.",
  "Reprendre une trajectoire calme après l'obstacle."
]}

difficulte="Facile"
duree="10 à 15 minutes"
materiel="Un obstacle adapté au niveau du cheval"
allure="Trot et galop"
                icone={Mountain}
                visible={correspondAuFiltre("Sauts isolés", "Saut")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Ligne de gymnastique"
                categorie="Saut"
                objectif="Améliorer la coordination, l'équilibre et la régularité des sauts."

deroulement={[
  "Installer une ligne de petits obstacles avec des distances adaptées au cheval.",
  "Commencer par franchir les éléments à une allure régulière.",
  "Laisser le cheval trouver son rythme dans la ligne.",
  "Observer la régularité des sauts et la qualité des réceptions.",
  "Adapter la difficulté uniquement si le passage reste fluide."
]}

difficulte="Intermédiaire"
duree="10 à 15 minutes"
materiel="Barres et obstacles adaptés"
allure="Trot et galop"
                icone={AlignHorizontalSpaceAround}
                visible={correspondAuFiltre("Ligne de gymnastique", "Saut")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Sauts au trot"
                categorie="Saut"
                objectif="Développer la confiance et la régularité du cheval lors de l'abord au trot."

deroulement={[
  "Installer un petit obstacle adapté au niveau du cheval.",
  "Aborder tranquillement au trot sur une ligne droite.",
  "Conserver un rythme régulier jusqu'à l'obstacle.",
  "Accompagner le saut sans gêner le mouvement.",
  "Reprendre le trot calmement après la réception."
]}

difficulte="Facile"
duree="10 minutes"
materiel="Un petit obstacle et éventuellement des barres de réglage"
allure="Trot"
                icone={Footprints}
                visible={correspondAuFiltre("Sauts au trot", "Saut")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Sauts au galop"
                categorie="Saut"
                objectif="Améliorer la régularité du galop et la qualité des abords à l'obstacle."

deroulement={[
  "Commencer par établir un galop équilibré.",
  "Aborder un obstacle isolé et adapté au niveau du couple.",
  "Maintenir un rythme constant avant le saut.",
  "Accompagner le cheval pendant le franchissement.",
  "Retrouver un galop stable après la réception."
]}

difficulte="Intermédiaire"
duree="10 à 15 minutes"
materiel="Un obstacle adapté au niveau du cheval"
allure="Galop"
                icone={Activity}
                visible={correspondAuFiltre("Sauts au galop", "Saut")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Enchaînement de deux obstacles"
                categorie="Saut"
                objectif="Travailler la régularité du galop, les trajectoires et les transitions entre deux sauts."

deroulement={[
  "Installer deux obstacles bas avec une distance adaptée.",
  "Aborder le premier obstacle sur une trajectoire définie.",
  "Conserver l'équilibre et le rythme entre les deux obstacles.",
  "Franchir le second obstacle sans précipitation.",
  "Terminer sur une ligne droite et reprendre le contrôle de l'allure."
]}

difficulte="Intermédiaire"
duree="10 à 15 minutes"
materiel="Deux obstacles adaptés au niveau du cheval"
allure="Galop"
                icone={Workflow}
                visible={correspondAuFiltre("Enchaînement de deux obstacles", "Saut")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Barres au sol"
                categorie="Saut"
                objectif="Améliorer la coordination, la régularité des foulées et l'attention du cheval."

deroulement={[
  "Disposer plusieurs barres au sol avec un espacement adapté.",
  "Aborder les barres sur une ligne droite.",
  "Conserver une allure régulière et détendue.",
  "Laisser le cheval franchir les barres sans précipitation.",
  "Répéter dans les deux sens si nécessaire."
]}

difficulte="Facile"
duree="10 minutes"
materiel="Plusieurs barres au sol"
allure="Pas et trot"
                icone={Minus}
                visible={correspondAuFiltre("Barres au sol", "Saut")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Cavalettis"
                categorie="Saut"
                objectif="Développer la coordination et la régularité des mouvements au-dessus de petits dispositifs."

deroulement={[
  "Installer quelques cavalettis à une hauteur adaptée.",
  "Choisir des distances correspondant à la foulée du cheval.",
  "Aborder l'installation avec une allure régulière.",
  "Accompagner le cheval pendant le franchissement.",
  "Terminer par une phase de récupération au pas."
]}

difficulte="Intermédiaire"
duree="10 à 15 minutes"
materiel="Cavalettis et chandeliers adaptés"
allure="Trot et galop"
                icone={Layers}
                visible={correspondAuFiltre("Cavalettis", "Saut")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Parcours de précision"
                categorie="Saut"
                objectif="Améliorer la maîtrise des trajectoires et l'enchaînement des obstacles."

deroulement={[
  "Installer un petit parcours avec plusieurs obstacles adaptés.",
  "Mémoriser l'ordre et les trajectoires à suivre.",
  "Aborder chaque obstacle avec une allure régulière.",
  "Soigner les courbes et les lignes entre les obstacles.",
  "Terminer le parcours sans rechercher la vitesse."
]}

difficulte="Avancé"
duree="15 à 20 minutes"
materiel="Plusieurs obstacles adaptés au niveau du couple"
allure="Galop"
                icone={Target}
                visible={correspondAuFiltre("Parcours de précision", "Saut")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />

              {/* TRAVAIL À PIED */}
              <ExerciceCard
                titre="Reculer"
                categorie="Travail à pied"
                objectif="Apprendre au cheval à répondre calmement à une demande de recul."

deroulement={[
  "Se placer face au cheval dans un espace dégagé.",
  "Demander un léger recul à l'aide d'un signal connu.",
  "Récompenser dès les premiers pas en arrière.",
  "Augmenter progressivement le nombre de pas si le cheval reste détendu.",
  "Terminer sur une réponse calme et légère."
]}

difficulte="Facile"
duree="5 à 10 minutes"
materiel="Licol et longe"
allure="Pas"
                icone={ArrowLeft}
                visible={correspondAuFiltre("Reculer", "Travail à pied")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Déplacements des hanches"
                categorie="Travail à pied"
                objectif="Améliorer la mobilité des hanches et la réponse aux demandes latérales."

deroulement={[
  "Se placer à côté du cheval, dans une position sécurisée.",
  "Demander un déplacement progressif des hanches à l'aide d'un signal connu.",
  "Récompenser le moindre déplacement correct.",
  "Répéter de l'autre côté.",
  "Terminer par une marche en main détendue."
]}

difficulte="Intermédiaire"
duree="5 à 10 minutes"
materiel="Licol et longe"
allure="Pas"
                icone={RotateCcw}
                visible={correspondAuFiltre("Déplacements des hanches", "Travail à pied")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Déplacements des épaules"
                categorie="Travail à pied"
                objectif="Développer la mobilité des épaules et la précision des réponses du cheval."

deroulement={[
  "Se placer à côté du cheval en conservant une distance de sécurité.",
  "Demander un déplacement progressif des épaules avec un signal connu.",
  "Récompenser dès que le cheval déplace correctement ses épaules.",
  "Répéter dans l'autre direction.",
  "Reprendre la marche en main entre les répétitions."
]}

difficulte="Intermédiaire"
duree="5 à 10 minutes"
materiel="Licol et longe"
allure="Pas"
                icone={MoveHorizontal}
                visible={correspondAuFiltre("Déplacements des épaules", "Travail à pied")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Flexions d'encolure"
                categorie="Travail à pied"
                objectif="Encourager la souplesse de l'encolure et la réponse aux demandes légères."

deroulement={[
  "Se placer à côté du cheval dans un environnement calme.",
  "Proposer une légère demande d'orientation de la tête.",
  "Laisser le cheval effectuer le mouvement sans contrainte.",
  "Relâcher immédiatement la demande dès la réponse obtenue.",
  "Répéter des deux côtés sans rechercher une amplitude excessive."
]}

difficulte="Facile"
duree="5 minutes"
materiel="Licol et longe"
allure="À l'arrêt"
                icone={Activity}
                visible={correspondAuFiltre("Flexions d'encolure", "Travail à pied")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Désensibilisation"
                categorie="Travail à pied"
                objectif="Habituer progressivement le cheval à différents stimuli dans un cadre rassurant."

deroulement={[
  "Choisir un objet non dangereux et un environnement calme.",
  "Présenter l'objet à distance, sans forcer le contact.",
  "Laisser le cheval observer et prendre le temps de s'habituer.",
  "Récompenser les comportements calmes.",
  "Augmenter progressivement la proximité uniquement si le cheval reste détendu."
]}

difficulte="Facile"
duree="10 à 15 minutes"
materiel="Objet adapté à la désensibilisation, licol et longe"
allure="À l'arrêt et au pas"
                icone={ShieldCheck}
                visible={correspondAuFiltre("Désensibilisation", "Travail à pied")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Suivi en main"
                categorie="Travail à pied"
                objectif="Améliorer l'attention du cheval et sa capacité à suivre le déplacement du cavalier."

deroulement={[
  "Commencer à marcher avec le cheval à côté de soi.",
  "Conserver une distance confortable et régulière.",
  "Effectuer quelques changements de direction.",
  "Varier progressivement le rythme de marche.",
  "Récompenser le cheval lorsqu'il reste attentif et suit calmement."
]}

difficulte="Facile"
duree="10 minutes"
materiel="Licol et longe"
allure="Pas"
                icone={Footprints}
                visible={correspondAuFiltre("Suivi en main", "Travail à pied")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Immobilité"
                categorie="Travail à pied"
                objectif="Apprendre au cheval à rester immobile et détendu sur demande."

deroulement={[
  "Placer le cheval dans un endroit calme et sécurisé.",
  "Demander un arrêt à l'aide d'un signal connu.",
  "Attendre quelques secondes sans tirer sur la longe.",
  "Récompenser le maintien de l'immobilité.",
  "Augmenter progressivement la durée si le cheval reste serein."
]}

difficulte="Facile"
duree="5 à 10 minutes"
materiel="Licol et longe"
allure="À l'arrêt"
                icone={Pause}
                visible={correspondAuFiltre("Immobilité", "Travail à pied")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />

              {/* TRAVAIL DE SOI */}
              <ExerciceCard
                titre="Équilibre du cavalier"
                categorie="Travail de soi"
                objectif="Améliorer la stabilité du cavalier et sa capacité à accompagner les mouvements du cheval."

deroulement={[
  "Commencer au pas sur une trajectoire simple.",
  "Relâcher progressivement les tensions dans les jambes et les épaules.",
  "Chercher à conserver le buste droit et le regard porté vers l'avant.",
  "Maintenir une position stable sans se crisper.",
  "Répéter l'exercice aux deux mains."
]}

difficulte="Facile"
duree="10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas et trot"
                icone={Scale}
                visible={correspondAuFiltre("Équilibre du cavalier", "Travail de soi")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Position en équilibre"
                categorie="Travail de soi"
                objectif="Développer la stabilité des jambes et l'équilibre en position enlevée."

deroulement={[
  "Commencer au pas avec une position stable.",
  "Prendre progressivement une position en équilibre au-dessus de la selle.",
  "Garder les genoux souples et les talons descendus.",
  "Maintenir le buste légèrement incliné vers l'avant.",
  "Revenir en position assise avant de recommencer."
]}

difficulte="Intermédiaire"
duree="5 à 10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas et trot"
                icone={PersonStanding}
                visible={correspondAuFiltre("Position en équilibre", "Travail de soi")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Travail sans étriers"
                categorie="Travail de soi"
                objectif="Améliorer l'assiette, la souplesse et l'indépendance des aides."

deroulement={[
  "Commencer au pas sur un cheval calme et adapté.",
  "Retirer les pieds des étriers sans modifier sa posture.",
  "Relâcher les jambes et accompagner naturellement les mouvements du cheval.",
  "Conserver le regard vers l'avant et les épaules détendues.",
  "Reprendre les étriers avant de poursuivre si nécessaire."
]}

difficulte="Intermédiaire"
duree="5 à 10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas et éventuellement trot"
                icone={Footprints}
                visible={correspondAuFiltre("Travail sans étriers", "Travail de soi")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Indépendance des aides"
                categorie="Travail de soi"
                objectif="Apprendre à utiliser les différentes aides de manière précise et indépendante."

deroulement={[
  "Commencer au pas sur une trajectoire régulière.",
  "Conserver une position stable dans le haut du corps.",
  "Travailler séparément la précision des jambes et des mains.",
  "Effectuer des changements de direction simples.",
  "Veiller à ne pas accompagner une demande avec des mouvements parasites."
]}

difficulte="Intermédiaire"
duree="10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas et trot"
                icone={Hand}
                visible={correspondAuFiltre("Indépendance des aides", "Travail de soi")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Fixité des mains"
                categorie="Travail de soi"
                objectif="Améliorer la stabilité des mains et la régularité du contact avec la bouche du cheval."

deroulement={[
  "Commencer au pas sur une trajectoire simple.",
  "Maintenir les mains à une hauteur stable et adaptée.",
  "Garder les coudes souples et proches du corps.",
  "Accompagner les mouvements de l'encolure sans tirer.",
  "Vérifier que le contact reste régulier et léger."
]}

difficulte="Facile"
duree="5 à 10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas et trot"
                icone={Hand}
                visible={correspondAuFiltre("Fixité des mains", "Travail de soi")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Assiette au trot"
                categorie="Travail de soi"
                objectif="Améliorer la capacité du cavalier à accompagner le mouvement du trot avec souplesse."

deroulement={[
  "Commencer au trot sur un cercle ou une ligne droite.",
  "Relâcher les tensions dans le bassin et les jambes.",
  "Accompagner le mouvement sans se crisper.",
  "Conserver le buste droit et les épaules détendues.",
  "Alterner avec des périodes de récupération au pas."
]}

difficulte="Intermédiaire"
duree="5 à 10 minutes"
materiel="Aucun matériel spécifique"
allure="Trot"
                icone={Activity}
                visible={correspondAuFiltre("Assiette au trot", "Travail de soi")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Coordination"
                categorie="Travail de soi"
                objectif="Développer la coordination des mouvements et l'utilisation simultanée des aides."

deroulement={[
  "Commencer au pas sur une trajectoire simple.",
  "Effectuer un changement de direction en conservant une position stable.",
  "Coordonner progressivement les actions des mains et des jambes.",
  "Réaliser quelques transitions simples.",
  "Augmenter progressivement la difficulté selon la maîtrise du cavalier."
]}

difficulte="Intermédiaire"
duree="10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas et trot"
                icone={Brain}
                visible={correspondAuFiltre("Coordination", "Travail de soi")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
              <ExerciceCard
                titre="Respiration et décontraction"
                categorie="Travail de soi"
                objectif="Favoriser la décontraction du cavalier et améliorer sa capacité à accompagner le cheval sereinement."

deroulement={[
  "Commencer au pas sur une trajectoire confortable.",
  "Inspirer lentement et profondément.",
  "Expirer en relâchant les épaules, les bras et les jambes.",
  "Maintenir une respiration régulière pendant le déplacement.",
  "Répéter l'exercice en restant attentif aux sensations du cheval."
]}

difficulte="Facile"
duree="5 à 10 minutes"
materiel="Aucun matériel spécifique"
allure="Pas et trot"
                icone={Wind}
                visible={correspondAuFiltre("Respiration et décontraction", "Travail de soi")}
                modeAjoutCalendrier={modeAjoutCalendrier}
onAjouter={onAjouterCalendrier}
onDetails={onOpenExercice}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Exercices
