# Architecture

```
files ─▶ lib/import ─▶ lib/parse ─▶ lib/model ─▶ lib/stats ─▶ lib/insights ─▶ story ─▶ pages
         ZIP, errors    sections     one dataset   pure         sentences       slides
         (web worker)   to records   no repeats    functions    with a basis
```

| Folder | Job |
|---|---|
| `lib/import` | Opens files by content, not extension, in a worker. Every failure is an `ImportError` with a fix |
| `lib/parse` | Export formats to `ActivityRecord`s. New names for sections and fields go in `schema.ts` |
| `lib/model` | Types, merging and de-duplication. `absent` and `empty` are different states |
| `lib/stats` | `computeStats(dataset, range, timeZone)`. No state and no DOM |
| `lib/insights` | Rules that turn statistics into sentences, each marked exact, derived or estimated |
| `story` | `buildStory` picks the slides the data supports and gives a reason for each one left out |
| `lib/export` | Draws slides to PNG |
| `fixtures` | Synthetic exports for tests and the sample. Sample data is labelled on every screen and image |

## Decisions

- **Privacy is enforced, not only promised.** The built page has a Content Security Policy that blocks connections to other origins. Fonts are
  bundled. Data stays in memory, and IndexedDB is only used after the person ticks the box.
- **One shape.** All artwork is made of 9:16 frames, and where a picture stands for a number (piles, towers, grids) it is drawn from it.
- **`Stretch`** picks a width on the typeface's own axis so text fills a box, then scales the small remainder.
- **Slides have their own unit** (`--u`, see `index.css`), so one component serves phones, desktops, previews and PNGs. `tall:` is for portrait.
- **`StillContext`** puts every animation in its final state for previews and PNGs. Reduced-motion settings use the same path.

## Adding a slide

Add the kind in `buildStory.ts` with its condition and reason, a theme in `themes.ts`, and a component in `StorySlide.tsx`.
