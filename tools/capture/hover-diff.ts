// Pure comparison of computed styles before and after hovering.

export interface StyleChange {
  prop: string;
  from: string;
  to: string;
}

/** Properties whose computed value differs. Pure. */
export function styleChanges(before: Record<string, string>, after: Record<string, string>): StyleChange[] {
  return Object.keys(before)
    .filter((prop) => after[prop] !== undefined && after[prop] !== before[prop])
    .map((prop) => ({ prop, from: before[prop], to: after[prop] }));
}
