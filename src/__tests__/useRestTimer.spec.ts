import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

async function freshTimer() {
  vi.resetModules()
  const mod = await import('@/composables/useRestTimer')
  return { ...mod, timer: mod.useRestTimer() }
}

describe('useRestTimer', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('is on with two minutes by default', async () => {
    const { timer } = await freshTimer()
    expect(timer.enabled.value).toBe(true)
    expect(timer.durationSeconds.value).toBe(120)
  })

  it('remembers its settings on this device', async () => {
    const first = await freshTimer()
    first.timer.setEnabled(false)
    first.timer.setDurationSeconds(90)
    await Promise.resolve()

    const { timer } = await freshTimer()
    expect(timer.enabled.value).toBe(false)
    expect(timer.durationSeconds.value).toBe(90)
  })

  it('keeps the duration between 15 seconds and 10 minutes', async () => {
    const { timer } = await freshTimer()
    timer.setDurationSeconds(0)
    expect(timer.durationSeconds.value).toBe(15)
    timer.setDurationSeconds(3600)
    expect(timer.durationSeconds.value).toBe(600)
  })

  it('counts down every second and stays at its anchor when done', async () => {
    const { timer } = await freshTimer()
    timer.setDurationSeconds(30)
    timer.start({ workoutExerciseId: 20, setId: 11 })

    expect(timer.isAt(20, 11)).toBe(true)
    expect(timer.isAt(20, null)).toBe(false)
    expect(timer.remainingSeconds.value).toBe(30)
    expect(timer.progress.value).toBe(0)

    vi.advanceTimersByTime(1000)
    expect(timer.remainingSeconds.value).toBe(29)

    vi.advanceTimersByTime(14_000)
    expect(timer.remainingSeconds.value).toBe(15)
    expect(timer.progress.value).toBe(0.5)

    vi.advanceTimersByTime(15_000)
    expect(timer.remainingSeconds.value).toBe(0)
    expect(timer.finished.value).toBe(true)
    expect(timer.isAt(20, 11)).toBe(true)
    // Ticking has stopped; the only timers left were jsdom's storage events.
    vi.advanceTimersByTime(1000)
    expect(vi.getTimerCount()).toBe(0)
    expect(timer.finished.value).toBe(true)
  })

  it('starts over at the new anchor', async () => {
    const { timer } = await freshTimer()
    timer.start({ workoutExerciseId: 20, setId: 11 })
    vi.advanceTimersByTime(50_000)

    timer.start({ workoutExerciseId: 20, setId: 12 })

    expect(timer.isAt(20, 11)).toBe(false)
    expect(timer.remainingSeconds.value).toBe(120)
    vi.advanceTimersByTime(0) // jsdom queues a storage event per localStorage write
    expect(vi.getTimerCount()).toBe(1)
  })

  it('does not start when switched off, and switching off stops it', async () => {
    const { timer } = await freshTimer()
    timer.start({ workoutExerciseId: 20, setId: 11 })
    timer.setEnabled(false)
    expect(timer.anchor.value).toBeNull()

    timer.start({ workoutExerciseId: 20, setId: 11 })
    expect(timer.anchor.value).toBeNull()
  })

  it('formats as m:ss', async () => {
    const { formatRestTime } = await freshTimer()
    expect(formatRestTime(120)).toBe('2:00')
    expect(formatRestTime(75)).toBe('1:15')
    expect(formatRestTime(9)).toBe('0:09')
  })

  it('picks a running timer back up after the app reloads', async () => {
    const before = await freshTimer()
    before.timer.start({ workoutExerciseId: 20, setId: 11 })
    vi.advanceTimersByTime(30_000)

    const { timer } = await freshTimer()

    expect(timer.isAt(20, 11)).toBe(true)
    expect(timer.remainingSeconds.value).toBe(90)
    expect(timer.progress.value).toBe(0.25)
    vi.advanceTimersByTime(1000)
    expect(timer.remainingSeconds.value).toBe(89)
  })

  it('keeps it even when the duration setting changed in between', async () => {
    const before = await freshTimer()
    before.timer.start({ workoutExerciseId: 20, setId: null })
    before.timer.setDurationSeconds(60)
    vi.advanceTimersByTime(70_000)

    const { timer } = await freshTimer()

    expect(timer.isAt(20, null)).toBe(true)
    expect(timer.remainingSeconds.value).toBe(50)
  })

  it('does not bring back a timer that ran out, was stopped, or is switched off', async () => {
    const ranOut = await freshTimer()
    ranOut.timer.start({ workoutExerciseId: 20, setId: 11 })
    vi.advanceTimersByTime(120_000)
    expect(localStorage.getItem('restTimer.running')).toBeNull()
    expect((await freshTimer()).timer.anchor.value).toBeNull()

    const stopped = await freshTimer()
    stopped.timer.start({ workoutExerciseId: 20, setId: 11 })
    stopped.timer.stop()
    expect((await freshTimer()).timer.anchor.value).toBeNull()

    const off = await freshTimer()
    off.timer.start({ workoutExerciseId: 20, setId: 11 })
    localStorage.setItem('restTimer.enabled', 'false')
    expect((await freshTimer()).timer.anchor.value).toBeNull()
    expect(localStorage.getItem('restTimer.running')).toBeNull()
  })

  it('ignores a damaged stored timer', async () => {
    localStorage.setItem('restTimer.running', '{"workoutExerciseId":"x"')
    const { timer } = await freshTimer()
    expect(timer.anchor.value).toBeNull()
  })
})
