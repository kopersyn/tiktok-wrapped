import type { Slide, SlideKind } from './buildStory'

export interface Theme { background: string; ink: string; /** Frames and highlights, in the order they are used. */ art: string[]; soft: string }

const v = (name: string) => `var(--color-${name})`
const sweep = (angle: number, ...stops: string[]) => `linear-gradient(${angle}deg, ${stops.map(v).join(', ')})`

const THEMES = {
  dusk: { background: sweep(150, 'blue', 'violet'), ink: v('white'), art: [v('flare'), v('tang'), v('butter'), v('mint')], soft: 'rgb(255 255 255 / .22)' },
  ember: { background: sweep(160, 'flare', 'tang'), ink: v('grape'), art: [v('butter'), v('violet'), v('white'), v('grape')], soft: 'rgb(43 10 92 / .2)' },
  noon: { background: sweep(170, 'butter', 'tang'), ink: v('grape'), art: [v('flare'), v('violet'), v('blue'), v('mint')], soft: 'rgb(43 10 92 / .16)' },
  night: { background: sweep(165, 'grape', 'violet'), ink: v('white'), art: [v('butter'), v('flare'), v('mint'), v('tang')], soft: 'rgb(255 255 255 / .2)' },
  shore: { background: sweep(155, 'mint', 'butter'), ink: v('grape'), art: [v('violet'), v('flare'), v('blue'), v('tang')], soft: 'rgb(43 10 92 / .18)' },
  paper: { background: sweep(170, 'lilac', 'haze'), ink: v('grape'), art: [v('blue'), v('flare'), v('tang'), v('mint')], soft: 'rgb(43 10 92 / .14)' },
} satisfies Record<string, Theme>

const BY_KIND: Record<Exclude<SlideKind, 'insight'>, keyof typeof THEMES> = {
  intro: 'dusk', total: 'ember', time: 'noon', month: 'night', weekday: 'shore', hour: 'dusk', streak: 'ember',
  creators: 'night', topics: 'shore', searches: 'paper', favorites: 'dusk', interactions: 'noon', summary: 'night',
}
const BY_ART = { ladder: 'shore', tunnel: 'night', night: 'dusk', loop: 'ember', burst: 'noon', balance: 'paper' } as const

export const themeOf = (slide: Slide): Theme => THEMES[slide.kind === 'insight' ? BY_ART[slide.insight!.art] : BY_KIND[slide.kind]]
