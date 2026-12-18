import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { isStoryVisible, type WrappedStory } from '@/utils/wrapped'

/**
 * The signed-in user's Wrapped story for one year, looked up in the
 * hand-written stories in `@/content/wrappedStories`.
 */
export const useWrappedStore = defineStore('wrapped', () => {
  const story = ref<WrappedStory | null>(null)
  const loading = ref(false)
  /** "<user id>:<year>" of what `story` holds, so another account never sees it. */
  const loadedFor = ref<string | null>(null)

  async function load(year: number) {
    const userId = useAuthStore().user?.id
    if (!userId) {
      story.value = null
      loadedFor.value = null
      return
    }
    const key = `${userId}:${year}`
    if (loadedFor.value === key) return

    story.value = null
    loading.value = true
    try {
      // Imported on demand so the stories stay out of the main bundle.
      const { WRAPPED_STORIES } = await import('@/content/wrappedStories')
      const entry = WRAPPED_STORIES[year]?.[userId]
      story.value = entry ? { year, preview: entry.preview, slides: entry.slides } : null
      loadedFor.value = key
    } finally {
      loading.value = false
    }
  }

  function isVisible(now: Date = new Date()): boolean {
    return isStoryVisible(story.value, now)
  }

  return { story, loading, loadedFor, load, isVisible }
})
