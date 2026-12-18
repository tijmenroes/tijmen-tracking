<template>
  <div class="wrapped" :class="`wrapped--tone-${index % 4}`" @click="onStageClick">
    <CelebrationBackground v-if="showConfetti" tier="milestone" />

    <div class="wrapped__top">
      <div
        class="wrapped__progress"
        role="progressbar"
        aria-label="Voortgang"
        :aria-valuemin="1"
        :aria-valuemax="Math.max(slides.length, 1)"
        :aria-valuenow="index + 1"
      >
        <span
          v-for="(s, i) in slides"
          :key="s.key"
          class="wrapped__segment"
          :class="{ 'wrapped__segment--done': i <= index }"
        />
      </div>
      <button class="wrapped__close" type="button" aria-label="Sluiten" @click.stop="close">×</button>
    </div>

    <p v-if="loading" class="wrapped__status">Je jaar wordt ingepakt…</p>

    <section v-else-if="slide" :key="slide.key" class="wrapped__slide" aria-live="polite">
      <div class="wrapped__emoji" aria-hidden="true">{{ slide.emoji }}</div>
      <p class="wrapped__kicker">{{ slide.kicker }}</p>
      <h1 class="wrapped__headline">{{ slide.headline }}</h1>
      <p v-if="slide.sub" class="wrapped__sub">{{ slide.sub }}</p>

      <ul v-if="slide.rows?.length" class="wrapped__rows">
        <li
          v-for="(row, i) in slide.rows"
          :key="row.label"
          class="wrapped__row"
          :style="{ animationDelay: `${0.2 + i * 0.07}s` }"
        >
          <span class="wrapped__row-main">
            <span class="wrapped__row-label">{{ row.label }}</span>
            <span v-if="row.detail" class="wrapped__row-detail">{{ row.detail }}</span>
          </span>
          <span v-if="row.value" class="wrapped__row-value">{{ row.value }}</span>
        </li>
      </ul>
    </section>

    <div v-if="slide" class="wrapped__nav">
      <button
        type="button"
        class="wrapped__nav-btn wrapped__nav-btn--ghost"
        :disabled="index === 0"
        @click.stop="previous"
      >
        ‹ Vorige
      </button>
      <button v-if="isLast" type="button" class="wrapped__nav-btn" @click.stop="close">Sluiten</button>
      <button v-else type="button" class="wrapped__nav-btn" @click.stop="next">Volgende ›</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import CelebrationBackground from '@/components/CelebrationBackground.vue'
import { useWrappedStore } from '@/stores/wrapped'
import { wrappedYear } from '@/utils/wrapped'

const router = useRouter()
const wrappedStore = useWrappedStore()
const { story, loading } = storeToRefs(wrappedStore)

const index = ref(0)
const slides = computed(() => story.value?.slides ?? [])
const slide = computed(() => slides.value[index.value] ?? null)
const isLast = computed(() => index.value >= slides.value.length - 1)
// Confetti as the reward for reaching the end of the story.
const showConfetti = computed(() => isLast.value && slides.value.length > 1)

function next() {
  if (!isLast.value) index.value++
}

function previous() {
  if (index.value > 0) index.value--
}

function close() {
  router.push('/')
}

/** Story-style: tap the left third to go back, anywhere else to go on. */
function onStageClick(event: MouseEvent) {
  if (!slide.value) return
  if (event.clientX < window.innerWidth / 3) previous()
  else next()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowRight') next()
  else if (event.key === 'ArrowLeft') previous()
  else if (event.key === 'Escape') close()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  // The route guard has normally loaded the story already; this is a no-op then.
  wrappedStore.load(wrappedYear(new Date()))
})

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
/* Like the celebration screen, Wrapped opts out of the theme tokens and
   hardcodes its own festive palette. Each slide shifts the glow colour. */
.wrapped {
  --glow: 124 58 237;
  position: fixed;
  inset: 0;
  z-index: 100;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: calc(16px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom));
  background:
    radial-gradient(120% 70% at 50% 0%, rgb(var(--glow) / 0.6) 0%, rgb(var(--glow) / 0) 62%),
    linear-gradient(180deg, #2a1458 0%, #1a0d38 100%);
  color: #fff;
  font-family: var(--font);
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.wrapped--tone-1 {
  --glow: 219 39 119;
}

.wrapped--tone-2 {
  --glow: 37 99 235;
}

.wrapped--tone-3 {
  --glow: 217 119 6;
}

.wrapped__top {
  width: 100%;
  max-width: 440px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.wrapped__progress {
  flex: 1;
  display: flex;
  gap: 4px;
}

.wrapped__segment {
  flex: 1;
  height: 3px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.22);
  transition: background-color 200ms;
}

.wrapped__segment--done {
  background: #fff;
}

.wrapped__close {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 26px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font);
}

.wrapped__status {
  margin: 40vh 0 0;
  font-size: 15px;
  color: rgba(255, 255, 255, 0.7);
}

.wrapped__slide {
  flex: 1;
  width: 100%;
  max-width: 440px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 0;
  text-align: center;
}

.wrapped__emoji {
  font-size: 56px;
  line-height: 1;
  animation: pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

.wrapped__kicker {
  margin: 20px 0 0;
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.65);
  animation: rise 0.45s ease 0.05s both;
}

.wrapped__headline {
  margin: 6px 0 0;
  font-size: 44px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.05;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
  animation: rise 0.45s ease 0.1s both;
}

.wrapped__sub {
  margin: 12px 0 0;
  max-width: 34ch;
  font-size: 16px;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.8);
  animation: rise 0.45s ease 0.16s both;
}

.wrapped__rows {
  width: 100%;
  margin: 28px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
}

.wrapped__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.1);
  animation: rise 0.4s ease both;
}

.wrapped__row-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.wrapped__row-label {
  font-size: 15px;
  font-weight: 600;
}

.wrapped__row-detail {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.wrapped__row-value {
  flex-shrink: 0;
  font-size: 15px;
  font-weight: 800;
  color: #f5c542;
  font-variant-numeric: tabular-nums;
}

.wrapped__nav {
  width: 100%;
  max-width: 440px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.wrapped__nav-btn {
  height: 48px;
  border: none;
  border-radius: 14px;
  background: #fff;
  color: #2a1458;
  font-size: 15px;
  font-weight: 700;
  font-family: var(--font);
  cursor: pointer;
}

.wrapped__nav-btn--ghost {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.wrapped__nav-btn:disabled {
  opacity: 0.35;
  cursor: default;
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pop {
  from {
    opacity: 0;
    transform: scale(0.4);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .wrapped__emoji,
  .wrapped__kicker,
  .wrapped__headline,
  .wrapped__sub,
  .wrapped__row {
    animation: none;
  }
}
</style>
