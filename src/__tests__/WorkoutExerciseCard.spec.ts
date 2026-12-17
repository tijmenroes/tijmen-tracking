import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import WorkoutExerciseCard from '@/components/WorkoutExerciseCard.vue'
import type { ExerciseSet, WorkoutExercise } from '@/types/fitness'
import { useRestTimer } from '@/composables/useRestTimer'

const mockDeleteEq = vi.fn<(col: string, val: number) => Promise<{ error: null }>>()
/** Single-row insert (the mount-time empty set). Resolved by the test. */
const mockInsertSingle = vi.fn()
/** Bulk insert (the previous-session prefill). */
const mockInsertSelect = vi.fn()
const calls: string[] = []
/** Rows as the database has them, so an update can answer with the full row. */
const rows = new Map<number, ExerciseSet>()
/** Set updates in call order, as [id, payload]. */
const updates: Array<[number, Record<string, unknown>]> = []
/** When set, update responses wait here until the test releases them. */
let heldUpdates: Array<() => void> | null = null

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({ eq: vi.fn(() => ({ order: vi.fn() })) })),
      delete: vi.fn(() => ({
        eq: (col: string, val: number) => {
          calls.push(`delete:${col}`)
          return mockDeleteEq(col, val)
        },
      })),
      update: vi.fn<(payload: Record<string, unknown>) => unknown>((payload) => ({
        eq: (_col: string, id: number) => ({
          select: () => ({
            single: () => {
              updates.push([id, payload])
              const row = { ...rows.get(id)!, ...payload }
              rows.set(id, row)
              const result = { data: { ...row }, error: null }
              if (!heldUpdates) return Promise.resolve(result)
              const held = heldUpdates
              return new Promise((resolve) => held.push(() => resolve(result)))
            },
          }),
        }),
      })),
      insert: vi.fn((payload: unknown) => {
        calls.push(Array.isArray(payload) ? 'insert:bulk' : 'insert:single')
        return {
          select: vi.fn(() => ({
            single: mockInsertSingle,
            then: (...args: unknown[]) =>
              (mockInsertSelect(payload) as Promise<unknown>).then(...(args as [never, never])),
          })),
        }
      }),
    })),
  },
}))

const workoutExercise: WorkoutExercise = {
  id: 20,
  workout_id: 7,
  exercise_id: 3,
  sort_order: 0,
  notes: null,
  pain_scale: null,
  created_at: 'x',
  exercise: {
    id: 3,
    name: 'Close Grip Seated Row',
    type: 'strength',
    notes: null,
    created_by: null,
    created_at: 'x',
  },
}

function set(partial: Partial<ExerciseSet>): ExerciseSet {
  return {
    id: 1,
    workout_exercise_id: 20,
    set_number: 1,
    weight_kg: null,
    reps: null,
    duration_seconds: null,
    distance_km: null,
    created_at: 'x',
    ...partial,
  }
}

describe('WorkoutExerciseCard set prefill', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    calls.length = 0
    mockDeleteEq.mockResolvedValue({ error: null })
  })

  it('does not leave a phantom empty set when the previous-session reference arrives mid-insert', async () => {
    // The mount-time empty set is still being inserted when previousSets lands.
    let resolveEmptySet!: (v: { data: ExerciseSet; error: null }) => void
    mockInsertSingle.mockReturnValue(
      new Promise((resolve) => {
        resolveEmptySet = resolve
      }),
    )
    mockInsertSelect.mockResolvedValue({
      data: [
        set({ id: 11, set_number: 1, weight_kg: 80, reps: 10 }),
        set({ id: 12, set_number: 2, weight_kg: 80, reps: 8 }),
      ],
      error: null,
    })

    const wrapper = mount(WorkoutExerciseCard, {
      props: {
        workoutExercise,
        initialSets: [],
        previousSets: [],
        onUpdateExtra: vi.fn(),
      },
    })
    await flushPromises()
    expect(calls).toEqual(['insert:single'])

    // Previous session arrives while that insert is still in flight.
    await wrapper.setProps({
      previousSets: [
        set({ id: 90, workout_exercise_id: 55, set_number: 1, weight_kg: 80, reps: 10 }),
        set({ id: 91, workout_exercise_id: 55, set_number: 2, weight_kg: 80, reps: 8 }),
      ],
    })
    await flushPromises()
    // The prefill waits for the pending insert instead of racing it.
    expect(calls).toEqual(['insert:single'])

    resolveEmptySet({ data: set({ id: 10, set_number: 1 }), error: null })
    await flushPromises()

    // Cleared by parent id, so the just-inserted empty set goes with it.
    expect(calls).toEqual(['insert:single', 'delete:workout_exercise_id', 'insert:bulk'])
    expect(mockDeleteEq).toHaveBeenCalledWith('workout_exercise_id', 20)

    const rows = wrapper.findAll('.we-card__set-row')
    expect(rows).toHaveLength(2)
    const values = wrapper
      .findAll('.we-card__input')
      .map((i) => (i.element as HTMLInputElement).value)
    expect(values).toEqual(['80', '10', '80', '8'])
  })
})

describe('WorkoutExerciseCard options menu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    calls.length = 0
  })

  function mountWithSets(initialSets: ExerciseSet[]) {
    return mount(WorkoutExerciseCard, {
      props: {
        workoutExercise,
        initialSets,
        previousSets: [],
        onUpdateExtra: vi.fn<() => Promise<void>>(),
      },
    })
  }

  async function chooseMenuItem(wrapper: ReturnType<typeof mountWithSets>, label: string) {
    await wrapper.find('.we-card__menu-btn').trigger('click')
    const item = wrapper.findAll('.we-card__menu-item').find((i) => i.text() === label)!
    await item.trigger('click')
  }

  it('emits replace straight away when nothing is logged yet', async () => {
    const wrapper = mountWithSets([set({ id: 10 })])
    await flushPromises()

    await chooseMenuItem(wrapper, 'Oefening vervangen')

    expect(wrapper.emitted('replace')).toEqual([[20]])
    expect(wrapper.find('.we-card__menu').exists()).toBe(false)
  })

  it('asks for confirmation before replacing an exercise with logged sets', async () => {
    const wrapper = mountWithSets([set({ id: 10, weight_kg: 80, reps: 10 })])
    await flushPromises()

    await chooseMenuItem(wrapper, 'Oefening vervangen')
    expect(wrapper.emitted('replace')).toBeUndefined()
    expect(wrapper.find('.modal__title').text()).toBe('Oefening vervangen')

    await wrapper.find('.confirm__btn--danger').trigger('click')
    expect(wrapper.emitted('replace')).toEqual([[20]])
    expect(wrapper.find('.modal').exists()).toBe(false)
  })

  it('emits remove from the menu', async () => {
    const wrapper = mountWithSets([set({ id: 10 })])
    await flushPromises()

    await chooseMenuItem(wrapper, 'Oefening verwijderen')

    expect(wrapper.emitted('remove')).toEqual([[20]])
    expect(wrapper.emitted('replace')).toBeUndefined()
  })

  it('closes the menu on an outside tap without doing anything', async () => {
    const wrapper = mountWithSets([set({ id: 10 })])
    await flushPromises()

    await wrapper.find('.we-card__menu-btn').trigger('click')
    await wrapper.find('.we-card__menu-backdrop').trigger('click')

    expect(wrapper.find('.we-card__menu').exists()).toBe(false)
    expect(wrapper.emitted('remove')).toBeUndefined()
    expect(wrapper.emitted('replace')).toBeUndefined()
  })
})

/** A set that also exists in the mocked database. */
function row(partial: Partial<ExerciseSet>): ExerciseSet {
  const r = set(partial)
  rows.set(r.id, r)
  return r
}

function inputValues(wrapper: VueWrapper) {
  return wrapper.findAll('.we-card__input').map((i) => (i.element as HTMLInputElement).value)
}

/** Inputs per row are [kg, reps]; `index` counts across all rows. */
async function changeInput(wrapper: VueWrapper, index: number, value: string) {
  const input = wrapper.findAll('.we-card__input')[index]!
  ;(input.element as HTMLInputElement).value = value
  await input.trigger('change')
  await flushPromises()
}

describe('WorkoutExerciseCard first-set weight', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updates.length = 0
    rows.clear()
    heldUpdates = null
  })

  async function mountWithSets(weights: number[], { carryFirstSetWeight = true } = {}) {
    const wrapper = mount(WorkoutExerciseCard, {
      props: {
        workoutExercise,
        initialSets: weights.map((weight_kg, i) =>
          row({ id: 11 + i, set_number: i + 1, weight_kg, reps: 10 }),
        ),
        previousSets: [],
        carryFirstSetWeight,
        onUpdateExtra: vi.fn<() => Promise<void>>(),
      },
    })
    await flushPromises()
    return wrapper
  }

  function weights(wrapper: VueWrapper) {
    return inputValues(wrapper).filter((_, i) => i % 2 === 0)
  }

  it('carries a new first-set weight over to the sets that had the same weight', async () => {
    const wrapper = await mountWithSets([50, 50, 50])

    await changeInput(wrapper, 0, '55')
    expect(updates).toEqual([
      [11, { weight_kg: 55 }],
      [12, { weight_kg: 55 }],
      [13, { weight_kg: 55 }],
    ])
    expect(inputValues(wrapper)).toEqual(['55', '10', '55', '10', '55', '10'])

    await changeInput(wrapper, 0, '57,5')
    expect(weights(wrapper)).toEqual(['57.5', '57.5', '57.5'])
  })

  it('leaves sets with a weight of their own alone', async () => {
    const pyramid = await mountWithSets([40, 45, 50])
    await changeInput(pyramid, 0, '42,5')
    expect(weights(pyramid)).toEqual(['42.5', '45', '50'])

    const dropSet = await mountWithSets([50, 50, 45])
    await changeInput(dropSet, 0, '55')
    expect(weights(dropSet)).toEqual(['55', '55', '45'])
  })

  it('only carries over from the first set', async () => {
    const wrapper = await mountWithSets([50, 50, 50])

    await changeInput(wrapper, 2, '55')

    expect(updates).toEqual([[12, { weight_kg: 55 }]])
    expect(weights(wrapper)).toEqual(['50', '55', '50'])
  })

  it('does not spread a cleared first-set weight', async () => {
    const wrapper = await mountWithSets([50, 50])

    await changeInput(wrapper, 0, '')

    expect(updates).toEqual([[11, { weight_kg: null }]])
    expect(weights(wrapper)).toEqual(['', '50'])
  })

  it('never rewrites the sets of a saved workout', async () => {
    const wrapper = await mountWithSets([50, 50, 50], { carryFirstSetWeight: false })

    await changeInput(wrapper, 0, '55')

    expect(updates).toEqual([[11, { weight_kg: 55 }]])
    expect(weights(wrapper)).toEqual(['55', '50', '50'])
  })

  it('keeps reps typed while the weight save is still in flight', async () => {
    const wrapper = await mountWithSets([50])
    heldUpdates = []

    // kg is committed; the user is already typing reps when the save answers.
    await changeInput(wrapper, 0, '55')
    const reps = wrapper.findAll('.we-card__input')[1]!.element as HTMLInputElement
    reps.value = '12'
    for (const release of heldUpdates.splice(0)) release()
    await flushPromises()
    expect(reps.value).toBe('12')

    // And committing reps before the weight save answers keeps both.
    await changeInput(wrapper, 0, '60')
    await changeInput(wrapper, 1, '8')
    for (const release of heldUpdates.splice(0)) release()
    await flushPromises()
    expect(inputValues(wrapper)).toEqual(['60', '8'])
  })
})

describe('WorkoutExerciseCard rest timer', () => {
  const timer = useRestTimer()

  beforeEach(() => {
    vi.clearAllMocks()
    updates.length = 0
    rows.clear()
    heldUpdates = null
    timer.setEnabled(true)
    timer.setDurationSeconds(120)
    timer.stop()
  })

  afterEach(() => {
    timer.stop()
    vi.useRealTimers()
  })

  async function mountCard({ restTimer = true } = {}) {
    const wrapper = mount(WorkoutExerciseCard, {
      props: {
        workoutExercise,
        initialSets: [
          row({ id: 11, set_number: 1, weight_kg: 50, reps: 10 }),
          row({ id: 12, set_number: 2, weight_kg: 50, reps: 10 }),
        ],
        previousSets: [],
        restTimer,
        onUpdateExtra: vi.fn<() => Promise<void>>(),
      },
    })
    await flushPromises()
    return wrapper
  }

  /** The element right after each set row: a timer bar or the next row. */
  function timerAfterRow(wrapper: VueWrapper, index: number) {
    const next = wrapper.findAll('.we-card__set-row')[index]!.element.nextElementSibling
    return next?.classList.contains('rest-timer') ? next : null
  }

  it('starts below the set that was just entered, not for prefilled sets', async () => {
    vi.useFakeTimers()
    const wrapper = await mountCard()
    expect(wrapper.find('.rest-timer').exists()).toBe(false)

    await changeInput(wrapper, 3, '8')

    expect(wrapper.findAll('.rest-timer')).toHaveLength(1)
    expect(timerAfterRow(wrapper, 1)).not.toBeNull()
    expect(wrapper.find('.rest-timer__time').text()).toBe('2:00')

    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(wrapper.find('.rest-timer__time').text()).toBe('1:59')

    // Entering the next set moves it there and starts over.
    await changeInput(wrapper, 0, '55')
    expect(timerAfterRow(wrapper, 0)).not.toBeNull()
    expect(timerAfterRow(wrapper, 1)).toBeNull()
    expect(wrapper.find('.rest-timer__time').text()).toBe('2:00')
  })

  it('does not start when a value is cleared', async () => {
    const wrapper = await mountCard()
    await changeInput(wrapper, 1, '')
    expect(wrapper.find('.rest-timer').exists()).toBe(false)
  })

  it('starts at the bottom of the card from its button, and stops with ×', async () => {
    const wrapper = await mountCard()

    await wrapper.find('.we-card__timer-btn').trigger('click')
    expect(wrapper.find('.we-card__card-timer').exists()).toBe(true)
    expect(timerAfterRow(wrapper, 1)).toBeNull()

    const [minus, plus] = wrapper.findAll('.rest-timer__adjust')
    await plus!.trigger('click')
    expect(wrapper.find('.rest-timer__time').text()).toBe('2:30')
    await minus!.trigger('click')
    await minus!.trigger('click')
    expect(wrapper.find('.rest-timer__time').text()).toBe('1:30')

    await wrapper.find('.rest-timer__stop').trigger('click')
    expect(wrapper.find('.rest-timer').exists()).toBe(false)
  })

  it('stays hidden when switched off in the profile', async () => {
    timer.setEnabled(false)
    const wrapper = await mountCard()

    await changeInput(wrapper, 1, '12')

    expect(wrapper.find('.we-card__timer-btn').exists()).toBe(false)
    expect(wrapper.find('.rest-timer').exists()).toBe(false)
  })

  it('is not offered for a saved workout', async () => {
    const wrapper = await mountCard({ restTimer: false })

    await changeInput(wrapper, 1, '12')

    expect(wrapper.find('.we-card__timer-btn').exists()).toBe(false)
    expect(wrapper.find('.rest-timer').exists()).toBe(false)
  })
})
