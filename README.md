<p align="left">
  <img src="public/logo.png" alt="Maskit" width="220" />
</p>

# Maskit

**Mask anything. Share confidently.**

- Live site: [https://www.maskit.space](https://www.maskit.space)
- Vercel deployment: [https://face-blur-neon.vercel.app](https://face-blur-neon.vercel.app)

Maskit is a privacy-first, browser-based image anonymization tool that lets you automatically detect faces and protect identities using emoji masking, blur, pixelation, and solid covers. Every pixel stays on your device, with no image uploads, no accounts, and no server-side image processing.

## Features

- **100% On-Device Face Detection**: Uses MediaPipe Tasks Vision (`FaceDetector` with `blaze_face_short_range.tflite`) running locally via WebAssembly. Multi-scale overlapping tile detection finds both foreground and smaller background faces in group photos.
- **Manual Face Selection**: Draw bounding boxes manually over any missed face (`Add face`), click boxes on the canvas or thumbnails in the sidebar to toggle individual faces, or use **Select all** / **Deselect all**.
- **Four Masking Styles**:
  - **Emoji** *(default `😊`)*: Choose from curated face emojis (`😊`, `😀`, `😎`, `😂`, `🤩`, `🥳`, `🙂`, `🤫`, `🫣`, `😶`, `🤖`, `👽`) and adjust coverage size.
  - **Blur**: Smooth, edge-feathered blur with adjustable strength (non-cumulative, redrawn from the unmodified source image).
  - **Pixelate**: Nearest-neighbor pixelation with adjustable block size.
  - **Solid**: Rounded solid color cover with presets and a custom color picker.
- **Interactive Canvas Workspace**: Aspect-ratio-preserving preview with zoom in/out (`Ctrl`/`⌘ + wheel`), fit-to-screen, **Before / After** comparison toggle, and bounding-box visibility toggle.
- **Full-Resolution Export**: Download as **PNG** or **JPEG** (`*-maskit.png` / `*-maskit.jpg`) at the original image dimensions with EXIF metadata stripped via HTML Canvas re-encoding.
- **Light & Dark Mode**: System-aware light/dark theme toggle built with `next-themes`.
- **Flexible Input**: Drag & drop, file picker, or clipboard paste (`JPG`, `JPEG`, `PNG`, `WebP` up to 25 MB).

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
