// src/main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import i18n from './i18n'
import { useBudgetSimulatorStore } from '@/domains/budget'
import '@/assets/institutional-controls.css'
import '@/assets/institutional-chrome.css'
import '@/assets/institutional-displays.css'
import '@/assets/institutional-typography.css'
import '@/assets/institutional-calculator.css'
import '@/assets/institutional-simulator.css'
import '@/assets/institutional-navigation.css'

const pinia = createPinia()
const app = createApp(App)
app.use(pinia)
app.use(router)
app.use(i18n)

// Performance monitoring for initial render
const startTime = performance.now()

app.mount('#app')

// Log initial render performance
if (process.env.NODE_ENV === 'development') {
  const renderTime = performance.now() - startTime
  console.log(`[Performance] Initial render: ${renderTime.toFixed(2)}ms`)
}

// Global error handler for production
app.config.errorHandler = (err, vm, info) => {
  console.error('[App Error]', err, info)
  
  // Handle chunk loading errors specifically
  if (err.name === 'ChunkLoadError' || err.message?.includes('Loading chunk')) {
    console.error('[Chunk Load Error]', err)
    // Retry loading the chunk
    if (window.location) {
      window.location.reload()
    }
    return
  }
  
  // In production, you might want to send this to an error reporting service
  if (process.env.NODE_ENV === 'production') {
    // Example: Sentry.captureException(err)
  }
}

// Global chunk loading error handler
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && event.reason.name === 'ChunkLoadError') {
    console.error('[Chunk Load Error]', event.reason)
    // Retry by reloading the page
    if (window.location) {
      window.location.reload()
    }
    event.preventDefault()
  }
})

// Initialize the budget simulator store
const budgetStore = useBudgetSimulatorStore()
budgetStore.initializeStore()
