import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import WrappedBanner from '@/components/WrappedBanner.vue'
import { useWrappedStore } from '@/stores/wrapped'
import type { WrappedStory } from '@/utils/wrapped'

const mockPush = vi.fn<(path: string) => void>()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock('@/lib/supabase', () => ({ supabase: {} }))

/** Mount with the store holding this story, as if it was already loaded. */
function mountWith(story: Partial<WrappedStory> | null) {
  const store = useWrappedStore()
  store.story = story
    ? {
        year: 2026,
        preview: false,
        slides: [{ key: 'intro', emoji: '🎁', kicker: 'Jouw 2026', headline: 'Wrapped' }],
        ...story,
      }
    : null
  const load = vi.spyOn(store, 'load').mockResolvedValue()
  return { wrapper: mount(WrappedBanner), load }
}

describe('WrappedBanner', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.useFakeTimers({ toFake: ['Date'] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('asks for the story of the Wrapped year', () => {
    vi.setSystemTime(new Date(2027, 0, 10, 12))
    const { load } = mountWith(null)
    expect(load).toHaveBeenCalledWith(2026)
  })

  it('is hidden outside the Wrapped season', () => {
    vi.setSystemTime(new Date(2026, 11, 17, 12))
    expect(mountWith({}).wrapper.find('.wrapped-banner').exists()).toBe(false)
  })

  it('is hidden in season for someone without a story', () => {
    vi.setSystemTime(new Date(2026, 11, 26, 12))
    expect(mountWith(null).wrapper.find('.wrapped-banner').exists()).toBe(false)
  })

  it('shows the year and opens Wrapped during the season', async () => {
    vi.setSystemTime(new Date(2026, 11, 26, 12))
    const banner = mountWith({}).wrapper.find('.wrapped-banner')
    expect(banner.text()).toContain('Jouw 2026 Wrapped')

    await banner.trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/wrapped')
  })

  it('still looks back at last year in the first half of January', () => {
    vi.setSystemTime(new Date(2027, 0, 10, 12))
    expect(mountWith({}).wrapper.text()).toContain('Jouw 2026 Wrapped')
  })

  it('is always there for a preview story', () => {
    vi.setSystemTime(new Date(2026, 11, 17, 12))
    expect(mountWith({ preview: true }).wrapper.find('.wrapped-banner').exists()).toBe(true)
  })
})
