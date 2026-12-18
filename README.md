# React + Vite

## Sauvegarde d’un profil

Sur l’écran de sélection des profils, centrez le profil à sauvegarder puis
choisissez « Exporter les données ». Cela enregistre un fichier JSON
contenant sa fiche, ses exercices, son calendrier, ses notes et ses photos et
vidéos. Conservez ce fichier en lieu sûr : il contient les données personnelles
du profil et n’est pas chiffré. La taille du fichier augmente avec les médias.

Chaque jour, le bouton est entouré pour rappeler l’export du profil centré. Appuyer
sur le bouton masque le rappel pour ce profil jusqu’au lendemain, même si
l’export est ensuite annulé : ce rappel ne confirme pas qu’un fichier a été créé.

« Importer les données », sur l’écran de sélection des profils,
restaure ce fichier en créant un nouveau profil, sans remplacer ceux déjà
présents. Les anciennes données globales non attribuées à un profil ne peuvent
pas être exportées automatiquement. Sur Android, choisissez l’emplacement de
sauvegarde dans le sélecteur de fichiers.

## Fiche et contacts

La fiche permet de modifier le nom et la photo du profil. Les contacts peuvent
être ajoutés, modifiés ou supprimés individuellement ; « Appeler » ouvre
l’application de téléphone. Les anciens contacts en texte libre ne sont plus
affichés, mais restent conservés dans les données et dans la sauvegarde du
profil ; ils ne sont pas automatiquement convertis en contacts individuels.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
