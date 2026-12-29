<template>
  <teleport to="body">
    <div
      v-if="isMobile && open !== 'none'"
      class="fi-dialog"
    >
      <div
        class="scrim"
        @click="close"
      />
      <section
        class="sheet fi-dialog-panel"
        role="dialog"
        aria-modal="true"
        :aria-label="t('mobileBottomSheet.ariaLabel', 'Budget changes')"
      >
        <header class="sheet-header">
          <div class="title">
            <span
              class="material-icons"
              aria-hidden="true"
            >history</span>
            {{ t('mobileBottomSheet.title', 'Budget Changes') }}
          </div>
          <button
            class="close fi-button fi-button--icon fi-button--ghost"
            :aria-label="t('mobileBottomSheet.closeAria', 'Close')"
            @click="close"
          >
            <span
              class="material-icons"
              aria-hidden="true"
            >close</span>
          </button>
        </header>
        <div class="body">
          <div class="panel">
            <BudgetChangesBanner :max-recent-changes="10" />
          </div>
        </div>
      </section>
    </div>
  </teleport>
</template>

<script setup>
import { useMobileDock } from '@/composables/useMobileDock'
import BudgetChangesBanner from '@/domains/budget/components/BudgetChangesBanner.vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const { isMobile, open, close } = useMobileDock()
</script>

<style scoped>
.scrim { position: fixed; inset: 0; background: rgba(0,0,0,0.35); z-index: 1999; }
.sheet {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 2000;
  max-height: min(82vh, calc(100dvh - 16px));
  display: grid;
  grid-template-rows: auto 1fr;
  overflow: visible;
}
.sheet-header { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--fi-stone); }
.title { display: inline-flex; align-items: center; gap: 6px; font-family: var(--fi-font-ui); font-weight: 600; color: var(--fi-midnight); min-width: 0; }
.close { margin-left: auto; min-width: 44px; min-height: 44px; }
.body { min-height: 0; overflow: auto; padding: 8px 12px calc(env(safe-area-inset-bottom) + 12px); }
.panel { height: 100%; }

/* Make banner render inline inside the sheet */
:deep(.budget-changes-banner) { position: static; top: auto; left: auto; right: auto; bottom: auto; transform: none; width: 100%; max-height: none; box-shadow: none; border: none; }
:deep(.budget-changes-banner .banner-content) { max-height: none; }
</style>
