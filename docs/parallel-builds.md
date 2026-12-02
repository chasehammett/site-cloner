# Parallel builds

`npm run plan -- <site>` splits each page into one work order per section, so several builders (people or agents) can work at once without stepping on each other.

## The one rule

**Every file has exactly one owner.** Section builders each own one section file; the lead owns everything shared.

| Owner | Files |
|---|---|
| Lead | `src/app/globals.css`, `src/app/layout.tsx`, the route's `page.tsx` (Next.js); `html/css/site.css`, the page's `index.html` (plain HTML) |
| Section builder | `src/components/sections/<page>/SNNName.tsx` (Next.js) or `html/partials/<page>/sNN-name.html` (plain HTML) |

The plan's `sections/README.md` lists the owner of every file.

## Order

1. **Lead, alone:** paste the fonts and tokens, set metadata, create the route with a stub for every section, and make the page render.
2. **Section builders, in parallel:** each reads its work order (`sections/sNN-*.md`: crops, specs, copy, assets, scenes) and builds only its file. Each checks its own work with:
   ```bash
   npm run compare -- <site> --page <page> --section sNN
   ```
   Single-section runs write to `compare/section-sNN/`, so parallel runs never overwrite each other.
3. **Lead:** when every section passes, run the full page compare and fix anything between sections (spacing, stacking, sticky behaviour).

Plain-HTML pages pull partials in with `<!-- include partials/<page>/sNN-name.html -->`; `npm run export:html` inlines them.

## With Claude Code subagents

The lead agent runs `plan`, does the lead step itself, and then starts one subagent per work order with a prompt like:

> Build the section in research/acme-com/pages/home/sections/s03-services.md. Edit only the file it says you own. You are done when its compare command passes.

Shared changes go back through the lead.
