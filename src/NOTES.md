A CORRIGER
    Double tap sur un jour de la semaine = crash ?

    Réduire l'échelle du titre de l'exercice, sinon dépasse et trop grand




Empêche le texte d'être sur plusieurs lignes
    white-space: nowrap;

Contenu d'un exercice de base
    Pictogramme	Icône représentative
    Nom de l'exercice
    Catégorie	Saut, dressage, etc.
    Objectif	Ce que l'exercice cherche à travailler
    Déroulement	Étapes de réalisation
    Difficulté	Niveau requis
    Durée	Durée indicative
    Matériel	Équipement nécessaire
    Allure	Pas, trot, galop ou combinaison

 Faire disparaître la barre de scrolling
    .page-in-exercice textarea {
         scrollbar-width: none;
    }

    .page-in-exercice textarea::-webkit-scrollbar {
        display: none;
    }

Pour mettre à jour le dossier Android
    npm.cmd run build
    npx.cmd cap sync android
    npx.cmd cap open android

Pour lancer l'appli dans un navigateur et la tester
    npm.cmd run dev