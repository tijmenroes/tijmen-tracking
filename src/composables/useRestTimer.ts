import { computed, ref, watch } from 'vue'

export const DEFAULT_REST_SECONDS = 120
export const MIN_REST_SECONDS = 15
export const MAX_REST_SECONDS = 600
export const REST_STEP_SECONDS = 15
/** −/+ on a running timer, and the shortest it can be made. */
export const ADJUST_STEP_SECONDS = 30
export const MIN_ADJUSTED_SECONDS = 30

const ENABLED_KEY = 'restTimer.enabled'
const DURATION_KEY = 'restTimer.seconds'
/** The running timer, so it survives the app being reloaded or closed. */
const RUNNING_KEY = 'restTimer.running'

// Stored per device, like the theme: it applies at once, without a save button
// or a database column.
function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function persist(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Best-effort; ignore storage failures.
  }
}

function forget(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // Best-effort; ignore storage failures.
  }
}

export function clampRestSeconds(seconds: number): number {
  return Math.min(MAX_REST_SECONDS, Math.max(MIN_REST_SECONDS, Math.round(seconds)))
}

function readDuration(): number {
  const stored = Number(readStored(DURATION_KEY))
  return Number.isFinite(stored) && stored > 0 ? clampRestSeconds(stored) : DEFAULT_REST_SECONDS
}

/** "m:ss", e.g. 90 → "1:30". */
export function formatRestTime(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Where the timer shows: below a set, or at the bottom of a card (`setId` null). */
export interface RestTimerAnchor {
  workoutExerciseId: number
  setId: number | null
}

// Module-level singleton: one rest period at a time across the whole workout.
const enabled = ref(readStored(ENABLED_KEY) !== 'false')
const durationSeconds = ref(readDuration())

watch(enabled, (value) => persist(ENABLED_KEY, String(value)))
watch(durationSeconds, (value) => persist(DURATION_KEY, String(value)))

const anchor = ref<RestTimerAnchor | null>(null)
/** Length of the running timer, fixed at its start. */
const totalSeconds = ref(0)
const endsAt = ref(0)
const now = ref(0)
let interval: ReturnType<typeof setInterval> | null = null

function clearTicking() {
  if (interval !== null) {
    clearInterval(interval)
    interval = null
  }
}

// Counting down from an end time instead of from a tick count keeps the timer
// right when the phone sleeps or the app is in the background (timers paused).
function tick() {
  now.value = Date.now()
  if (now.value >= endsAt.value) {
    clearTicking()
    forget(RUNNING_KEY)
    navigator.vibrate?.([200, 100, 200])
  }
}

const remainingSeconds = computed(() =>
  anchor.value ? Math.max(0, Math.ceil((endsAt.value - now.value) / 1000)) : 0,
)

/** 0 → 1 as the rest period passes, in whole-second steps like the countdown. */
const progress = computed(() =>
  totalSeconds.value ? (totalSeconds.value - remainingSeconds.value) / totalSeconds.value : 0,
)

const finished = computed(() => anchor.value !== null && remainingSeconds.value === 0)

interface StoredTimer extends RestTimerAnchor {
  startedAt: number
  seconds: number
}

function run({ workoutExerciseId, setId, startedAt, seconds }: StoredTimer) {
  clearTicking()
  anchor.value = { workoutExerciseId, setId }
  totalSeconds.value = seconds
  endsAt.value = startedAt + seconds * 1000
  now.value = Date.now()
  interval = setInterval(tick, 1000)
}

function start(at: RestTimerAnchor) {
  if (!enabled.value) return
  const timer: StoredTimer = { ...at, startedAt: Date.now(), seconds: durationSeconds.value }
  persist(RUNNING_KEY, JSON.stringify(timer))
  run(timer)
}

function stop() {
  clearTicking()
  anchor.value = null
  forget(RUNNING_KEY)
}

/**
 * Make the running timer longer or shorter (0:30 to 10:00); the time already
 * rested keeps counting. More time on a finished timer runs it again from where
 * it stopped.
 */
function adjust(deltaSeconds: number) {
  const at = anchor.value
  if (!at) return
  const seconds = Math.min(
    MAX_REST_SECONDS,
    Math.max(MIN_ADJUSTED_SECONDS, totalSeconds.value + deltaSeconds),
  )
  const change = seconds - totalSeconds.value
  if (change === 0) return

  // A finished timer stopped counting, so extend it from now, not from its old end.
  const from = interval === null ? Date.now() : endsAt.value
  totalSeconds.value = seconds
  endsAt.value = from + change * 1000
  now.value = Date.now()

  if (endsAt.value > now.value) {
    persist(
      RUNNING_KEY,
      JSON.stringify({ ...at, startedAt: endsAt.value - seconds * 1000, seconds }),
    )
    if (interval === null) interval = setInterval(tick, 1000)
  } else if (interval !== null) {
    tick() // shortened below the time already rested: done now
  }
}

function readRunning(): StoredTimer | null {
  try {
    const t = JSON.parse(readStored(RUNNING_KEY) ?? 'null') as Partial<StoredTimer> | null
    const valid =
      typeof t?.workoutExerciseId === 'number' &&
      (typeof t.setId === 'number' || t.setId === null) &&
      typeof t.startedAt === 'number' &&
      typeof t.seconds === 'number'
    return valid ? (t as StoredTimer) : null
  } catch {
    return null
  }
}

// Fallback for a fresh load only (the app was closed, or the OS reloaded it):
// pick up a timer that is still running. In memory the timer is already live.
function restore() {
  const stored = readRunning()
  if (enabled.value && stored && stored.startedAt + stored.seconds * 1000 > Date.now()) {
    run(stored)
  } else {
    forget(RUNNING_KEY)
  }
}

restore()

function isAt(workoutExerciseId: number, setId: number | null): boolean {
  return anchor.value?.workoutExerciseId === workoutExerciseId && anchor.value.setId === setId
}

function setEnabled(value: boolean) {
  enabled.value = value
  if (!value) stop()
}

function setDurationSeconds(seconds: number) {
  durationSeconds.value = clampRestSeconds(seconds)
}

export function useRestTimer() {
  return {
    enabled,
    durationSeconds,
    anchor,
    remainingSeconds,
    progress,
    finished,
    start,
    stop,
    adjust,
    isAt,
    setEnabled,
    setDurationSeconds,
  }
}
