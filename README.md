# site-rebuilder

Rebuild a website you own, or have permission to copy, as clean static code, fix what was wrong with it, and prove both with numbers.

```
capture ──► audit ──► plan ──► build ──► compare ──► audit --rebuild ──► deliver
```

- **Capture** measures the live site at four screen sizes: scroll frames, every asset (checked by its bytes), fonts, type and color tokens, per-element specs, hover states, exact copy, every script with what to do about it, and pinned scroll scenes (timelines, crossfade curves, recordings of canvas animations).
- **Audit** finds SEO, accessibility, performance, reliability, security and content problems, and says whether each one belongs to the rebuild, the hosting or the owner.
- **Plan** splits each page into per-section work orders that several builders can work on in parallel.
- **Compare** scores the rebuild against the source, section by section and screen by screen, and points at the worst differences with diff images.
- **Audit the rebuild** lists which source issues were fixed, which remain, and anything new.
- **Deliver** as a Next.js static export or plain HTML files.
- **Mirror** (optional) makes a working offline copy where the site's own scripts run unchanged.

Rewritten from [ai-website-rebuilder-template](https://github.com/JCodesMore/ai-website-rebuilder-template), which is a prompt and an empty starter.

## Setup

```bash
npm install
npm run browsers      # one-time Chromium download
```

Needs Node 22.18 or newer.

## Quick start

```bash
npm run capture -- https://your-site.com --crawl      # measure + audit
npm run plan -- your-site-com                         # work orders per section
npm run dev                                           # build the pages (or ask your agent: /rebuild https://your-site.com)
npm run compare -- your-site-com --all                # score every page
npm run build && npm run preview
npm run audit -- --rebuild your-site-com              # prove the issues are fixed
```

Working offline copy instead of a rebuild: `npm run mirror -- https://your-site.com` then `npm run mirror-serve -- your-site-com --fill`.

Audit any site without rebuilding it: `npm run audit -- https://any-site.com --crawl`. In Claude Code: `/audit-site https://any-site.com`.

All commands: `npm run help`.

## Where things are

| Folder | What it holds |
|---|---|
| `tools/` | The measuring code: capture, audit, compare, plan, export. Map in [tools/README.md](tools/README.md). |
| `src/` | **Next.js target.** `app/` routes, `components/sections/` rebuilt sections, `components/clone-kit/` scroll behaviour. |
| `html/` | **Plain-HTML target.** Pages, `css/site.css`, `js/clone-kit.js`. See [html/README.md](html/README.md). |
| `research/<site>/` | Capture output, audits and compare reports. Map in [docs/research-layout.md](docs/research-layout.md). |
| `public/sites/<site>/` | Downloaded assets the rebuild serves. |
| `mirror/<site>/` | Offline copies from `npm run mirror`. |
| `docs/` | How everything works. |
| `.agents/skills/rebuild-website/` | The agent workflow (`/rebuild` in Claude Code). |
| `.github/`, `.gitlab-ci.yml` | CI: checks the tools, and compares and audits every committed rebuild. |

## Docs

- [Workflow](docs/workflow.md): every step, end to end
- [Audit checks](docs/audit-checks.md): every check, its severity and where the fix belongs
- [Clone kit](docs/clone-kit.md): pinned scroll scenes and recorded canvas animations
- [Parallel builds](docs/parallel-builds.md): work orders and file ownership
- [Research layout](docs/research-layout.md): every output file
- [CI](docs/ci.md) and [Testing](docs/testing.md)

## Checks

`npm run check` runs lint, typecheck (app and tools), unit tests with a 95% coverage gate, and the static build.

## Limits

- Pages are captured as an anonymous visitor sees them: no logins, A/B variants or geo-specific content.
- Scroll scenes are recorded as boundaries and opacity curves; movement such as sliding or scaling is left to the scroll frames.
- Pointer-driven canvases are not recorded; hover effects are recorded as style changes.
- The mirror cannot run server features (form posts, APIs); MIRROR.md lists them.
- Copy and assets belong to the site owner. Only rebuild sites you own or have permission to copy.

MIT licensed; see LICENSE.
