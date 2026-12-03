<p align="left">
  <img src="public/logo.png" alt="Maskit" width="220" />
</p>

# Maskit

**Mask anything. Share confidently.**

- Live site: [https://www.maskit.space](https://www.maskit.space)
- Vercel deployment: [https://face-blur-neon.vercel.app](https://face-blur-neon.vercel.app)

Maskit is a privacy-first, browser-based image and video anonymization tool that lets you automatically detect faces, track individuals across video frames, and protect identities using emoji masking, blur, pixelation, and solid covers. Every pixel stays on your device, with no media uploads, no accounts, and no server-side processing.

## Features

- **100% On-Device Face Detection & Video Tracking**: Uses MediaPipe Tasks Vision (`FaceDetector` with `blaze_face_short_range.tflite`) running locally via WebAssembly in both `IMAGE` mode and `VIDEO` mode (`detectForVideo`). Multi-person tracking assigns stable IDs (`Person 1`, `Person 2`, ...) across motion, temporary occlusions, and crossing paths, while flagging uncertain intervals for review.
- **Image & Video Workflows**: Switch directly between **Image Masking** (`/`) and **Video Masking** (`/video`) from the homepage or navigation bar.
- **Individual Selection & Manual Corrections**: Draw bounding boxes manually over any missed face (`Add face`), click boxes on canvas, toggle individuals in the sidebar, adjust boxes at a specific timestamp, merge split tracks, or use **All** / **None**.
- **Four Masking Styles (Per-Person in Videos)**:
  - **Emoji** *(default `😊`)*: Choose from curated face emojis (`😊`, `😀`, `😎`, `😂`, `🤩`, `🥳`, `🙂`, `🤫`, `🫣`, `😶`, `🤖`, `👽`) and scale automatically with tracked faces.
  - **Blur**: Smooth, edge-feathered blur with adjustable strength (non-cumulative, redrawn from unmodified frames).
  - **Pixelate**: Nearest-neighbor pixelation with adjustable block size.
  - **Solid**: Rounded solid color cover with presets and a custom color picker.
- **Interactive Workspaces**: Image workspace with zoom (`Ctrl`/`⌘ + wheel`), fit-to-screen, and Compare toggle; Video workspace with synchronized preview playback (`0.5x`-`2x`), seekable timeline with uncertain tracking markers, Compare toggle, and fullscreen view.
- **Local Export with Audio Preserved**: Download images as **PNG** or **JPEG** with EXIF metadata stripped, or export videos locally via WebCodecs and Mediabunny to **MP4** (with automatic **WebM** fallback) while preserving frame timing and original audio.
- **Light & Dark Mode**: System-aware light/dark theme toggle built with `next-themes`.
- **Flexible Input**: Images (`JPG`, `JPEG`, `PNG`, `WebP` up to 25 MB) and videos (`MP4`, `WebM` up to 250 MB / 2 minutes).

## Privacy & Local Model Assets

- All image decoding, face detection, canvas rendering, and exports happen locally in browser memory.
- MediaPipe's WASM runtime (`public/mediapipe/wasm/`) and BlazeFace model (`public/models/blaze_face_short_range.tflite`) are bundled statically in `public/` so no external model or runtime requests are needed.
- Optional Google Analytics 4 (`GA_MEASUREMENT_ID`) and Vercel Web Analytics track only anonymous aggregate page/UI events (`image_loaded`, `effect_changed`, `manual_face_added`, `image_exported`) and never log filenames, URLs, dimensions, or image contents.
- *Note: Face masking reduces identifiability but does not guarantee complete anonymization against secondary visual clues. Always review your preview before sharing sensitive photos.*

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling & UI**: Tailwind CSS v4, shadcn/ui (Base UI Nova preset), Geist fonts, Lucide icons, Motion, Sonner, `next-themes`
- **Face Detection**: `@mediapipe/tasks-vision` (`FaceDetector` in `IMAGE` mode)
- **Image Processing**: HTML5 Canvas API
- **State Management**: Zustand
- **Analytics (Optional)**: Vercel Web Analytics (`@vercel/analytics/next`) & Google Analytics 4 (`@next/third-parties/google`)

## Project Structure

```text
app/
  apple-icon.png         # Apple touch icon (from favicon.png)
  globals.css            # Tailwind v4 theme tokens (light & dark)
  icon.png               # Maskit PNG favicon
  layout.tsx             # Root layout, metadata, Geist fonts, ThemeProvider, Toaster, Analytics
  opengraph-image.tsx    # Generated 1200x630 Open Graph social image
  page.tsx               # Entry route
  twitter-image.tsx      # Generated Twitter summary large image
components/
  editor/                # Editor workspace, canvas overlay, sidebar, controls & export
  landing/               # Navbar, Hero, UploadZone, HowItWorks, Features, Privacy, FinalCta, Footer
  ui/                    # shadcn/ui components
  logo.tsx               # Maskit logo component (renders light/dark logos)
  maskit-app.tsx         # Landing <-> Editor view transition & resource cleanup
  theme-provider.tsx     # next-themes wrapper
  theme-toggle.tsx       # Light/dark switcher
hooks/
  use-image-upload.ts    # File validation, local decoding, and detection trigger
lib/
  analytics.ts           # Privacy-safe GA4 event wrapper
  face-detection.ts      # Multi-scale MediaPipe FaceDetector singleton & NMS
  image-export.ts        # Full-resolution PNG/JPEG export & Object URL download
  image-processing.ts    # Non-cumulative Canvas Emoji, Blur, Pixelate, and Solid rendering
  image-utils.ts         # Validation, dimension loading, and face thumbnail crops
public/
  favicon.png            # Compact squircle icon asset
  logo.png               # Maskit light-mode brand logo
  logo-dark.png          # Maskit dark-mode brand logo
  mediapipe/wasm/        # Local MediaPipe WASM runtime files
  models/                # blaze_face_short_range.tflite
store/
  editor-store.ts        # Zustand store for image, faces, effects, zoom, and statuses
types/
  editor.ts              # Effect, export, zoom, and metadata types
  face.ts                # Bounding box and detected face types
```

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **(Optional) Configure Google Analytics 4**:
   Copy `.env.example` to `.env.local` and set your GA4 Measurement ID:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GA_MEASUREMENT_ID=G-XXXXXXXXXX
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

- `npm run dev`: Start the Next.js development server
- `npm run build`: Build the production bundle
- `npm run start`: Start the production server
- `npm run lint`: Run ESLint
- `npx tsc --noEmit`: Run TypeScript type checking

## Contact & Support

Questions, feedback, or support: reach out on X at [@unfiltered_ajit](https://x.com/unfiltered_ajit).

## License

[MIT](LICENSE)
