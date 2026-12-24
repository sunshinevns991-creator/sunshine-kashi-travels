import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Admin from './admin.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Admin />
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sunshine-kashi-travels/sw.js').catch(() => {})
  })
}
