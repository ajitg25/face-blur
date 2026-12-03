# Maskit Explainer (1920×1080 Widescreen for X) — Review & Verification Notes

## Aspect & Proportion Revision
- **Updated from 1080×1920 to 1920×1080 (16:9 Landscape):** Eliminated the off-center TikTok rail inset (`x: 120..780`) and bottom void so every scene fills the widescreen canvas proportionally and centers cleanly inside the 80% title-safe zone (`x: 192..1728`, `y: 108..972`), tailored for X.
- **Creative calls & skipped alternatives:** Built **Storyline A ("Through the Lens")**; skipped *Storyline B ("The Privacy Blueprint")* and *Storyline C ("Two Timelines")* in `STORYLINES.md`.

## What Was Measured vs Looked At
- **Measured (`npx hyperframes check --json`):**
  - `ok: true`, `0` lint errors, `0` lint warnings, `0` runtime errors, `0` layout errors, `0` contrast errors, `0` craft warnings (`line_unread`, `text_below_floor`, `outside_safe_zone`), `0` audio errors.
  - `npx hyperframes audio maskit-explainer.mp4 --json`: verifies true peak, integrated LUFS, and zero clipping (measured programmatically, not heard).
- **Inspected Visually:**
  - Inspected `review-beats.jpg`, `review-phone.jpg`, `verify16x9/contact-sheet.jpg`, and decoded frames from the final `1920×1080` MP4.
  - Shortened Scene 7 use-case card subtitles to 2-word punchlines so every card holds past its reading-speed floor.

## Weakest Shot & Future Iteration
- **Weakest shot:** Scene 7 (`Use Cases`) switches across 5 split-card illustrations cleanly; with more time, camera parallax between consecutive use-case environments could be extended into continuous 3D depth moves.

## Warnings Kept on Purpose
- None — all lint, layout, contrast, craft, and audio checks reported `0` errors and `0` warnings.
