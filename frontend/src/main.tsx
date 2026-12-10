import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from './App.tsx'
import AuthProvider from './auth/AuthProvider'
import { queryClient } from './lib/queryClient'

// Provider: altındaki tüm bileşenlere ortak bir şey sağlayan sarmalayıcı.
// QueryClientProvider sayesinde her sayfa aynı önbelleği kullanır.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {/* AuthProvider yönlendirme yapabildiği için BrowserRouter'ın içinde olmalı. */}
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
