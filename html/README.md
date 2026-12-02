# Plain-HTML target

Use this target when the deliverable should be hand-editable static files with no framework, for example a small business site on Vercel or Render.

```
html/
  index.html          home page (one folder per route: about/index.html, services/websites/index.html)
  css/site.css        all styles: captured fonts, tokens, sections
  js/clone-kit.js     pinned scroll scenes and image sequences (data-attribute driven)
```

Captured assets stay in `public/sites/<site>/` and are referenced as `/sites/<site>/...`.

- `npm run dev:html` serves `html/` (with `public/` as fallback) on http://localhost:3000, so `npm run compare` works unchanged.
- `npm run export:html` writes a deployable folder to `dist/html/` containing the pages plus only the captured assets they reference.
