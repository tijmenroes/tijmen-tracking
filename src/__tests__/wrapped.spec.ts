import { describe, it, expect } from 'vitest'
import { isStoryVisible, isWrappedSeason, wrappedYear, type WrappedStory } from '@/utils/wrapped'

function story(overrides: Partial<WrappedStory> = {}): WrappedStory {
  return {
    year: 2026,
    preview: false,
    slides: [{ key: 'intro', emoji: '🎁', kicker: 'Jouw 2026', headline: 'Wrapped' }],
    ...overrides,
  }
}

describe('isWrappedSeason', () => {
  it('runs from 25 December up to and including 15 January', () => {
    expect(isWrappedSeason(new Date(2026, 11, 24, 23, 59))).toBe(false)
    expect(isWrappedSeason(new Date(2026, 11, 25, 0, 0))).toBe(true)
    expect(isWrappedSeason(new Date(2026, 11, 31))).toBe(true)
    expect(isWrappedSeason(new Date(2027, 0, 15, 23, 59))).toBe(true)
    expect(isWrappedSeason(new Date(2027, 0, 16))).toBe(false)
    expect(isWrappedSeason(new Date(2026, 6, 1))).toBe(false)
  })
})

describe('wrappedYear', () => {
  it('looks back at the previous year in January, otherwise at the current year', () => {
    expect(wrappedYear(new Date(2026, 11, 25))).toBe(2026)
    expect(wrappedYear(new Date(2027, 0, 10))).toBe(2026)
    expect(wrappedYear(new Date(2027, 1, 1))).toBe(2027)
  })
})

describe('isStoryVisible', () => {
  const inSeason = new Date(2026, 11, 26)
  const outOfSeason = new Date(2026, 11, 17)

  it('shows a story during the season only', () => {
    expect(isStoryVisible(story(), inSeason)).toBe(true)
    expect(isStoryVisible(story(), outOfSeason)).toBe(false)
  })

  it('shows a preview story at any time', () => {
    expect(isStoryVisible(story({ preview: true }), outOfSeason)).toBe(true)
  })

  it('shows nothing without a story, also in season', () => {
    expect(isStoryVisible(null, inSeason)).toBe(false)
    expect(isStoryVisible(story({ slides: [], preview: true }), inSeason)).toBe(false)
  })
})
