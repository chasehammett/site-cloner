# Parallel build with subagents

Full explanation: `docs/parallel-builds.md`. The short version:

1. Run `npm run plan -- <site> --page <page>` and read `pages/<page>/sections/README.md`.
2. **Do the lead step yourself first**: fonts and tokens, metadata, and the route rendering every section as a stub. Builders must never edit shared files.
3. Start one subagent per section work order, all at once, each with:

   > Build the section described in `research/<site>/pages/<page>/sections/<file>.md`. Edit only the file it says you own. Use the crops, specs, copy and asset paths in it. Done when `npm run compare -- <site> --page <page> --section <id>` passes. Report the final score and any gap you could not close.

4. When they report back, run the full-page compare and fix what sits between sections: spacing, stacking, sticky behaviour.

Keep a section in your own hands when it is a pinned scene that spans other sections, or when the page has only two or three small sections.
