import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/themes.css'
import './styles/animations.css'
import './styles/global.css'
import './i18n'
import App from './App.tsx'

/*
 * The service worker is generated with skipWaiting + clientsClaim, so a new build takes
 * control immediately — but the page already loaded keeps running the OLD JavaScript
 * until it reloads. In an installed iOS PWA there is no visible reload affordance, so a
 * user can sit on a stale build indefinitely and see fixes that shipped hours ago as
 * "not done".
 *
 * Reload once when a new worker takes over. Guarded against loops, and skipped on the
 * very first registration, where controllerchange fires simply because there was no
 * controller before.
 *
 * A new worker only appears after a deploy, which requires network, so this cannot fire
 * while offline mid-trip.
 */
if ('serviceWorker' in navigator) {
  let reloading = false
  const hadController = Boolean(navigator.serviceWorker.controller)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !hadController) return
    reloading = true
    window.location.reload()
  })

  // A PWA left open for days would otherwise never check for a new build.
  window.setInterval(
    () => void navigator.serviceWorker.getRegistration().then((r) => r?.update()),
    60 * 60 * 1000,
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
