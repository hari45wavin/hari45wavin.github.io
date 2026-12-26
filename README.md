# hari45wavin.github.io

Static personal app hub for **Hariom Joshi**, hosted free on **GitHub Pages** and featuring **[Stillness](https://hari45wavin.github.io/stillness/)** — a calm, 100% local Android launcher.

## Structure

- `index.html` — Profile homepage for Hariom Joshi with interactive flagship switcher, featured releases, bio, filterable project catalog, and low-priority desktop experiments
- `stillness/index.html` — Dedicated Stillness product page (live interactive phone, `Slide to block`, features, FAQ)
- `stillness/download/index.html` — Dedicated download & setup page (direct APK, SHA-256, release notes, permissions, Android 13+ setup & ADB command)
- `attendance-tracker/index.html` — Dedicated Attendance Tracker showcase page (emerald/mint Theme.kt palette, live synced widget/notification demo, integer calculator, license)
- `attendance-tracker/download/index.html` — Dedicated Attendance Tracker download page (v1.3.2 release APK, SHA-256, permissions, BYOK AI setup)
- `archivetune/index.html` — Dedicated ArchiveTune Desktop page (`v1.2.0` Windows & Linux builds, SHA-256 digests, features, Linux dependency setup)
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
