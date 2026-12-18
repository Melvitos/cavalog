// MOTS-CLÉS : démarrage, point d'entrée React, styles et service worker PWA.
import { registerSW } from 'virtual:pwa-register'
import { Capacitor } from '@capacitor/core'
import { Component, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './App.css'
import App from './App.jsx'

function setStableAppHeight() {
  if (document.activeElement?.matches('textarea, input')) return
  document.documentElement.style.setProperty(
    '--app-height',
    `${window.innerHeight}px`,
  )
}

setStableAppHeight()
window.addEventListener('resize', setStableAppHeight)
window.addEventListener('focusout', () => {
  window.requestAnimationFrame(setStableAppHeight)
})
window.addEventListener('orientationchange', () => {
  window.setTimeout(setStableAppHeight, 150)
})

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('Cavaluma a rencontre une erreur au demarrage.', error)
  }

  redemarrerCavaluma() {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
          color: '#E9E3D5',
          textAlign: 'center',
        }}
      >
        <div>
          <h1 style={{ marginBottom: '16px' }}>Cavaluma a besoin d’un redémarrage</h1>
          <p>
            Les données enregistrées ne seront pas supprimées. Les modifications
            non enregistrées peuvent être perdues. Si le problème persiste,
            contacte l’assistance.
          </p>
          <button
            type="button"
            onClick={() => this.redemarrerCavaluma()}
            style={{
              border: 0,
              borderRadius: '10px',
              padding: '12px 16px',
              background: '#E9E3D5',
              color: '#666666',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Redémarrer l’application
          </button>
        </div>
      </main>
    )
  }
}

// Monte l'application Cavaluma dans l'élément racine de index.html.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
)

if (!Capacitor.isNativePlatform()) {
  registerSW({ immediate: true })
}