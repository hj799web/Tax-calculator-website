// src/router/index.js
import { createRouter, createWebHashHistory } from 'vue-router'
import { createSafeImport } from '@/utils/chunkLoader.js'
import { FEATURES } from '@/features.js'
import { isElectoralEvidenceEnabled } from '@/domains/electoral/access.js'
// Route-level lazy loading with loading states for better mobile performance

const routes = [
  {
    path: '/',
    alias: '/calculator',
    name: 'home',
    component: createSafeImport(() => import('../App.vue'), 'app')
  },
  {
    path: '/welcome',
    name: 'welcome',
    component: createSafeImport(() => import('../views/WelcomeView.vue'), 'welcome')
  },
  {
    path: '/simulator-onboarding',
    name: 'budget-onboarding',
    component: createSafeImport(() => import('../views/BudgetOnboarding.vue'), 'budget-onboarding')
  },
  {
    path: '/how-it-works',
    name: 'how-it-works',
    component: createSafeImport(() => import('../views/HowItWorksView.vue'), 'how-it-works')
  },
  {
    path: '/simulator',
    name: 'finance-minister-simulator',
    component: createSafeImport(() => import('../views/FinanceMinisterSimulator.vue'), 'simulator')
  },
  {
    path: '/budget-simulator',
    name: 'shared-budget',
    component: createSafeImport(() => import('../views/FinanceMinisterSimulator.vue'), 'simulator'),
    meta: {
      isSharedBudget: true
    },
    // Pass URL query parameters as props to the component
    props: (route) => ({ ...route.query })
  },
  {
    path: '/terms-of-service',
    name: 'terms-of-service',
    component: createSafeImport(() => import('../views/TermsOfServiceView.vue'), 'terms')
  },
  {
    path: '/evidence',
    name: 'evidence-explorer',
    component: createSafeImport(() => import('../views/EvidenceExplorerView.vue'), 'evidence')
  },
  {
    path: '/electoral-evidence',
    name: 'electoral-evidence',
    component: createSafeImport(() => import('../views/ElectoralEvidenceView.vue'), 'electoral-evidence'),
    beforeEnter: (to, from, next) => {
      if (isElectoralEvidenceEnabled(to.query)) next()
      else next({ name: 'home' })
    }
  }
]

// Development-only design showcase. Production builds omit this route and chunk.
if (process.env.NODE_ENV !== 'production') {
  routes.push({
    path: '/design-system',
    name: 'design-system-showcase',
    component: createSafeImport(() => import('../design-system/DesignShowcase.vue'), 'design-system'),
    meta: {
      developmentOnly: true
    }
  })
}

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior() {
    // Always scroll to top when navigating
    return { top: 0 }
  }
})

// Add global route loading styles
const routeLoadingStyles = `
<style>
.route-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 50vh;
  padding: 2rem;
  color: #3498db;
  font-weight: 600;
}

.route-loading .loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid rgba(52, 152, 219, 0.2);
  border-radius: 50%;
  border-top-color: #3498db;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

.route-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 50vh;
  padding: 2rem;
  color: #e74c3c;
  font-weight: 600;
  text-align: center;
}

.route-error button {
  margin-top: 1rem;
  padding: 0.5rem 1rem;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}

.route-error button:hover {
  background: #2980b9;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
`

// Inject styles into document head if not already present
if (typeof document !== 'undefined' && !document.querySelector('#route-loading-styles')) {
  const styleElement = document.createElement('style')
  styleElement.id = 'route-loading-styles'
  styleElement.innerHTML = routeLoadingStyles.replace(/<style>|<\/style>/g, '')
  document.head.appendChild(styleElement)
}


router.beforeEach((to, from, next) => {
  if (!FEATURES.QUIZ_ONBOARDING) {
    next();
    return;
  }

  if (to.meta?.isSharedBudget) {
    next();
    return;
  }

  if (typeof to.query?.skipOnboarding !== 'undefined') {
    next();
    return;
  }

  if (to.name === 'budget-onboarding') {
    next();
    return;
  }

  const isSimulatorRoute = to.name === 'finance-minister-simulator';
  const shouldRedirectToQuiz = isSimulatorRoute && typeof to.query?.skipOnboarding === 'undefined';

  if (shouldRedirectToQuiz) {
    const encodedReturn = encodeURIComponent(to.fullPath || '/simulator');
    next({ name: 'budget-onboarding', query: { return: encodedReturn } });
    return;
  }

  next();
});

// A hash change during the first navigation can be overwritten when that
// navigation finishes. Keep shared budget links and other hash routes intact.
if (typeof window !== 'undefined') {
  let bootHash = window.location.hash;
  let routerReady = false;
  window.addEventListener('hashchange', () => {
    if (!routerReady) bootHash = window.location.hash;
  });
  router.isReady().then(() => {
    routerReady = true;
    if (bootHash && bootHash !== window.location.hash) {
      const target = bootHash.startsWith('#') ? bootHash.slice(1) : bootHash;
      router.replace(target || '/').catch(() => {});
    }
  });
}

export default router
