<template>
  <div class="workout">
    <div class="workout__header">
      <button class="workout__back" @click="router.back()">‹</button>
      <div class="workout__header-text">
        <div class="workout__supra">Fitness tracker</div>
        <h1 class="workout__title">{{ workout?.name || 'Workout' }}</h1>
        <div class="workout__date">{{ formattedDate }}</div>
      </div>
      <button
        v-if="workout"
        class="workout__settings-btn"
        type="button"
        title="Workout aanpassen"
        @click="showEditModal = true"
      >
        ⚙
      </button>
    </div>

    <div v-if="loading" class="workout__loading">Laden…</div>
    <div v-else-if="error" class="workout__error">{{ error }}</div>

    <div v-else class="workout__content">
      <div v-if="workoutExercises.length === 0" class="workout__empty">
        Geen oefeningen nog. Voeg er een toe!
      </div>

      <!-- Reorder mode: cards stay mounted (v-show) so nothing in them resets. -->
      <div v-show="!reordering" class="workout__exercises">
        <WorkoutExerciseCard
          v-for="we in visibleExercises"
          :key="we.id"
          :workout-exercise="we"
          :template-note="templateNotes.get(we.exercise_id) ?? null"
          :initial-sets="workoutExerciseSets.get(we.id) ?? []"
          :previous-sets="previousSetsByExercise.get(we.exercise_id) ?? []"
          :best-set="bestSetByExercise.get(we.exercise_id) ?? null"
          :carry-first-set-weight="workout?.status === 'active'"
          :rest-timer="workout?.status === 'active'"
          :on-update-extra="updateWorkoutExercise"
          @remove="handleRemoveExercise"
          @replace="startReplacing"
          @logged-sets-change="(hasLogged) => onLoggedSetsChange(we.id, hasLogged)"
          @detail="router.push(`/exercises/${we.exercise_id}/detail`)"
          @reorder="startReordering"
        />
      </div>

      <div v-if="reordering" class="workout__reorder">
        <div class="workout__reorder-bar">
          <span class="workout__reorder-hint">Sleep om de volgorde te wijzigen</span>
          <button class="workout__reorder-done" type="button" @click="reordering = false">
            <span class="workout__reorder-check" aria-hidden="true">✓</span>
            Klaar
          </button>
        </div>
        <ul ref="reorderListRef" class="workout__reorder-list card">
          <li
            v-for="(we, idx) in workoutExercises"
            :key="we.id"
            class="workout__reorder-item"
            :class="{
              'workout__reorder-item--dragging': drag.isDragging(idx),
              'workout__reorder-item--over': drag.isOver(idx),
            }"
          >
            <button
              type="button"
              class="workout__reorder-handle"
              aria-label="Verslepen om volgorde te wijzigen"
              @pointerdown="drag.onPointerDown($event, idx)"
              @pointermove="drag.onPointerMove"
              @pointerup="drag.onPointerUp"
              @pointercancel="drag.onPointerUp"
            >
              ⠿
            </button>
            <span class="workout__reorder-name">{{ we.exercise?.name ?? 'Oefening' }}</span>
          </li>
        </ul>
      </div>

      <button v-if="!reordering" class="workout__add-btn" @click="showPicker = true">
        + Oefening toevoegen
      </button>

      <div v-if="workout && !reordering" class="workout__footer">
        <p class="workout__save-hint">Lege sets worden bij het opslaan automatisch verwijderd.</p>
        <button class="workout__save-btn" :disabled="saving || !canSaveWorkout" @click="handleSave">
          {{ saving ? 'Opslaan…' : 'Workout opslaan' }}
        </button>
        <button class="workout__delete-btn" type="button" @click="showDeleteConfirm = true">
          Workout verwijderen
        </button>
      </div>
    </div>

    <ConfirmModal
      v-if="showDeleteConfirm"
      title="Workout verwijderen"
      message="Weet je zeker dat je deze workout wilt verwijderen? Alle ingevulde sets gaan verloren."
      confirm-label="Verwijderen"
      danger
      @confirm="handleDelete"
      @cancel="showDeleteConfirm = false"
    />

    <ExercisePicker
      v-if="showPicker"
      :exercises="exercises"
      :tags="tags"
      :loading="exercisesLoading"
      :mode="replacingId != null ? 'replace' : 'add'"
      @confirm="handleConfirmExercises"
    />

    <WorkoutEditModal
      v-if="showEditModal && workout"
      :workout="workout"
      allow-save-as-template
      :has-exercises="workoutExercises.length > 0"
      @close="showEditModal = false"
      @save="handleSaveWorkout"
    />

    <Teleport to="body">
      <Transition name="cel-fade">
        <WorkoutCelebration v-if="celebrationId != null" :workout-id="celebrationId" />
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter, useRoute } from 'vue-router'
import WorkoutExerciseCard from '@/components/WorkoutExerciseCard.vue'
import WorkoutCelebration from '@/components/WorkoutCelebration.vue'
import ExercisePicker from '@/components/ExercisePicker.vue'
import WorkoutEditModal from '@/components/WorkoutEditModal.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'
import { useWorkouts } from '@/composables/useWorkouts'
import { useDragSort } from '@/composables/useDragSort'
import { useTemplatesStore } from '@/stores/templates'
import { useExercisesStore } from '@/stores/exercises'
import { useTagsStore } from '@/stores/tags'
import type { Exercise } from '@/types/fitness'

const router = useRouter()
const route = useRoute()
const {
  workout,
  workoutExercises,
  workoutExerciseSets,
  previousSetsByExercise,
  bestSetByExercise,
  fetchPreviousSetsForExercises,
  templateNotes,
  loading,
  error,
  loadWorkout,
  updateWorkout,
  addExerciseToWorkout,
  removeExerciseFromWorkout,
  replaceExerciseInWorkout,
  reorderWorkoutExercises,
  updateWorkoutExercise,
  saveWorkout,
  deleteWorkout,
} = useWorkouts()
const exercisesStore = useExercisesStore()
const { exercises, loading: exercisesLoading } = storeToRefs(exercisesStore)
const { fetchExercises } = exercisesStore
const tagsStore = useTagsStore()
const { tags } = storeToRefs(tagsStore)
const { fetchTags } = tagsStore
const { createTemplateFromWorkout } = useTemplatesStore()

const showPicker = ref(false)
/** workout_exercise the open picker will replace; null when it adds instead. */
const replacingId = ref<number | null>(null)
const showEditModal = ref(false)
const showDeleteConfirm = ref(false)
const saving = ref(false)
const celebrationId = ref<number | null>(null)
const loggedSetsByExercise = ref<Record<number, boolean>>({})

// Render the first few cards immediately, then reveal the rest a frame at a time
// so the initial paint isn't blocked by every exercise below the fold.
const CARD_BATCH = 4
const visibleCount = ref(CARD_BATCH)
const visibleExercises = computed(() => workoutExercises.value.slice(0, visibleCount.value))

function revealRemainingCards() {
  if (visibleCount.value >= workoutExercises.value.length) return
  requestAnimationFrame(() => {
    visibleCount.value += CARD_BATCH
    revealRemainingCards()
  })
}

const reordering = ref(false)
const reorderListRef = ref<HTMLElement | null>(null)
const drag = useDragSort({
  container: reorderListRef,
  itemSelector: '.workout__reorder-item',
  onDrop: reorderWorkoutExercises,
})

function startReordering() {
  // The collapsed list shows every exercise, so drop the progressive reveal too;
  // otherwise cards below the batch stay hidden after leaving reorder mode.
  visibleCount.value = workoutExercises.value.length
  reordering.value = true
}

const canSaveWorkout = computed(() =>
  workoutExercises.value.some((we) => loggedSetsByExercise.value[we.id]),
)

const formattedDate = computed(() => {
  if (!workout.value) return ''
  const [y, m, d] = workout.value.date.split('-').map(Number)
  return new Date(y!, m! - 1, d!).toLocaleDateString('nl-NL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
})

onMounted(async () => {
  await Promise.all([fetchExercises(), fetchTags()])
  await loadWorkout(Number(route.params.id))
  revealRemainingCards()
  // Load best-set + last-session prefill in the background so the exercises
  // (with their current sets) render first; reference data fills in after.
  if (workout.value) {
    fetchPreviousSetsForExercises(
      workoutExercises.value.map((we) => we.exercise_id),
      workout.value.id,
    )
  }
})

function startReplacing(id: number) {
  replacingId.value = id
  showPicker.value = true
}

async function handleConfirmExercises(selected: Exercise[]) {
  showPicker.value = false
  const replaceId = replacingId.value
  replacingId.value = null
  if (replaceId != null) {
    const replacement = selected[0]
    const current = workoutExercises.value.find((we) => we.id === replaceId)
    if (!replacement || replacement.id === current?.exercise_id) return
    if (!(await replaceExerciseInWorkout(replaceId, replacement.id))) return
    delete loggedSetsByExercise.value[replaceId]
  } else {
    for (const ex of selected) {
      await addExerciseToWorkout(ex.id)
    }
  }
  // Make sure newly added exercises aren't hidden behind the progressive reveal.
  visibleCount.value = workoutExercises.value.length
  // Refresh session refs so new exercises get a best set + prefill too.
  if (workout.value) {
    fetchPreviousSetsForExercises(
      workoutExercises.value.map((we) => we.exercise_id),
      workout.value.id,
    )
  }
}

async function handleRemoveExercise(id: number) {
  delete loggedSetsByExercise.value[id]
  await removeExerciseFromWorkout(id)
}

function onLoggedSetsChange(id: number, hasLogged: boolean) {
  loggedSetsByExercise.value[id] = hasLogged
}

async function handleSave() {
  if (!workout.value || saving.value || !canSaveWorkout.value) return
  saving.value = true
  const result = await saveWorkout(workout.value.id)
  saving.value = false
  if (!result) return
  if (result.deleted) {
    router.push('/workout')
  } else {
    celebrationId.value = workout.value.id
  }
}

async function handleDelete() {
  if (!workout.value) return
  const id = workout.value.id
  showDeleteConfirm.value = false
  await deleteWorkout(id)
  if (!error.value) router.push('/workout')
}

async function handleSaveWorkout(payload: {
  name: string | null
  date: string
  saveAsTemplate: boolean
}) {
  if (!workout.value) return
  await updateWorkout(workout.value.id, { name: payload.name, date: payload.date })
  if (error.value) return
  if (payload.saveAsTemplate) {
    const templateName = payload.name?.trim() || workout.value.name || 'Workout template'
    await createTemplateFromWorkout(workout.value.id, templateName)
    if (error.value) return
  }
  showEditModal.value = false
}
</script>

<style scoped>
.workout {
  min-height: 100dvh;
  background: var(--color-bg);
  padding-bottom: calc(40px + env(safe-area-inset-bottom));
}

.workout__header {
  padding: 56px 20px 18px;
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.workout__header-text {
  flex: 1;
}

.workout__back {
  background: none;
  border: none;
  font-size: 28px;
  color: var(--color-primary);
  cursor: pointer;
  padding: 0 4px 0 0;
  line-height: 1;
  margin-top: 16px;
}

.workout__settings-btn {
  background: none;
  border: none;
  font-size: 20px;
  color: var(--color-text-3);
  cursor: pointer;
  margin-top: 20px;
  padding: 4px;
}

.workout__supra {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--color-text-2);
}

.workout__title {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 4px 0 2px;
  color: var(--color-text);
}

.workout__date {
  font-size: 14px;
  color: var(--color-text-2);
  text-transform: capitalize;
}

.workout__loading,
.workout__error {
  padding: 40px 20px;
  text-align: center;
  font-size: 15px;
  color: var(--color-text-2);
}

.workout__error {
  color: var(--color-up);
}

.workout__content {
  padding: 0 16px;
}

.workout__empty {
  text-align: center;
  padding: 40px 0 24px;
  font-size: 15px;
  color: var(--color-text-2);
}

.workout__exercises {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
}

.workout__reorder {
  margin-bottom: 16px;
}

.workout__reorder-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 4px 12px;
}

.workout__reorder-hint {
  font-size: 13px;
  color: var(--color-text-2);
}

.workout__reorder-done {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 40px;
  padding: 0 18px;
  background: var(--color-primary);
  border: none;
  border-radius: 20px;
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  cursor: pointer;
  font-family: var(--font);
}

.workout__reorder-check {
  font-size: 15px;
  line-height: 1;
}

.workout__reorder-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.workout__reorder-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--color-hairline);
}

.workout__reorder-item:last-child {
  border-bottom: none;
}

.workout__reorder-item--dragging {
  opacity: 0.55;
}

.workout__reorder-item--over {
  box-shadow: inset 0 2px 0 var(--color-primary);
}

.workout__reorder-handle {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-text-3);
  font-size: 18px;
  line-height: 1;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.workout__reorder-handle:active {
  cursor: grabbing;
}

.workout__reorder-name {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.workout__add-btn {
  width: 100%;
  padding: 15px;
  background: var(--color-card);
  border: 2px dashed var(--color-hairline);
  border-radius: var(--radius-card);
  font-size: 15px;
  font-weight: 600;
  color: var(--color-primary);
  cursor: pointer;
  font-family: var(--font);
  box-shadow: var(--shadow-card);
}

.workout__footer {
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.workout__save-hint {
  font-size: 13px;
  color: var(--color-text-2);
  text-align: center;
  margin: 0;
}

.workout__save-btn {
  width: 100%;
  height: 52px;
  background: var(--color-primary);
  border: none;
  border-radius: 14px;
  font-size: 16px;
  font-weight: 700;
  color: #fff;
  cursor: pointer;
  font-family: var(--font);
}

.workout__save-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.workout__delete-btn {
  background: none;
  border: none;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-up);
  cursor: pointer;
  font-family: var(--font);
  padding: 8px 12px;
}

/* Cross-fade the celebration overlay in over the session page. */
.cel-fade-enter-active,
.cel-fade-leave-active {
  transition: opacity 0.5s ease;
}

.cel-fade-enter-from,
.cel-fade-leave-to {
  opacity: 0;
}
</style>
