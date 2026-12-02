// MOTS-CLÉS : démarrage, point d'entrée React, styles et service worker PWA.
import { registerSW } from 'virtual:pwa-register'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Monte l'application Cavalog dans l'élément racine de index.html.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import './App.css'
registerSW({ immediate: true})