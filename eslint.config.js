// MOTS-CLÉS : ESLint, règles JavaScript, hooks React et variables navigateur.
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // Ignore les fichiers générés lors du build.
  globalIgnores(['dist', 'android']),
  {
    files: ['**/*.{js,jsx}'],
    // Active les règles recommandées pour JavaScript, React Hooks et Vite.
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
])
