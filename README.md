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

An independent project, not affiliated with TikTok or Spotify.
