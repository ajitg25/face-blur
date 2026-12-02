# FaceBlur

**Blur faces. Protect privacy.**

FaceBlur is a privacy-first web application that automatically detects and hides faces in photos directly inside your browser. Every pixel stays on your device—there are no image uploads, no accounts, and no server-side image processing.

## Features

- **100% On-Device Face Detection**: Uses MediaPipe Tasks Vision (`FaceDetector` with `blaze_face_short_range.tflite`) running locally via WebAssembly. Multi-scale overlapping tile detection finds both foreground and smaller background faces in group photos.
- **Manual Face Selection**: Draw bounding boxes manually over any missed face (`Add face`), click boxes on the canvas or thumbnails in the sidebar to toggle individual faces, or use **Select all** / **Deselect all**.
- **Four Redaction Styles**:
  - **Emoji** *(default `😊`)*: Choose from curated face emojis (`😊`, `😀`, `😎`, `😂`, `🤩`, `🥳`, `🙂`, `🤫`, `🫣`, `😶`, `🤖`, `👽`) and adjust coverage size.
  - **Blur**: Smooth, edge-feathered blur with adjustable strength (non-cumulative, redrawn from the unmodified source image).
  - **Pixelate**: Nearest-neighbor pixelation with adjustable block size.
  - **Solid**: Rounded solid color cover with presets and a custom color picker.
- **Interactive Canvas Workspace**: Aspect-ratio-preserving preview with zoom in/out (`Ctrl`/`⌘ + wheel`), fit-to-screen, **Before / After** comparison toggle, and bounding-box visibility toggle.
- **Full-Resolution Export**: Download as **PNG** or **JPEG** at the original image dimensions with EXIF metadata stripped via HTML Canvas re-encoding.
- **Light & Dark Mode**: System-aware light/dark theme toggle built with `next-themes`.
- **Flexible Input**: Drag & drop, file picker, or clipboard paste (`JPG`, `JPEG`, `PNG`, `WebP` up to 25 MB).

## Privacy & Local Model Assets

- All image decoding, face detection, canvas rendering, and exports happen locally in browser memory.
- MediaPipe's WASM runtime (`public/mediapipe/wasm/`) and BlazeFace model (`public/models/blaze_face_short_range.tflite`) are bundled statically in `public/` so no external model or runtime requests are needed.
- Optional Google Analytics 4 (`NEXT_PUBLIC_GA_MEASUREMENT_ID`) tracks only anonymous aggregate UI events (`image_loaded`, `effect_changed`, `manual_face_added`, `image_exported`) and never logs filenames, URLs, dimensions, or image contents.
- *Note: Face blurring/covering reduces identifiability but does not guarantee complete anonymization against secondary visual clues. Always review your preview before sharing sensitive photos.*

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
  globals.css            # Tailwind v4 theme tokens (light & dark)
  layout.tsx             # Root layout, Geist fonts, ThemeProvider, Toaster, GA4
  page.tsx               # Entry route
components/
  editor/                # Editor workspace, canvas overlay, sidebar, controls & export
  landing/               # Navbar, Hero, UploadZone, HowItWorks, Features, Privacy, Footer
  ui/                    # shadcn/ui components
  face-blur-app.tsx      # Landing <-> Editor view transition & resource cleanup
  logo.tsx               # Brand logo mark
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
   NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
- `npx tsc --noEmit` — Run TypeScript type checking

## License

[MIT](LICENSE)
