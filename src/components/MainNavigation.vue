/* eslint-disable */
<template>
  <nav class="main-navigation fi-nav">
    <router-link
      to="/welcome"
      class="nav-link fi-nav-link"
    >{{ t('home.nav.home') }}</router-link>
    <router-link 
      to="/how-it-works" 
      class="nav-link fi-nav-link"
    >
      {{ t('home.nav.howItWorks') }}
    </router-link>
    <router-link 
      to="/calculator" 
      class="nav-link fi-nav-link"
    >
      {{ t('home.header.title') }}
    </router-link>
    <router-link 
      to="/simulator" 
      class="nav-link fi-nav-link simulator-link"
    >
      {{ t('home.nav.simulator') }}
    </router-link>
    <router-link
      v-if="evidenceAvailable || electoralAvailable"
      :to="{ path: '/evidence', query: route.query.preview ? { preview: route.query.preview } : {} }"
      class="nav-link fi-nav-link"
    >
      {{ t('home.nav.evidence') }}
    </router-link>
    <a
      href="https://www.canada.ca/en/revenue-agency.html"
      target="_blank"
      rel="noopener noreferrer"
      class="nav-link fi-nav-link"
    >{{ t('home.nav.cra') }}</a>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/i18n'
import { isEvidenceExplorerAvailable } from '@/domains/evidence/access.js'
import { useElectoralEvidenceAccess } from '@/domains/electoral/composables/useElectoralEvidenceAccess.js'
const { t } = useI18n()
const route = useRoute()
const evidenceAvailable = computed(() => isEvidenceExplorerAvailable(route.query))
const electoralAvailable = useElectoralEvidenceAccess()
</script>

<style scoped>
.main-navigation {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
}
</style> 
