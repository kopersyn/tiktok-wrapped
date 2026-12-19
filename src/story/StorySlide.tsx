import type { ComponentType } from 'react'
import type { Stats } from '../lib/stats/compute'
import { MAKER } from '../ui/Credit'
import type { Slide, SlideKind, Story } from './buildStory'
import { Hour, Intro, Month, Streak, Total, WatchTime, Weekday } from './slides/activity'
import { InsightSlide, Summary } from './slides/closing'
import type { SlideProps } from './slides/parts'
import { Creators, Favorites, Interactions, Searches, Topics } from './slides/taste'
import { themeOf } from './themes'

const VIEWS: Record<SlideKind, ComponentType<SlideProps>> = {
  intro: Intro, total: Total, time: WatchTime, month: Month, weekday: Weekday, hour: Hour, streak: Streak, creators: Creators,
  topics: Topics, searches: Searches, favorites: Favorites, interactions: Interactions, insight: InsightSlide, summary: Summary,
}

/** One slide. Fills its parent, whatever the shape. */
export function StorySlide({ slide, story, stats, mark = false }: { slide: Slide; story: Story; stats: Stats; mark?: boolean }) {
  const View = VIEWS[slide.kind], theme = themeOf(slide)
  return (
    <div className="stage size-full" style={{ background: theme.background, color: theme.ink }}>
      <div className="canvas">
        <View slide={slide} story={story} stats={stats} theme={theme} />
        {/* In the top margin, where no slide has text or numbers. The summary's own label is there, so it goes down the side. */}
        <div className={`regular pointer-events-none absolute ${slide.kind === 'summary' ? 'fs-15 left-1.25 top-5 rotate-180 [writing-mode:vertical-rl] tall:fs-34 tall:left-2 tall:top-12' : 'fs-19 left-6 top-1.75 tall:fs-42 tall:left-7 tall:top-6'}`}>{MAKER}</div>
        {(mark || story.isSample) && (
          <div className={`fs-12 absolute rounded-[calc(var(--u)*0.8)] px-1.25 py-0.5 font-[650] tall:fs-28 tall:rounded-[calc(var(--u)*1.6)] tall:px-2.5 tall:py-1 ${slide.kind === 'summary' ? 'left-3 top-1.5 tall:left-5 tall:top-5' : 'bottom-1.5 right-2 tall:bottom-4 tall:right-4'}`} style={{ background: theme.ink, color: theme.ink.includes('white') ? 'var(--color-grape)' : 'var(--color-white)' }}>
            {story.isSample ? 'Sample data, not a real person' : 'TikTok Wrapped'}
          </div>
        )}
      </div>
    </div>
  )
}
