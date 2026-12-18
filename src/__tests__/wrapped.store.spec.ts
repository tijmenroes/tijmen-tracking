import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWrappedStore } from '@/stores/wrapped'
import { useAuthStore } from '@/stores/auth'
import type { WRAPPED_STORIES } from '@/content/wrappedStories'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))

const SLIDES = vi.hoisted(() => [
  { key: 'intro', emoji: '🎁', kicker: 'Jouw 2026', headline: 'Wrapped' },
])

vi.mock('@/content/wrappedStories', () => ({
  WRAPPED_STORIES: {
    2026: {
      'user-1': { preview: false, slides: SLIDES },
      'user-preview': { preview: true, slides: SLIDES },
    },
  },
}))

function signIn(id = 'user-1') {
  useAuthStore().session = { user: { id } } as never
}

describe('wrapped store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it("loads the signed-in user's story for one year", async () => {
    signIn()
    const store = useWrappedStore()
    await store.load(2026)

    expect(store.story).toEqual({ year: 2026, slides: SLIDES, preview: false })
    expect(store.loading).toBe(false)
  })

  it('follows the season, unless the story is a preview', async () => {
    signIn()
    const store = useWrappedStore()
    await store.load(2026)

    expect(store.isVisible(new Date(2026, 11, 17))).toBe(false)
    expect(store.isVisible(new Date(2026, 11, 26))).toBe(true)

    signIn('user-preview')
    await store.load(2026)
    expect(store.isVisible(new Date(2026, 11, 17))).toBe(true)
  })

  it('has nothing to show for someone without a story', async () => {
    signIn('someone-else')
    const store = useWrappedStore()
    await store.load(2026)

    expect(store.story).toBeNull()
    expect(store.isVisible(new Date(2026, 11, 26))).toBe(false)
  })

  it('has nothing to show for a year without stories', async () => {
    signIn()
    const store = useWrappedStore()
    await store.load(2027)

    expect(store.story).toBeNull()
  })

  it("never keeps one account's story for the next", async () => {
    signIn('user-1')
    const store = useWrappedStore()
    await store.load(2026)
    expect(store.story).not.toBeNull()

    signIn('someone-else')
    const pending = store.load(2026)
    // Gone at once, not only when the lookup is done.
    expect(store.story).toBeNull()
    await pending

    expect(store.story).toBeNull()
  })

  it('has nothing to show without a signed-in user', async () => {
    const store = useWrappedStore()
    await store.load(2026)

    expect(store.story).toBeNull()
    expect(store.loadedFor).toBeNull()
  })
})

describe('the written stories', () => {
  it('are complete: every slide has what the screen needs, with unique keys', async () => {
    const { WRAPPED_STORIES: real } = await vi.importActual<{
      WRAPPED_STORIES: typeof WRAPPED_STORIES
    }>('@/content/wrappedStories')

    const stories = Object.values(real).flatMap((byUser) => Object.values(byUser))
    expect(stories.length).toBeGreaterThan(0)

    for (const { slides } of stories) {
      expect(slides.length).toBeGreaterThan(1)
      const keys = slides.map((s) => s.key)
      expect(new Set(keys).size).toBe(keys.length)

      for (const slide of slides) {
        expect(slide.emoji && slide.kicker && slide.headline).toBeTruthy()
        // No placeholder may be left behind in the text.
        expect(JSON.stringify(slide)).not.toContain('{{')
        // Rows are rendered keyed by their label.
        const labels = (slide.rows ?? []).map((r) => r.label)
        expect(new Set(labels).size).toBe(labels.length)
      }
    }
  })
})
