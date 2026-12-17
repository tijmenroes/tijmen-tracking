<template>
  <div class="rest-timer" :class="{ 'rest-timer--done': finished }" role="timer">
    <button
      class="rest-timer__adjust"
      type="button"
      aria-label="30 seconden korter"
      @click="adjust(-ADJUST_STEP_SECONDS)"
    >
      −
    </button>
    <div class="rest-timer__body">
      <div
        class="rest-timer__track"
        role="progressbar"
        aria-label="Rusttijd"
        :aria-valuenow="Math.round(progress * 100)"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div class="rest-timer__fill" :style="{ width: `${progress * 100}%` }" />
      </div>
      <div class="rest-timer__meta">
        <span class="rest-timer__time">
          {{ finished ? 'Rust voorbij' : formatRestTime(remainingSeconds) }}
        </span>
        <button class="rest-timer__stop" type="button" aria-label="Timer stoppen" @click="stop">
          ×
        </button>
      </div>
    </div>
    <button
      class="rest-timer__adjust"
      type="button"
      aria-label="30 seconden langer"
      @click="adjust(ADJUST_STEP_SECONDS)"
    >
      +
    </button>
  </div>
</template>

<script setup lang="ts">
import { useRestTimer, formatRestTime, ADJUST_STEP_SECONDS } from '@/composables/useRestTimer'

const { remainingSeconds, progress, finished, stop, adjust } = useRestTimer()
</script>

<style scoped>
.rest-timer {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0 0 10px 24px;
}

.rest-timer__body {
  flex: 1;
  min-width: 0;
  padding-top: 11px;
}

.rest-timer__adjust {
  flex-shrink: 0;
  width: 36px;
  height: 28px;
  border: none;
  border-radius: 8px;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: 18px;
  font-weight: 600;
  line-height: 1;
  font-family: var(--font);
  cursor: pointer;
}

.rest-timer__track {
  height: 6px;
  border-radius: 3px;
  background: var(--color-primary-soft);
  overflow: hidden;
}

.rest-timer__fill {
  height: 100%;
  background: var(--color-primary);
  transition: width 1s linear;
}

.rest-timer__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
}

.rest-timer__time {
  font-size: 13px;
  font-weight: 700;
  color: var(--color-text-2);
  font-variant-numeric: tabular-nums;
}

.rest-timer--done .rest-timer__time {
  color: var(--color-primary);
}

.rest-timer__stop {
  background: none;
  border: none;
  font-size: 16px;
  line-height: 1;
  color: var(--color-text-3);
  cursor: pointer;
  padding: 2px 4px;
}
</style>
