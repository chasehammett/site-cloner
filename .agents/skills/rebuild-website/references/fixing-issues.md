# Fixing audit issues in the rebuild

Every check id is described in `docs/audit-checks.md`. Common fixes:

| Issue | Fix in the rebuild |
|---|---|
| `a11y/img-alt` | Describe informative images; use `alt=""` for decorative ones. Ask the user if you cannot tell. |
| `a11y/contrast` | Keep the hue and darken the text (or lighten the background) until it meets the ratio in the report. This changes pixels; that is expected and worth it. |
| `a11y/target-size` | Add padding or `min-height: 44px` to the control, not bigger text. |
| `a11y/link-name`, `a11y/button-name` | `aria-label` on icon-only controls. |
| `a11y/field-label` | A real `<label for>` on every field. |
| `seo/title-*`, `seo/description-*` | Write per-page metadata; keep the source's wording where it is good. |
| `seo/heading-skip`, `seo/h1-*` | Fix the heading levels and keep the look with CSS. |
| `seo/canonical-missing` | Next.js: `alternates.canonical` in metadata. HTML: `<link rel="canonical">`. |
| `seo/robots-missing`, `seo/sitemap-missing` | `npm run seo-files -- <site> --origin https://<domain>` |
| `perf/oversized-images`, `perf/image-format` | Re-export at about 2x the displayed size as WebP or AVIF, with `srcset` for large images. |
| `perf/lazy-loading` | `loading="lazy"` below the first screen. |
| `perf/render-blocking` | Do not port the blocking script; rebuild its behaviour, or load it with `defer`. |
| `rel/console-errors`, `sec/vulnerable-library` | Do not port the script; rebuild the behaviour it provided. |
| `content/stale-copyright` | Render the year automatically. |

Items marked **hosting** (headers, redirects, response time) go in the deploy config. On Vercel that is `vercel.json` "headers" and "redirects"; on Render, the static site's settings. Items marked **owner** go in the delivery notes as questions for the client. Never invent copy, prices or facts to close an "owner" item.

Check your work with `npm run build && npm run preview` then `npm run audit -- --rebuild <site>`.
