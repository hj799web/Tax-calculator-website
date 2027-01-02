<template>
  <div class="welcome-page homepage">
    <a
      class="homepage-skip"
      href="#homepage-main"
      @click="skipToMain"
    >
      {{ copy.skip }}
    </a>

    <header class="homepage-header">
      <div class="homepage-header__bar">
        <router-link
          to="/welcome"
          class="homepage-brand"
        >
          <img
            :src="logoUrl"
            :alt="t('home.alt.logo')"
            width="40"
            height="40"
          >
          <span>{{ copy.brand }}</span>
        </router-link>

        <PublicNavigation variant="site" />

        <div
          class="language-switcher fi-lang homepage-lang"
          role="group"
          :aria-label="t('home.language.switchLabel')"
        >
          <button
            v-for="lng in locales"
            :key="lng.code"
            type="button"
            class="language-button"
            :class="{ active: currentLocale === lng.code }"
            :aria-pressed="currentLocale === lng.code ? 'true' : 'false'"
            @click="setLocale(lng.code)"
          >
            {{ t(lng.labelKey) }}
          </button>
        </div>
      </div>
    </header>

    <main
      id="homepage-main"
      ref="mainRef"
      class="homepage-main"
      tabindex="-1"
    >
      <section
        class="homepage-hero"
        aria-labelledby="homepage-hero-title"
      >
        <div class="homepage-hero__copy">
          <h1
            id="homepage-hero-title"
            tabindex="-1"
          >
            {{ copy.hero.lead }}
            <em class="homepage-accent">{{ copy.hero.accent }}</em>
          </h1>
          <p class="homepage-lead">
            {{ copy.hero.support }}
          </p>
          <nav
            class="homepage-actions"
            :aria-label="copy.hero.actionsLabel"
          >
            <router-link
              to="/calculator"
              class="homepage-button homepage-button--primary homepage-entry"
            >
              <span class="homepage-entry__title">{{ copy.hero.primary }}</span>
              <span class="homepage-entry__detail">{{ copy.hero.primaryDetail }}</span>
            </router-link>
            <router-link
              :to="{ path: '/calculator', query: { tab: 'breakdown' } }"
              class="homepage-button homepage-button--secondary homepage-entry"
            >
              <span class="homepage-entry__title">{{ copy.hero.spending }}</span>
              <span class="homepage-entry__detail">{{ copy.hero.spendingDetail }}</span>
            </router-link>
            <router-link
              to="/simulator"
              class="homepage-button homepage-button--secondary homepage-entry"
            >
              <span class="homepage-entry__title">{{ copy.hero.secondary }}</span>
              <span class="homepage-entry__detail">{{ copy.hero.secondaryDetail }}</span>
            </router-link>
          </nav>
        </div>
        <figure class="homepage-hero__figure">
          <img
            class="homepage-hero__photo"
            :src="photoUrl"
            :alt="copy.hero.photoAlt"
            width="1280"
            height="1024"
          >
          <figcaption>
            {{ copy.hero.photoPlace }}.
            {{ copy.hero.photoBy }}
            <a
              :href="copy.hero.photographerHref"
              target="_blank"
              rel="noopener noreferrer"
            >{{ copy.hero.photographer }}</a>,
            <a
              :href="copy.hero.licenceHref"
              target="_blank"
              rel="noopener noreferrer"
            >{{ copy.hero.licence }}</a>.
            {{ copy.hero.photoChange }}
          </figcaption>
        </figure>
      </section>

      <section
        class="homepage-section"
        aria-labelledby="homepage-campaign-title"
      >
        <h2 id="homepage-campaign-title">
          {{ copy.campaign.title }}
        </h2>
        <p class="homepage-lead">
          {{ copy.campaign.lead }}
        </p>
        <ul class="homepage-campaign">
          <li
            v-for="profile in localizedProfiles"
            :key="profile.id"
          >
            <button
              type="button"
              class="homepage-subject"
              :aria-haspopup="'dialog'"
              :aria-expanded="activeProfileId === profile.id ? 'true' : 'false'"
              @click="openProfile(profile.id, $event)"
            >
              <FiIcon
                :name="profile.icon"
                size="lg"
              />
              <span class="feature-title">{{ profile.title }}</span>
              <span class="homepage-subject__hint">{{ copy.campaign.open }}</span>
            </button>
          </li>
        </ul>
      </section>

      <section
        class="homepage-section"
        aria-labelledby="homepage-tools-title"
      >
        <h2 id="homepage-tools-title">
          {{ copy.tools.title }}
        </h2>
        <p class="homepage-lead">
          {{ copy.tools.lead }}
        </p>
        <div class="homepage-tools">
          <article class="homepage-tool">
            <p class="homepage-kicker">
              {{ copy.tools.taxPreviewLabel }}
            </p>
            <h3 class="feature-title">
              {{ copy.tools.taxTitle }}
            </h3>
            <p>
              {{ copy.tools.taxBody }}
            </p>
            <p class="homepage-preview">
              {{ copy.tools.taxPreview }}
            </p>
            <router-link
              to="/calculator"
              class="homepage-text-link"
            >
              {{ copy.tools.taxLink }}
            </router-link>
          </article>
          <article class="homepage-tool">
            <p class="homepage-kicker">
              {{ copy.tools.simulatorPreviewLabel }}
            </p>
            <h3 class="feature-title">
              {{ copy.tools.simulatorTitle }}
            </h3>
            <p>
              {{ copy.tools.simulatorBody }}
            </p>
            <p class="homepage-preview">
              {{ copy.tools.simulatorPreview }}
            </p>
            <router-link
              to="/simulator"
              class="homepage-text-link"
            >
              {{ copy.tools.simulatorLink }}
            </router-link>
          </article>
        </div>
      </section>

      <section
        class="homepage-section"
        aria-labelledby="homepage-mission-title"
      >
        <h2 id="homepage-mission-title">
          {{ copy.mission.title }}
        </h2>
        <p>
          {{ copy.mission.body }}
        </p>
        <p>
          {{ copy.mission.audience }}
        </p>
        <h3 class="feature-title">
          {{ copy.mission.collabTitle }}
        </h3>
        <p>
          {{ copy.mission.collabBody }}
        </p>
        <p>
          <a
            class="homepage-text-link"
            href="mailto:fiscal-insights@outlook.com?subject=Educational%20collaboration"
          >{{ copy.mission.collabLink }}</a>
        </p>
        <p class="homepage-note">
          {{ copy.mission.independence }}
        </p>
      </section>

      <section
        class="homepage-section"
        aria-labelledby="homepage-method-title"
      >
        <h2 id="homepage-method-title">
          {{ copy.method.title }}
        </h2>
        <p class="homepage-lead">
          {{ copy.method.lead }}
        </p>
        <dl class="homepage-method">
          <div>
            <dt>{{ copy.method.officialTitle }}</dt>
            <dd>{{ copy.method.officialBody }}</dd>
          </div>
          <div>
            <dt>{{ copy.method.estimateTitle }}</dt>
            <dd>{{ copy.method.estimateBody }}</dd>
          </div>
          <div>
            <dt>{{ copy.method.simulationTitle }}</dt>
            <dd>{{ copy.method.simulationBody }}</dd>
          </div>
        </dl>
      </section>
    </main>

    <footer class="homepage-footer">
      <div class="homepage-footer__inner">
        <div>
          <p class="homepage-footer__brand">
            {{ copy.brand }}
          </p>
          <p>
            {{ copy.footer.tagline }}
          </p>
        </div>
        <nav :aria-label="copy.footer.tools">
          <p class="homepage-footer__label">
            {{ copy.footer.tools }}
          </p>
          <router-link to="/calculator">
            {{ copy.footer.tax }}
          </router-link>
          <router-link to="/simulator">
            {{ copy.footer.simulator }}
          </router-link>
          <router-link to="/how-it-works">
            {{ copy.footer.how }}
          </router-link>
        </nav>
        <nav :aria-label="copy.footer.contact">
          <a href="mailto:fiscal-insights@outlook.com">{{ copy.footer.contact }}</a>
          <router-link to="/terms-of-service">
            {{ copy.footer.terms }}
          </router-link>
        </nav>
        <p class="homepage-footer__copy">
          {{ copy.footer.copyright }}
        </p>
      </div>
    </footer>

    <div
      v-if="activeProfile"
      class="homepage-panel-backdrop"
      @click.self="closeProfile"
    >
      <div
        ref="panelRef"
        class="homepage-panel"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="panelTitleId"
        tabindex="-1"
        @keydown="onPanelKeydown"
      >
        <div class="homepage-panel__header">
          <h2
            :id="panelTitleId"
            class="homepage-panel__title"
          >
            {{ activeProfile.title }}
          </h2>
          <button
            type="button"
            class="homepage-panel__close"
            @click="closeProfile"
          >
            {{ copy.panel.close }}
          </button>
        </div>
        <section>
          <h3 class="feature-title">
            {{ copy.panel.everyday }}
          </h3>
          <p>
            {{ activeProfile.everyday }}
          </p>
        </section>
        <section>
          <h3 class="feature-title">
            {{ copy.panel.service }}
          </h3>
          <p>
            {{ activeProfile.service }}
          </p>
        </section>
        <section>
          <h3 class="feature-title">
            {{ copy.panel.institutions }}
          </h3>
          <p>
            {{ activeProfile.institutions }}
          </p>
        </section>
        <section>
          <h3 class="feature-title">
            {{ copy.panel.jurisdiction }}
          </h3>
          <p>
            {{ activeProfile.jurisdiction }}
          </p>
        </section>
        <section>
          <h3 class="feature-title">
            {{ copy.panel.funding }}
          </h3>
          <p>
            {{ activeProfile.funding }}
          </p>
        </section>
        <section>
          <h3 class="feature-title">
            {{ copy.panel.sources }}
          </h3>
          <ul>
            <li
              v-for="source in activeProfile.sources"
              :key="source.href"
            >
              <a
                :href="source.href"
                target="_blank"
                rel="noopener noreferrer"
              >{{ source.label }}</a>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watchEffect } from 'vue'
import { useI18n } from '@/i18n'
import FiIcon from '@/design-system/components/FiIcon.vue'
import { homepageCopy } from '@/domains/homepage/data/homepageCopy.js'
import PublicNavigation from '@/components/PublicNavigation.vue'
import { EDUCATIONAL_PROFILES, educationalProfile } from '@/domains/homepage/data/educationalProfiles.js'
import '@/assets/institutional-homepage.css'

const { t, locale, setLocale: applyLocale } = useI18n()
const locales = [
  { code: 'en', labelKey: 'home.language.english' },
  { code: 'fr', labelKey: 'home.language.french' },
]

const currentLocale = computed(() => locale.value)
const copy = computed(() => homepageCopy(locale.value))
const localizedProfiles = computed(() => EDUCATIONAL_PROFILES.map((profile) => educationalProfile(profile.id, locale.value)))
const logoUrl = computed(() => new URL('@/assets/fiscal-insights-logo.webp', import.meta.url).href)
const photoUrl = computed(() => new URL('@/assets/homepage/union-station-facade.jpg', import.meta.url).href)

const activeProfileId = ref('')
const panelRef = ref(null)
const mainRef = ref(null)
const lastTrigger = ref(null)
const panelTitleId = 'homepage-profile-title'
const activeProfile = computed(() => (activeProfileId.value ? educationalProfile(activeProfileId.value, locale.value) : null))

let restoreMetadata

const setLocale = (code) => {
  applyLocale(code)
}

const skipToMain = (event) => {
  event.preventDefault()
  const main = mainRef.value
  if (!main) return
  main.focus()
  main.scrollIntoView({ block: 'start' })
}

const openProfile = async (id, event) => {
  lastTrigger.value = event.currentTarget
  activeProfileId.value = id
  await nextTick()
  panelRef.value?.focus()
}

const closeProfile = async () => {
  activeProfileId.value = ''
  await nextTick()
  lastTrigger.value?.focus()
}

const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

const panelFocusableNodes = () => {
  if (!panelRef.value) return []
  return [...panelRef.value.querySelectorAll(focusableSelector)]
}

const onPanelKeydown = (event) => {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeProfile()
    return
  }
  if (event.key !== 'Tab' || !panelRef.value) return
  const nodes = panelFocusableNodes()
  if (!nodes.length) {
    event.preventDefault()
    panelRef.value.focus()
    return
  }
  const first = nodes[0]
  const last = nodes[nodes.length - 1]
  const active = document.activeElement
  const onPanel = active === panelRef.value
  if (event.shiftKey && (onPanel || active === first)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (onPanel || active === last)) {
    event.preventDefault()
    first.focus()
  }
}

const onDocumentFocusIn = (event) => {
  if (!activeProfileId.value || !panelRef.value) return
  if (panelRef.value.contains(event.target)) return
  const nodes = panelFocusableNodes()
  ;(nodes[0] || panelRef.value).focus()
}

onMounted(() => {
  document.addEventListener('focusin', onDocumentFocusIn)
  const originalTitle = document.title
  const originalLanguage = document.documentElement.lang
  const meta = [
    ['meta[name="description"]', 'description'],
    ['meta[property="og:title"]', 'title'],
    ['meta[property="og:description"]', 'description'],
    ['meta[name="twitter:title"]', 'title'],
    ['meta[name="twitter:description"]', 'description'],
  ].flatMap(([selector, key]) => {
    const node = document.querySelector(selector)
    return node ? [{ node, key, initial: node.content }] : []
  })
  const stop = watchEffect(() => {
    document.title = copy.value.meta.title
    document.documentElement.lang = `${locale.value}-CA`
    for (const { node, key } of meta) node.content = copy.value.meta[key]
  })
  restoreMetadata = () => {
    stop()
    document.removeEventListener('focusin', onDocumentFocusIn)
    document.title = originalTitle
    document.documentElement.lang = originalLanguage
    for (const { node, initial } of meta) node.content = initial
  }
})

onUnmounted(() => restoreMetadata?.())
</script>
