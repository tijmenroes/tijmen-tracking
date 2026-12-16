import { ref } from 'vue'
import { supabase } from '@/lib/supabase'
import type { ExerciseSet } from '@/types/fitness'

export function useExerciseSets() {
  const sets = ref<ExerciseSet[]>([])
  const previousSets = ref<ExerciseSet[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchSets(workoutExerciseId: number) {
    const { data, error: err } = await supabase
      .from('exercise_sets')
      .select('*')
      .eq('workout_exercise_id', workoutExerciseId)
      .order('set_number')
    if (err) {
      error.value = err.message
      return
    }
    sets.value = data ?? []
  }

  /**
   * Fetch sets from the most recent previous workout session that included this exercise.
   * Excludes the current workout (supports multiple sessions per day).
   */
  async function fetchPreviousSets(exerciseId: number, currentWorkoutId: number) {
    previousSets.value = []

    const { data: prevWe, error: weErr } = await supabase
      .from('workout_exercises')
      .select('id')
      .eq('exercise_id', exerciseId)
      .neq('workout_id', currentWorkoutId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (weErr) {
      error.value = weErr.message
      return
    }
    if (!prevWe) return

    const { data, error: err } = await supabase
      .from('exercise_sets')
      .select('*')
      .eq('workout_exercise_id', prevWe.id)
      .order('set_number')
    if (err) {
      error.value = err.message
      return
    }
    previousSets.value = data ?? []
  }

  async function addSet(
    workoutExerciseId: number,
    payload: {
      set_number: number
      weight_kg?: number | null
      reps?: number | null
      duration_seconds?: number | null
      distance_km?: number | null
    },
  ) {
    const { data, error: err } = await supabase
      .from('exercise_sets')
      .insert({ workout_exercise_id: workoutExerciseId, ...payload })
      .select()
      .single()
    if (err) {
      error.value = err.message
      return null
    }
    sets.value.push(data as ExerciseSet)
    return data as ExerciseSet
  }

  async function updateSet(
    id: number,
    payload: Partial<Pick<ExerciseSet, 'weight_kg' | 'reps' | 'duration_seconds' | 'distance_km'>>,
  ) {
    // Apply optimistically so local state (e.g. the prefill in handleAddSet)
    // reflects the edit immediately, rather than only after the round trip.
    const previous = sets.value.find((s) => s.id === id)
    replaceSet(id, (s) => ({ ...s, ...payload }))

    const { error: err } = await supabase
      .from('exercise_sets')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (err) {
      error.value = err.message
      // Undo only the fields this call wrote, and only if nothing newer replaced them.
      if (previous) {
        replaceSet(id, (s) => {
          const reverted = { ...s }
          for (const key of Object.keys(payload) as Array<keyof typeof payload>) {
            if (s[key] === payload[key]) reverted[key] = previous[key]
          }
          return reverted
        })
      }
    }
    // On success local state already holds the edit. Writing the server's row
    // back would re-render the card mid-typing (resetting the input you are in)
    // and overwrite edits made while this request was in flight.
  }

  function replaceSet(id: number, change: (s: ExerciseSet) => ExerciseSet) {
    const idx = sets.value.findIndex((s) => s.id === id)
    const current = sets.value[idx]
    if (current) sets.value[idx] = change(current)
  }

  async function deleteSet(id: number) {
    const { error: err } = await supabase.from('exercise_sets').delete().eq('id', id)
    if (err) {
      error.value = err.message
      return
    }
    sets.value = sets.value.filter((s) => s.id !== id)
    // Re-number remaining sets
    sets.value.forEach((s, i) => {
      s.set_number = i + 1
    })
  }

  /** Replace current sets with a copy of the previous session's sets. */
  async function applyPreviousSets(
    workoutExerciseId: number,
    source: ExerciseSet[] = previousSets.value,
  ) {
    if (!source.length) return

    // Delete by workout_exercise_id instead of by the ids we happen to know
    // locally: a set whose insert was still in flight when this ran is missing
    // from sets.value, and would otherwise survive as a phantom empty set.
    const { error: delErr } = await supabase
      .from('exercise_sets')
      .delete()
      .eq('workout_exercise_id', workoutExerciseId)
    if (delErr) {
      error.value = delErr.message
      return
    }
    sets.value = []

    const { data, error: err } = await supabase
      .from('exercise_sets')
      .insert(
        source.map((prev, i) => ({
          workout_exercise_id: workoutExerciseId,
          set_number: i + 1,
          weight_kg: prev.weight_kg,
          reps: prev.reps,
          duration_seconds: prev.duration_seconds,
          distance_km: prev.distance_km,
        })),
      )
      .select()
    if (err) {
      error.value = err.message
      return
    }
    sets.value = [...((data ?? []) as ExerciseSet[])].sort((a, b) => a.set_number - b.set_number)
  }

  return {
    sets,
    previousSets,
    loading,
    error,
    fetchSets,
    fetchPreviousSets,
    addSet,
    updateSet,
    deleteSet,
    applyPreviousSets,
  }
}
