import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Earlier versions saved progress in the browser. Remove what they left behind.
try {
  localStorage.removeItem('sempoa.progress')
} catch {
  // Storage is blocked, so there is nothing to remove.
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Offline use is a bonus, so a failure here should not disturb practice.
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}
