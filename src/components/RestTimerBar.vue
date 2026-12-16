<template>
  <div class="rest-timer" :class="{ 'rest-timer--done': finished }" role="timer">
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
</template>

<script setup lang="ts">
import { useRestTimer, formatRestTime } from '@/composables/useRestTimer'

const { remainingSeconds, progress, finished, stop } = useRestTimer()
</script>

<style scoped>
.rest-timer {
  margin: 0 0 10px 24px;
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
