
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { applyAppearance, DEFAULT_APPEARANCE } from './utils/theme.js'
import { AppearanceProvider } from './context/AppearanceContext.jsx'
import './index.css'

applyAppearance(DEFAULT_APPEARANCE)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppearanceProvider>
          <App />
        </AppearanceProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
