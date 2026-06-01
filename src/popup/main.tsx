import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import '../index.css'
import { ToastProvider } from '@/components/app-shell/toast'
import { Popup } from './popup'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <Popup />
    </ToastProvider>
  </StrictMode>,
)
