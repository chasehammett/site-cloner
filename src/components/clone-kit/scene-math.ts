// Pure scene math shared by PinnedScenes, the vanilla kit's logic, and the tests.

/** A scene's opacity over scroll progress: [progress, opacity] points, progress ascending. */
export type Curve = [number, number][];

/** Index of the scene on stage at `progress`, given where scenes 2, 3, ... take over. */
export function activeScene(progress: number, boundaries: number[]): number {
  let active = 0;
  for (const b of boundaries) if (progress >= b) active++;
  return active;
}

/** Opacity at `progress`, linearly interpolated between curve points and held flat outside them. */
export function curveAt(curve: Curve, progress: number): number {
  if (!curve.length) return 1;
  if (progress <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [x1, y1] = curve[i];
    if (progress <= x1) {
      const [x0, y0] = curve[i - 1];
      return x1 === x0 ? y1 : y0 + ((y1 - y0) * (progress - x0)) / (x1 - x0);
    }
  }
  return curve[curve.length - 1][1];
}
