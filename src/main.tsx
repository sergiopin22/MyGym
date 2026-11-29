import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary'
import { initTheme } from './themes/applyTheme'
import { initUiLayout } from './ui/applyUiLayout'
import { initSafeAreaInsets } from './utils/safeArea'
import { initPrCelebrationColors } from './features/workout/prCelebrationColors'
import { initPrCelebrationCopy } from './features/workout/prCelebrationCopy'
import './index.css'
import './styles/cinematic.css'
import App from './App.tsx'

function boot() {
  try {
    initTheme()
    initUiLayout()
    initSafeAreaInsets()
    initPrCelebrationColors()
    initPrCelebrationCopy()
  } catch (err) {
    console.warn('init falló:', err)
  }

  const rootEl = document.getElementById('root')
  if (!rootEl) return

  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  )

  // Service worker después del primer render (evita pantalla blanca en iOS PWA)
  void import('virtual:pwa-register')
    .then(({ registerSW }) => {
      registerSW({
        immediate: true,
        onOfflineReady() {
          console.info('Mi Gym listo offline')
        },
      })
    })
    .catch((err) => {
      console.warn('PWA no registrada:', err)
    })
}

boot()

// Si React no arranca en 10s, mostrar ayuda (típico caché rota en iPhone)
window.setTimeout(() => {
  const root = document.getElementById('root')
  if (!root || root.childElementCount > 1) return
  const boot = document.getElementById('boot-fallback')
  if (!boot) return
  boot.innerHTML =
    '<p style="margin:0 0 12px;font-weight:600">No cargó la app</p>' +
    '<p style="margin:0 0 16px;font-size:14px;color:#a89886">Borra caché: Safari → Ajustes → Avanzado → Datos de sitios → busca tu URL → Eliminar. Luego recarga.</p>' +
    '<button type="button" onclick="location.reload()" style="min-height:44px;padding:0 20px;border:none;border-radius:8px;background:#ea580c;color:#fff7ed;font-weight:700">Reintentar</button>'
}, 10000)
