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

The active scene gets the class `is-active`; `html/css/site.css` fades it in.

## Image sequences

Capture records whatever a pinned stage draws on its `<canvas>`, one frame per scroll step. It works whether the source used WebGL, a packed frame file or a video. Frames are saved as `frame-001.webp` and up. Frame *i* corresponds to progress *i*/(frames - 1).

Only the sequence matching the current media query is downloaded.

## Known limits

- Scenes switch at their boundaries with a short CSS fade. A source that crossfades continuously with scroll position needs `--progress` in CSS (for example `opacity: calc(...)`) to match exactly.
- Hover effects and pointer-driven canvases are not recorded; rebuild them by hand.
