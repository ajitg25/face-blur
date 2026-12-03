# OpenScreen Demo Plan: Maskit Video Face Masking

## User Request
Record and edit a polished OpenScreen demo video showcasing Maskit's new local browser-based **Video Face Masking** feature (built on `/`, `/video`, MediaPipe `FaceDetector` in `VIDEO` mode, multi-person tracking, per-person & all-people masking effects, detection sensitivity filter, review timeline, and local MP4/WebM export with audio preserved).

## Setup Status
- Skill installed: `.agents/skills/openscreen-demo/SKILL.md`
- OpenScreen executable verified: `/Applications/Openscreen.app/Contents/MacOS/Openscreen` (supports `openscreen mcp`)
- MCP server registered at: `/Users/ajit/.gemini/config/mcp_config.json` under `mcpServers.openscreen`
- **Next session action:** Confirm OpenScreen MCP tools (`listSources`, `startRecording`, `stopRecording`, `getFrames`, `exportVideo`, etc.) are loaded, read this plan, verify storyboard + demo clip/app window, and run steps 2–8 of `openscreen-demo`.

## Message (One Sentence)
Maskit detects, tracks, and masks individual faces in any video right in your browser while preserving original audio.

## Target Output
- **Format:** 16:9 1080p MP4 (24–28 s) saved outside git history (e.g. `demo/maskit-video-demo.mp4` — never committed to repo), optionally also a small GIF if requested.
- **Stage:** Local Next.js app (`npm run dev` on `http://localhost:3000`) opened in a clean Chrome `--app=http://localhost:3000 --window-size=1600,1000` window with zero browser chrome or personal bookmarks/paths.

## Storyboard (Draft — confirm or tweak before recording)

| Time | On screen | Callout (<= 6 words; title <= 8) | Zoom on |
|---|---|---|---|
| 0 to 3 s | Maskit video editor already open with a multi-person clip playing live masks | **Mask faces in any video locally** *(title)* | Wide (no zoom first 2.5 s) |
| 3 to 8 s | Click **Blur** under `All people` and adjust strength slider | **One click blurs every face** | Mask style controls & video canvas |
| 8 to 14 s | Switch scope to `Person 2`, pick 😎 emoji; adjust **Detection filter** (`Balanced 62%`) | **Customize masks per person** | Right sidebar mask & filter cards |
| 14 to 20 s | Click an amber uncertain bar on the bottom timeline to jump & inspect tracking | **Review flagged frames on timeline** | Bottom `VideoTimeline` & stage |
| 20 to 26 s | Click **Download MP4**, show local export progress to completion, hold result 2 s | **Export MP4 locally with audio** | Export footer & final frame |

## Continuation Steps (in new session)
1. Start the local Maskit dev server (`npm run dev`) and launch a clean app window (`1600x1000`) pre-loaded with a clean multi-person sample video clip (ask user if they have a preferred sample clip or pick/record a clean stock clip).
2. Confirm macOS Screen Recording + Accessibility permissions are enabled for the terminal/IDE app running the session and OpenScreen.
3. Call `listSources` -> match the app window -> `startRecording` -> drive the storyboard cleanly (or use Playwright + `setPointerTrack` for crisp deterministic pointer/click zooms) -> `stopRecording`.
4. Run Step 5 (`getContactSheet`), Step 6 (16:9 format, trim dead time, zooms, centered `#ffffff` callouts with Maskit brand plate `#0f172a`), Step 7 (`exportVideo` + full review pass), and Step 8 (share output path + optional X/LinkedIn draft).
