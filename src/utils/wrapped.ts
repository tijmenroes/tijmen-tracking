/**
 * Year Wrapped: a once-a-year story about someone's training.
 *
 * The story itself is written by hand, per person, in
 * `@/content/wrappedStories`. The app only decides when to show it.
 */

export interface WrappedSlideRow {
  label: string
  value?: string
  detail?: string
}

export interface WrappedSlide {
  key: string
  emoji: string
  kicker: string
  headline: string
  sub?: string
  rows?: WrappedSlideRow[]
}

export interface WrappedStory {
  year: number
  slides: WrappedSlide[]
  /** This person may open the story outside the season. */
  preview: boolean
}

/** Wrapped is on show from 25 December up to and including 15 January. */
export function isWrappedSeason(now: Date): boolean {
  const month = now.getMonth()
  const day = now.getDate()
  return (month === 11 && day >= 25) || (month === 0 && day <= 15)
}

/**
 * The year a Wrapped opened at `now` is about. In January that is the year
 * that just ended; any other month it is the current year.
 */
export function wrappedYear(now: Date): number {
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear()
}

/** Whether this story may be shown at `now`. No story, nothing to show. */
export function isStoryVisible(story: WrappedStory | null, now: Date): boolean {
  if (!story || story.slides.length === 0) return false
  return story.preview || isWrappedSeason(now)
}
