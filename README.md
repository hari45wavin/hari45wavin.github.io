# hari45wavin.github.io

Static personal app hub for **Hariom Joshi**, hosted free on **GitHub Pages** and featuring **[Stillness](https://hari45wavin.github.io/stillness/)** — a calm, 100% local Android launcher.

## Structure

- `index.html` + `css/hub.css` + `js/hub.js` — Hariom Joshi profile & hub (**`split-stage` / Newsprint & Brass**, `Besley` + `Libre Franklin`) featuring ArchiveTune Desktop first, authentic hobby/free-software letter, and chai support placements
- `archivetune/index.html` + `archivetune/archivetune.css` + `archivetune/archivetune.js` — Dedicated ArchiveTune Desktop page (**`colour-chapters` / Mint & Pink**, `General Sans`) with interactive 5-band EQ, synced lyrics preview, `v1.2.0` builds, and chai strip
- `stillness/index.html` + `stillness/download/index.html` — Dedicated Stillness launcher pages (**`product-performs`**, OLED Black + Warm Paper, `Schibsted Grotesk`)
- `attendance-tracker/index.html` + `attendance-tracker/download/index.html` — Dedicated Attendance Tracker pages (**`Theme.kt`** Emerald / Mint, `Schibsted Grotesk`)
- `404.html`, `robots.txt`, `sitemap.xml` — Error fallback and search indexing files
- `data/apps.json` — Single catalog file powering the app hub (`tier`: `flagship`, `active`, or `experiment`)
- `css/site.css` — Flat tonal OLED Black + Warm Paper theme system (`Schibsted Grotesk`)
- `js/site.js` — Interactive phone demo, `Slide to block`, filter simulator, FAQ, theme toggle, and GitHub Releases fetcher
- `assets/` — Local monochrome atmospheric photographs (Unsplash / Picsum)

## Adding a new app

Append an entry to `data/apps.json` and push to `main`:

```json
{
  "id": "my-new-app",
  "name": "My New App",
  "platform": "Android",
  "category": "Utility",
  "language": "Kotlin",
  "version": "1.0.0",
  "size": "4.2 MB",
  "license": "MIT",
  "featured": false,
  "summary": "Short one-line description.",
  "pageUrl": "/my-new-app/",
  "repo": "hari45wavin/my-new-app",
  "repoUrl": "https://github.com/hari45wavin/my-new-app",
  "downloadUrl": "https://github.com/hari45wavin/my-new-app/releases/latest",
  "minOs": "Android 8.0+"
}
```
