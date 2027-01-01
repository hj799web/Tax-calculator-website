<template>
  <div class="how-it-works-container fi-methodology">
    <a
      class="skip-link"
      href="#/how-it-works"
      @click.prevent="goToSection('methodology-main')"
    >{{ page.skip }}</a>
    <div class="content-wrapper">
      <p class="eyebrow">
        Fiscal Insights
      </p>
      <h1 class="main-title">
        {{ page.title }}
      </h1>

      <MainNavigation />
      <div
        class="language-switcher fi-lang"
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

      <nav
        class="toc"
        :aria-label="page.navLabel"
      >
        <h2>{{ page.tocTitle }}</h2>
        <ol>
          <li
            v-for="item in page.toc"
            :key="item.id"
          >
            <a
              href="#/how-it-works"
              @click.prevent="goToSection(item.id)"
            >{{ item.label }}</a>
          </li>
        </ol>
      </nav>

      <div
        id="methodology-main"
        class="section"
        tabindex="-1"
      >
        <p>{{ page.intro }}</p>
      </div>

      <section
        v-for="alias in page.aliases"
        :id="alias.id"
        :key="alias.id"
        class="anchor-alias"
        aria-hidden="true"
      />

      <section
        :id="page.sections.years.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.years.title }}</h2>
        <p
          v-for="paragraph in page.sections.years.paragraphs"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>
      </section>

      <section
        :id="page.sections.tax.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.tax.title }}</h2>
        <p
          v-for="paragraph in page.sections.tax.paragraphs"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>
      </section>

      <section
        :id="page.sections.process.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.process.title }}</h2>
        <p
          v-for="paragraph in page.sections.process.paragraphs"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>
        <ol>
          <li
            v-for="step in page.sections.process.steps"
            :key="step"
          >
            {{ step }}
          </li>
        </ol>
        <p>{{ page.sections.process.after }}</p>
      </section>

      <section
        :id="page.sections.income.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.income.title }}</h2>
        <ul>
          <li
            v-for="item in page.sections.income.items"
            :key="item"
          >
            {{ item }}
          </li>
        </ul>
      </section>

      <section
        :id="page.sections.quebec.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.quebec.title }}</h2>
        <p
          v-for="paragraph in page.sections.quebec.paragraphs"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>
        <p
          v-for="link in page.sections.quebec.links"
          :key="link.href"
        >
          <a
            class="fi-link"
            :href="link.href"
            target="_blank"
            rel="noopener noreferrer"
          >{{ link.text }}</a>
        </p>
      </section>

      <section
        :id="page.sections.simulator.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.simulator.title }}</h2>
        <p
          v-for="paragraph in page.sections.simulator.paragraphs"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>
      </section>

      <section
        :id="page.sections.debt.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.debt.title }}</h2>
        <p
          v-for="paragraph in page.sections.debt.paragraphs"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>
      </section>

      <section
        :id="page.sections.spending.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.spending.title }}</h2>
        <p
          v-for="paragraph in page.sections.spending.paragraphs"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>
      </section>

      <section
        :id="page.sections.limitations.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.limitations.title }}</h2>
        <ul>
          <li
            v-for="item in page.sections.limitations.items"
            :key="item"
          >
            {{ item }}
          </li>
        </ul>
      </section>

      <section
        :id="page.sections.sources.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.sources.title }}</h2>
        <p
          v-for="paragraph in page.sections.sources.paragraphs"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>
        <h3>{{ page.sections.sources.scopeTitle }}</h3>
        <ul>
          <li
            v-for="item in page.sections.sources.scope"
            :key="item"
          >
            {{ item }}
          </li>
        </ul>
        <div class="source-register">
          <article
            v-for="source in page.sources[currentLocale === 'fr' ? 'fr' : 'en']"
            :key="source.id"
            class="source-card"
          >
            <h3>{{ source.label }}</h3>
            <p>{{ source.detail }}</p>
            <ul>
              <li
                v-for="link in source.links"
                :key="link.href"
              >
                <a
                  class="fi-link"
                  :href="link.href"
                  target="_blank"
                  rel="noopener noreferrer"
                >{{ link.text }}</a>
              </li>
            </ul>
          </article>
        </div>
      </section>

      <section
        :id="page.sections.revisions.id"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.sections.revisions.title }}</h2>
        <ul>
          <li
            v-for="item in page.sections.revisions.items"
            :key="item"
          >
            {{ item }}
          </li>
        </ul>
      </section>

      <section
        id="faq"
        class="section"
        tabindex="-1"
      >
        <h2>{{ page.faqTitle }}</h2>
        <template
          v-for="item in page.faq"
          :key="item.q"
        >
          <h3>{{ item.q }}</h3>
          <p>{{ item.a }}</p>
        </template>
      </section>

      <div class="footer">
        <p>{{ page.updated }}</p>
        <p>
          {{ page.contact }}
          <a
            class="fi-link"
            href="mailto:fiscal-insights@outlook.com"
          >fiscal-insights@outlook.com</a>
        </p>
        <router-link
          to="/calculator"
          class="back-link fi-button"
        >
          {{ page.back }}
        </router-link>
      </div>
    </div>
  </div>
</template>

<script>
import MainNavigation from '@/components/MainNavigation.vue';
import { getMethodologyPage } from '@/content/methodologyPage.mjs';
import { useI18n } from '@/i18n';
import { computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';

export default {
  name: 'HowItWorksView',
  components: {
    MainNavigation,
  },
  setup() {
    const { t, locale, setLocale, locales } = useI18n();
    const route = useRoute();
    const currentLocale = locale;
    const page = computed(() => getMethodologyPage(locale.value));

    const syncDocument = () => {
      if (typeof document === 'undefined') return;
      document.title = page.value.documentTitle;
      document.documentElement.lang = page.value.htmlLang;
      const description = document.querySelector('meta[name="description"]');
      if (description) description.setAttribute('content', page.value.description);
    };

    watch(page, syncDocument, { immediate: true });

    const goToSection = (sectionId) => {
      const section = document.getElementById(sectionId);
      if (!section) return;
      const alias = page.value.aliases.find((item) => item.id === sectionId);
      const target = alias ? document.getElementById(alias.target) : section;
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (typeof target.focus === 'function') target.focus({ preventScroll: true });
    };

    onMounted(() => {
      const sectionId = typeof route.query.section === 'string' ? route.query.section : '';
      if (sectionId) goToSection(sectionId);
    });

    return { t, currentLocale, setLocale, locales, page, goToSection };
  },
};
</script>

<style scoped>
.how-it-works-container {
  max-width: 72rem;
  margin: 0 auto;
  padding: clamp(16px, 4vw, 40px);
  line-height: 1.6;
  color: var(--fi-midnight);
  background: var(--fi-ivory);
}

.skip-link {
  position: absolute;
  left: 1rem;
  top: -3rem;
  background: var(--fi-midnight);
  color: var(--fi-ivory);
  padding: 0.5rem 0.75rem;
  z-index: 2;
}

.skip-link:focus {
  top: 1rem;
}

.eyebrow {
  margin: 0 0 0.5rem;
  color: var(--fi-bronze-text);
  font-family: var(--fi-font-ui);
  font-size: var(--fi-text-sm);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.main-title {
  color: var(--fi-midnight);
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-3xl);
  font-weight: 400;
  letter-spacing: -0.015em;
  line-height: 1.25;
  margin-bottom: 10px;
}

.language-switcher {
  display: flex;
  justify-content: flex-start;
  margin: 0 0 1.25rem;
}

h2 {
  color: var(--fi-midnight);
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-2xl);
  font-weight: 400;
  letter-spacing: -0.015em;
  line-height: 1.25;
  margin-top: 0;
  margin-bottom: 15px;
  border-bottom: 1px solid var(--fi-stone);
  padding-bottom: 5px;
}

h3 {
  color: var(--fi-midnight);
  font-family: var(--fi-font-ui);
  font-size: var(--fi-text-lg);
  font-weight: 600;
  line-height: 1.4;
  margin-top: 25px;
}

p,
li {
  margin-bottom: 15px;
  color: var(--fi-midnight);
  max-width: 68ch;
}

ul,
ol {
  padding-left: 25px;
  margin-bottom: 20px;
}

.toc {
  background: var(--fi-surface);
  padding: 20px;
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  margin-top: 20px;
  margin-bottom: 30px;
}

.toc ol {
  margin-bottom: 0;
}

.toc a,
.fi-link,
.footer a {
  color: var(--fi-midnight);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.toc a:focus,
.fi-link:focus,
.footer a:focus,
.back-link:focus {
  outline: 2px solid var(--fi-focus);
  outline-offset: 2px;
}

.section {
  margin-bottom: 40px;
  background: var(--fi-surface);
  padding: 25px;
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
}

.section:focus {
  outline: 2px solid var(--fi-focus);
  outline-offset: 2px;
}

.anchor-alias {
  height: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.source-register {
  display: grid;
  gap: 1rem;
  margin-top: 1.5rem;
}

.source-card {
  border-top: 1px solid var(--fi-stone);
  padding-top: 1rem;
}

.source-card h3 {
  margin-top: 0;
}

.source-card p,
.source-card li {
  max-width: none;
}

.footer {
  margin-top: 60px;
  padding: 30px 0;
  border-top: 1px solid var(--fi-stone);
}

.back-link {
  display: inline-flex;
  margin-top: 20px;
}

@media (max-width: 768px) {
  .how-it-works-container {
    padding: 16px;
  }

  .section,
  .toc {
    padding: 16px;
  }

  .section {
    margin-bottom: 24px;
  }

  .main-title {
    font-size: var(--fi-text-2xl);
  }

  h2 {
    font-size: var(--fi-text-xl);
  }
}
</style>
