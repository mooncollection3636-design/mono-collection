import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './website/styles/index.css'
import App from './website/App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
