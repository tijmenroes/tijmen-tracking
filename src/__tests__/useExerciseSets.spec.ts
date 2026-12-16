import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useExerciseSets } from '@/composables/useExerciseSets'
import { supabase } from '@/lib/supabase'

const mockSetsEqOrder = vi.fn()
const mockPrevWeMaybeSingle = vi.fn()

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn((table: string) => {
      if (table === 'exercise_sets') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({ order: mockSetsEqOrder })),
          })),
        }
      }
      if (table === 'workout_exercises') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              neq: vi.fn(() => ({
                order: vi.fn(() => ({
                  limit: vi.fn(() => ({ maybeSingle: mockPrevWeMaybeSingle })),
                })),
              })),
            })),
          })),
        }
      }
      return {}
    }),
  },
}))

describe('useExerciseSets.fetchPreviousSets', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads sets from the most recent other workout session for this exercise', async () => {
    mockPrevWeMaybeSingle.mockResolvedValue({ data: { id: 55 }, error: null })
    mockSetsEqOrder.mockResolvedValue({
      data: [
        {
          id: 1,
          workout_exercise_id: 55,
          set_number: 1,
          weight_kg: 20,
          reps: 8,
          duration_seconds: null,
          distance_km: null,
          created_at: 'x',
        },
      ],
      error: null,
    })

    const { previousSets, fetchPreviousSets } = useExerciseSets()
    await fetchPreviousSets(3, 11)

    expect(previousSets.value).toHaveLength(1)
    expect(previousSets.value[0]?.weight_kg).toBe(20)
  })

  it('returns empty when there is no previous session', async () => {
    mockPrevWeMaybeSingle.mockResolvedValue({ data: null, error: null })

    const { previousSets, fetchPreviousSets } = useExerciseSets()
    await fetchPreviousSets(3, 11)

    expect(previousSets.value).toEqual([])
  })

  it('applyPreviousSets replaces current sets with previous values', async () => {
    const mockDeleteEq = vi.fn().mockResolvedValue({ error: null })
    const mockInsertSelect = vi.fn().mockResolvedValue({
      data: [
        {
          id: 10,
          workout_exercise_id: 99,
          set_number: 1,
          weight_kg: 80,
          reps: 10,
          duration_seconds: null,
          distance_km: null,
          created_at: 'x',
        },
        {
          id: 11,
          workout_exercise_id: 99,
          set_number: 2,
          weight_kg: 80,
          reps: 8,
          duration_seconds: null,
          distance_km: null,
          created_at: 'x',
        },
      ],
      error: null,
    })

    vi.mocked(supabase.from).mockImplementation((table: string) => {
      if (table === 'exercise_sets') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({ order: mockSetsEqOrder })),
          })),
          delete: vi.fn(() => ({ eq: mockDeleteEq })),
          insert: vi.fn(() => ({ select: mockInsertSelect })),
        } as never
      }
      if (table === 'workout_exercises') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              neq: vi.fn(() => ({
                order: vi.fn(() => ({
                  limit: vi.fn(() => ({ maybeSingle: mockPrevWeMaybeSingle })),
                })),
              })),
            })),
          })),
        } as never
      }
      return {} as never
    })

    mockPrevWeMaybeSingle.mockResolvedValue({ data: { id: 55 }, error: null })
    mockSetsEqOrder.mockResolvedValue({
      data: [
        {
          id: 1,
          workout_exercise_id: 99,
          set_number: 1,
          weight_kg: null,
          reps: null,
          duration_seconds: null,
          distance_km: null,
          created_at: 'x',
        },
      ],
      error: null,
    })

    const { previousSets, sets, fetchPreviousSets, fetchSets, applyPreviousSets } =
      useExerciseSets()
    await fetchSets(99)
    await fetchPreviousSets(3, 11)
    previousSets.value = [
      {
        id: 100,
        workout_exercise_id: 55,
        set_number: 1,
        weight_kg: 80,
        reps: 10,
        duration_seconds: null,
        distance_km: null,
        created_at: 'x',
      },
      {
        id: 101,
        workout_exercise_id: 55,
        set_number: 2,
        weight_kg: 80,
        reps: 8,
        duration_seconds: null,
        distance_km: null,
        created_at: 'x',
      },
    ]

    await applyPreviousSets(99)

    // Deletes by parent id, so a set whose insert was still in flight goes too.
    expect(mockDeleteEq).toHaveBeenCalledWith('workout_exercise_id', 99)
    expect(sets.value).toHaveLength(2)
    expect(sets.value[0]?.weight_kg).toBe(80)
    expect(sets.value[0]?.reps).toBe(10)
    expect(sets.value[1]?.reps).toBe(8)
  })

  it('applyPreviousSets renumbers last-session sets from 1', async () => {
    const mockDeleteEq = vi.fn().mockResolvedValue({ error: null })
    const mockInsert = vi.fn((payload: Array<{ set_number: number; reps: number | null }>) => ({
      select: vi.fn().mockResolvedValue({
        data: payload.map((row, i) => ({
          id: i + 21,
          workout_exercise_id: 99,
          set_number: row.set_number,
          weight_kg: 90,
          reps: row.reps,
          duration_seconds: null,
          distance_km: null,
          created_at: 'x',
        })),
        error: null,
      }),
    }))

    vi.mocked(supabase.from).mockImplementation((table: string) => {
      if (table === 'exercise_sets') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({ order: mockSetsEqOrder })),
          })),
          delete: vi.fn(() => ({ eq: mockDeleteEq })),
          insert: mockInsert,
        } as never
      }
      return {} as never
    })

    const { sets, applyPreviousSets } = useExerciseSets()
    sets.value = [
      {
        id: 1,
        workout_exercise_id: 99,
        set_number: 1,
        weight_kg: null,
        reps: null,
        duration_seconds: null,
        distance_km: null,
        created_at: 'x',
      },
    ]

    await applyPreviousSets(99, [
      {
        id: 100,
        workout_exercise_id: 55,
        set_number: 3,
        weight_kg: 90,
        reps: 5,
        duration_seconds: null,
        distance_km: null,
        created_at: 'x',
      },
      {
        id: 101,
        workout_exercise_id: 55,
        set_number: 4,
        weight_kg: 90,
        reps: 4,
        duration_seconds: null,
        distance_km: null,
        created_at: 'x',
      },
    ])

    // One bulk insert, renumbered from 1.
    expect(mockInsert).toHaveBeenCalledTimes(1)
    expect(mockInsert.mock.calls[0]?.[0]).toEqual([
      expect.objectContaining({ set_number: 1, weight_kg: 90, reps: 5 }),
      expect.objectContaining({ set_number: 2, weight_kg: 90, reps: 4 }),
    ])
    expect(sets.value.map((s) => s.set_number)).toEqual([1, 2])
  })

  it('updateSet applies the edit to local state immediately, before the network round trip resolves', async () => {
    let resolveUpdate!: (v: { data: unknown; error: null }) => void
    const updatePromise = new Promise<{ data: unknown; error: null }>((resolve) => {
      resolveUpdate = resolve
    })
    const mockUpdateSingle = vi.fn(() => updatePromise)

    vi.mocked(supabase.from).mockImplementation((table: string) => {
      if (table === 'exercise_sets') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({ order: mockSetsEqOrder })),
          })),
          update: vi.fn(() => ({
            eq: vi.fn(() => ({ select: vi.fn(() => ({ single: mockUpdateSingle })) })),
          })),
        } as never
      }
      return {} as never
    })

    mockSetsEqOrder.mockResolvedValue({
      data: [
        {
          id: 1,
          workout_exercise_id: 99,
          set_number: 1,
          weight_kg: 20,
          reps: 8,
          duration_seconds: null,
          distance_km: null,
          created_at: 'x',
        },
      ],
      error: null,
    })

    const { sets, fetchSets, updateSet } = useExerciseSets()
    await fetchSets(99)

    const update = updateSet(1, { weight_kg: 25 })

    // Reflected synchronously — this is what lets handleAddSet's prefill
    // read the just-typed value even if the user clicks "add set" right away.
    expect(sets.value[0]?.weight_kg).toBe(25)

    resolveUpdate({
      data: {
        id: 1,
        workout_exercise_id: 99,
        set_number: 1,
        weight_kg: 25,
        reps: 8,
        duration_seconds: null,
        distance_km: null,
        created_at: 'x',
      },
      error: null,
    })
    await update

    expect(sets.value[0]?.weight_kg).toBe(25)
  })

  it('updateSet rolls back only its own fields when the save fails', async () => {
    const results: Array<(v: { data: unknown; error: { message: string } | null }) => void> = []
    const mockUpdateSingle = vi.fn(() => new Promise((resolve) => results.push(resolve)))

    vi.mocked(supabase.from).mockImplementation((table: string) => {
      if (table === 'exercise_sets') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({ order: mockSetsEqOrder })),
          })),
          update: vi.fn(() => ({
            eq: vi.fn(() => ({ select: vi.fn(() => ({ single: mockUpdateSingle })) })),
          })),
        } as never
      }
      return {} as never
    })

    mockSetsEqOrder.mockResolvedValue({
      data: [
        {
          id: 1,
          workout_exercise_id: 99,
          set_number: 1,
          weight_kg: 20,
          reps: 8,
          duration_seconds: null,
          distance_km: null,
          created_at: 'x',
        },
      ],
      error: null,
    })

    const { sets, error, fetchSets, updateSet } = useExerciseSets()
    await fetchSets(99)

    const weight = updateSet(1, { weight_kg: 25 })
    const reps = updateSet(1, { reps: 10 })

    results[1]!({ data: { id: 1, weight_kg: 25, reps: 10 }, error: null })
    await reps
    results[0]!({ data: null, error: { message: 'offline' } })
    await weight

    expect(error.value).toBe('offline')
    expect(sets.value[0]?.weight_kg).toBe(20)
    expect(sets.value[0]?.reps).toBe(10)
  })
})
