<template>
  <button v-if="visible" type="button" class="wrapped-banner" @click="router.push('/wrapped')">
    <span class="wrapped-banner__icon" aria-hidden="true">🎁</span>
    <span class="wrapped-banner__text">
      <span class="wrapped-banner__title">Jouw {{ year }} Wrapped</span>
      <span class="wrapped-banner__sub">Je jaar in de gym, in cijfers</span>
    </span>
    <span class="wrapped-banner__chevron" aria-hidden="true">›</span>
  </button>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useWrappedStore } from '@/stores/wrapped'
import { wrappedYear } from '@/utils/wrapped'

const router = useRouter()
const wrappedStore = useWrappedStore()

const now = new Date()
const year = wrappedYear(now)
const visible = computed(() => wrappedStore.isVisible(now))

onMounted(() => wrappedStore.load(year))
</script>

<style scoped>
/* Festive on purpose: like the celebration screen, this keeps its own palette
   in both themes so it stands out from the regular cards. */
.wrapped-banner {
  width: calc(100% - 32px);
  margin: 24px 16px 0;
  display: flex;
  align-items: center;
  gap: 14px;
  border: none;
  border-radius: var(--radius-card);
  padding: 16px 20px;
  background:
    radial-gradient(120% 140% at 0% 0%, rgba(245, 197, 66, 0.45) 0%, rgba(245, 197, 66, 0) 55%),
    linear-gradient(135deg, #7c3aed 0%, #2a1458 100%);
  box-shadow: var(--shadow-fab);
  color: #fff;
  cursor: pointer;
  text-align: left;
  font-family: var(--font);
}

.wrapped-banner__icon {
  font-size: 28px;
  line-height: 1;
}

.wrapped-banner__text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.wrapped-banner__title {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.01em;
}

.wrapped-banner__sub {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.78);
}

.wrapped-banner__chevron {
  font-size: 22px;
  line-height: 1;
  color: rgba(255, 255, 255, 0.7);
}
</style>
