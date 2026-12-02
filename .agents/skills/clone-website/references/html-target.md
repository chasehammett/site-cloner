# Plain-HTML target

Use when the user wants hand-editable static files with no framework.

- Pages: `html/index.html`, `html/<route>/index.html` (same routes as the source, from `site.json`).
- Styles: `html/css/site.css`. Paste `fonts.css` and the brief's tokens at the top.
- Behaviour: `html/js/clone-kit.js` (pinned scenes, image sequences) via data attributes. Add other small scripts as `html/js/<name>.js` with `defer`.
- Assets: reference `/sites/<site>/...` as captured. `npm run dev:html` serves `public/` as a fallback, and the export copies only what is used.
- Parallel builds: section builders write `html/partials/<page>/sNN-name.html`; the lead includes each with `<!-- include partials/<page>/sNN-name.html -->`. The dev server does not process includes, so paste a partial in while previewing, or preview the export (`npm run export:html` then `node tools/export/serve.ts --dir dist/html --port 3000`).
- Deliver: `npm run export:html` writes `dist/html/`.

Keep it plain: semantic HTML, one stylesheet, no build step.
