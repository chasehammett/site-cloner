# Clone kit

Two pieces of behaviour that plain markup cannot express, in two flavours:

| | Next.js | Plain HTML |
|---|---|---|
| Pinned scroll scenes | `PinnedScenes` in `src/components/clone-kit/` | `data-pinned` in `html/js/clone-kit.js` |
| Scroll-scrubbed canvas animation | `ImageSequence` | `canvas[data-sequence]` |

Every number comes from the brief's **Scroll scenes** section, which capture measures by scrolling through each pinned stage in small steps.

## Pinned scenes

A sticky stage inside a tall track. As the visitor scrolls the track, the stage stays put and its content changes.

The brief gives you, per viewport:

- **Track height** (for example 3960px at a 900px-tall viewport, which is `440vh`)
- **Sticky top**: usually the header height
- **Scene boundaries**: progress values (0 to 1) where scene 2, 3, ... take over

```tsx
import { ImageSequence, PinnedScenes } from "@/components/clone-kit";

<PinnedScenes
  trackHeight="440vh"
  stickyTop="var(--header)"
  boundaries={[0.122, 0.657]}
  boundariesByMedia={{ "(max-width: 800px)": [0.303, 0.744] }}
  trackProps={{ "data-clone-section": "s02" }}
>
  {({ active, progress }) => (
    <>
      <ImageSequence
        sources={[
          { media: "(max-width: 800px)", path: "/sites/acme-com/sequences/home-mobile-scene1", frames: 87 },
          { path: "/sites/acme-com/sequences/home-desktop-scene1", frames: 87 },
        ]}
        progress={progress}
        width={696}
        height={696}
      />
      <div className={active === 0 ? "scene on" : "scene"}>...</div>
      <div className={active === 1 ? "scene on" : "scene"}>...</div>
    </>
  )}
</PinnedScenes>
```

The stage also gets `--progress` (0 to 1) and `data-active-scene`, so CSS can drive anything else.

### Crossfades

When the source fades scenes gradually with scroll, the brief prints **opacity curves**: one list of `[progress, opacity]` points per scene, measured at every capture step and simplified. Pass them as `curves` (or `curvesByMedia` per breakpoint) and use `opacity(i)`:

```tsx
<PinnedScenes ... curvesByMedia={{ "(max-width: 800px)": MOBILE_CURVES }}>
  {({ active, opacity }) => (
    <div className="scene" style={{ opacity: opacity(0), visibility: opacity(0) > 0.01 ? "visible" : "hidden" }}>...</div>
  )}
</PinnedScenes>
```

When a viewport has no curves, `opacity(i)` is 1 for the active scene and 0 otherwise.

Plain HTML equivalent:

```html
<section data-pinned data-clone-section="s02" style="height:440vh"
         data-boundaries="0.122,0.657"
         data-boundaries-mobile="0.303,0.744" data-mobile-query="(max-width: 800px)">
  <div data-stage style="position:sticky; top:72px; height:calc(100vh - 72px)">
    <canvas width="696" height="696"
            data-sequence="/sites/acme-com/sequences/home-desktop-scene1" data-frames="87"
            data-sequence-mobile="/sites/acme-com/sequences/home-mobile-scene1" data-frames-mobile="87"
            data-mobile-query="(max-width: 800px)"></canvas>
    <div data-scene>...scene 1...</div>
    <div data-scene>...scene 2...</div>
  </div>
</section>
```

The active scene gets the class `is-active`; `html/css/site.css` fades it in. For crossfades add `data-curves='[...]'` (and `data-curves-mobile`) with the brief's curves; scenes then follow them exactly.

## Image sequences

Capture records whatever a pinned stage draws on its `<canvas>`, one frame per scroll step. It works whether the source used WebGL, a packed frame file or a video. Frames are saved as `frame-001.webp` and up. Frame *i* corresponds to progress *i*/(frames - 1).

Only the sequence matching the current media query is downloaded. Frames are WebP at quality 0.75 by default (`--sequence-quality` to change). Capture with `--retina` to record them at 2x for sharp high-DPI screens, at about 4x the bytes.

## Known limits

- Movement other than opacity (scenes that slide or scale with scroll) is not recorded as curves; use `--progress` in CSS, guided by the scroll frames.
- Pointer-driven canvases are not recorded. Hover effects are recorded as style changes in `specs.md`, not as animations.
