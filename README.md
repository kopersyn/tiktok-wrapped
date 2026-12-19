# TikTok Wrapped

Turns a TikTok data export into an animated recap of your year. Everything happens in the browser.

**Live site: https://kopersyn.github.io/tiktok-wrapped/**

```bash
npm install
npm run dev        # development server
npm test           # parser, statistics and story tests
npm run build      # type-check and build to dist/, which any static host can serve
npm run fixtures   # writes synthetic exports to fixtures/ for trying the import by hand
```

## Privacy

- Files are opened and parsed in the browser. There is no backend, account, analytics, advertising or third-party script.
- Imported data stays in memory. It's only saved, in this browser's IndexedDB, if the person ticks the box, and **Clear all data** removes both.
- The built page carries a Content Security Policy that blocks connections to other origins. `tests/privacy.test.ts` fails if code that sends
  data or loads anything from another site is added.
- Loading the site is an ordinary web request. GitHub Pages
  [logs visitors' IP addresses](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection)
  for security. Those requests contain nothing from an imported file.

Last audit: 19 December 2026. The production build was served by a server that records whole requests, then used to import a marked test file, save it,
play every slide, open the statistics, export all images and clear the data. All 33 requests were `GET`s for the site's own files and the icon,
with no body and no trace of the markers.

## Deployment

The site is static files on GitHub Pages, with no backend. Every push to `main` runs
[the workflow](.github/workflows/deploy.yml), which tests, builds and publishes it. If a test fails, the live site stays as it is.
To deploy without a push, use **Actions → Deploy to GitHub Pages → Run workflow**.

To deploy a fork, open **Settings → Pages**, set **Source** to **GitHub Actions**, enable workflows in the **Actions** tab, and push
to `main`. The repository has to be public on GitHub's free plan.

**Base path.** `BASE_PATH` sets the folder the site is served from. The workflow takes it from the Pages settings, so a renamed
repository or a custom domain only needs a new deployment. Without it, the build uses relative paths, which work in any folder.

```bash
BASE_PATH=/tiktok-wrapped npm run build
BASE_PATH=/tiktok-wrapped npm run preview   # http://localhost:4173/tiktok-wrapped/
```

Pages are addressed after a `#` (`/tiktok-wrapped/#/stats`), so reloading or opening a link to one needs no server rules.

**Saved data.** Browsers keep storage per domain, not per folder. If someone chooses to save their import, other sites on the same
`<user>.github.io` domain could read it in that browser. Only publish sites you trust there, or use a custom domain.

## More

- [What TikTok exports, and what can be calculated from it](docs/TIKTOK_EXPORT.md)
- [How the code is organised](docs/ARCHITECTURE.md)

Made by [kopersyn](https://github.com/kopersyn). An independent project, not affiliated with TikTok or Spotify.
