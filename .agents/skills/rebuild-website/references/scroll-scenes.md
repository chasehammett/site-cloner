# Scroll scenes and motion

Read when the brief has a **Scroll scenes** section, lists motion libraries or keyframes, or shows sticky elements taller than half the screen.

## Pinned scenes: use the numbers, not the screenshots

The brief gives, per viewport: track height, sticky top, stage height, a timeline (which heading is on stage at each progress) and **scene boundaries**. Convert track height to `vh` (track ÷ viewport height × 100; for example 3960px at 900px = `440vh`) so it scales.

Next.js:

```tsx
<PinnedScenes trackHeight="440vh" stickyTop="var(--header)"
  boundaries={[/* desktop boundaries */]}
  boundariesByMedia={{ "(max-width: 800px)": [/* mobile boundaries */] }}
  trackProps={{ "data-clone-section": "s02" }}>
  {({ active, progress }) => ( ...scenes, render scene i when active === i... )}
</PinnedScenes>
```

Plain HTML: `data-pinned`, `data-stage`, `data-scene` (see `docs/clone-kit.md`).

If the brief prints **opacity curves** for a viewport, the source crossfades with scroll there: pass them as `curves`/`curvesByMedia` and set each scene's opacity from `opacity(i)` (plain HTML: `data-curves`, `data-curves-mobile`).

## Recorded canvas animations

If the brief says "Canvas animation recorded as N frames", use `ImageSequence` (or `canvas[data-sequence]`) with the desktop and mobile sequence paths and the brief's frame size. Do not try to reverse-engineer the original WebGL or frame-packing code.

## Other motion

| Driver | Evidence in the brief or frames | Rebuild with |
|---|---|---|
| Time (loops, marquees) | CSS keyframes listed; animations running at rest | CSS `@keyframes`; the real video if there is one |
| Scroll reveal | content fades or slides in as frames advance | IntersectionObserver toggling a class |
| Continuous scroll effects | gradual change across consecutive frames | `--progress` from PinnedScenes in CSS |
| Click and hover | toggles, details, tabs, dialogs in "Behaviour to reproduce" | component state; keep the aria attributes |
| Smooth scrolling | "Lenis" or "Locomotive" in motion libraries | native first; add the library only if the user cares about the feel |

Respect `prefers-reduced-motion` if the source does.

## Site builders (Framer, Webflow, Wix, Squarespace)

They often render hidden duplicate desktop/mobile trees. Rebuild the visible one at each viewport. Generated wrappers and class names are not structure. Never paste builder runtimes or minified bundles into the rebuild.
