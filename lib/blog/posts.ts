import type { BlogPost } from "./types";

export const BLOG_POSTS: readonly BlogPost[] = [
  {
    slug: "why-blur-faces-social-media",
    title: "Why Blurring Faces Before Posting on Social Media Matters More Than Ever",
    description:
      "From protecting children and bystanders to stopping automated facial recognition scraping, learn why masking faces before you post is an essential modern privacy habit.",
    category: "Social Media Privacy",
    publishedAt: "2026-12-01",
    updatedAt: "2026-12-05",
    readingTime: "6 min read",
    featured: true,
    keywords: [
      "blur faces social media",
      "photo privacy online",
      "protect children faces online",
      "bystander privacy photos",
      "facial recognition scraping",
    ],
    ogChips: [
      "Bystander Consent",
      "Kids & Family Safety",
      "Anti-Scraping",
      "100% Local",
    ],
    cta: {
      title: "Mask faces before you post, without uploading a single photo",
      description:
        "Drop any photo into Maskit to detect faces automatically, keep friends visible, and blur or emoji-cover bystanders locally in your browser.",
      href: "/#upload",
      label: "Mask a photo free",
    },
    blocks: [
      {
        type: "paragraph",
        text: "Every photo or short clip uploaded to Instagram, TikTok, X, or Facebook becomes searchable, copyable, and permanent the moment it goes live. Even when your own account is private, screenshots, reposts, and automated scrapers routinely pull public images out of their original context.",
      },
      {
        type: "paragraph",
        text: "Masking faces you do not have permission to publish, or faces you want to keep off the public internet, takes seconds before posting, yet solves several privacy and security risks that crop up years later.",
      },
      {
        type: "heading",
        level: 2,
        id: "facial-recognition-and-scraping",
        text: "1. Public photos feed facial recognition and AI datasets",
      },
      {
        type: "paragraph",
        text: "Modern face search engines and commercial crawlers index billions of images from social networks, news sites, and public forums. A clear, unmasked face in a background crowd can tie someone's identity to a specific time, city, workplace, or event without them ever creating an account on that platform.",
      },
      {
        type: "callout",
        variant: "privacy",
        title: "Privacy starts before the upload button",
        text: "Once an unmasked photo is uploaded to a social network or cloud editor, you no longer control copies, backups, or model training pipelines. Always mask faces on your own device before sharing.",
      },
      {
        type: "heading",
        level: 2,
        id: "protecting-children-online",
        text: "2. Protecting children from permanent digital footprints",
      },
      {
        type: "paragraph",
        text: "Parents, teachers, and coaches often want to share proud milestones without exposing a child's likeness to strangers. Posting unmasked photos of kids, especially in school uniforms, sports jerseys, or neighborhood parks, reveals location patterns and creates a searchable visual record before a child can consent.",
      },
      {
        type: "list",
        items: [
          {
            title: "Use emojis or solid covers for kids' faces",
            text: "A fun emoji or solid cover keeps the warmth and story of a family or classroom photo while completely removing biometric facial features. See [how to blur your child's face before posting](/blog/blur-child-face-before-posting).",
          },
          {
            title: "Keep consent selective in group shots",
            text: "With selective face toggling, you can leave adults who agreed to be posted visible while masking every other child or parent in the frame.",
          },
          {
            title: "Check backgrounds for school logos and street signs",
            text: "Draw manual censor boxes over badges, name tags, or house numbers alongside face masks.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "bystander-and-workplace-consent",
        text: "3. Respecting bystander consent in gyms, cafes, and street clips",
      },
      {
        type: "paragraph",
        text: "Gym mirrors, crowded concerts, travel vlogs, and street interviews regularly capture people who did not agree to appear on camera. Beyond basic courtesy, many workplaces, clinics, schools, and European GDPR rules restrict publishing identifiable individuals without a legal basis or consent.",
      },
      {
        type: "heading",
        level: 2,
        id: "quick-pre-post-checklist",
        text: "A 15-second pre-post privacy checklist",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "Scan the background",
            text: "Look past the main subject for mirrors, passersby, reflections, and windows.",
          },
          {
            title: "Mask non-consenting faces",
            text: "Use strong blur, chunky [pixelation](/blog/how-to-pixelate-a-face-in-a-photo), or an [emoji overlay](/blog/put-emoji-over-face-in-photo), and keep only consenting people unmasked.",
          },
          {
            title: "Cover readable identifiers",
            text: "Censor license plates, ID lanyards, phone screens, and package labels.",
          },
          {
            title: "Strip EXIF metadata",
            text: "Export through a clean canvas bitmap so hidden GPS coordinates and device details do not travel with the file.",
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Is blurring faces enough for social media privacy?",
        answer:
          "For everyday social media sharing, strong Gaussian blur, chunky pixelation, emoji overlays, or solid covers protect bystanders and children well, especially when exported cleanly so original layers cannot be recovered and EXIF GPS data is removed.",
      },
      {
        question: "Should I blur faces before uploading to Instagram or TikTok?",
        answer:
          "Yes. Masking faces locally on your device before uploading ensures neither the social platform nor third-party cloud tools receive the unmasked original image.",
      },
    ],
  },
  {
    slug: "can-ai-unblur-pixelated-faces",
    title: "Can AI Unblur or Reverse Pixelated Faces? What Actually Works",
    description:
      "Learn when Gaussian blur and pixelation can be guessed by AI upscalers, why reversible editor layers are dangerous, and how to choose the safest masking style.",
    category: "Security & Redaction",
    publishedAt: "2026-12-02",
    updatedAt: "2026-12-05",
    readingTime: "7 min read",
    featured: true,
    keywords: [
      "can ai unblur faces",
      "reverse pixelated image",
      "blur vs pixelate vs solid cover",
      "irreversible face redaction",
      "secure image redaction",
    ],
    ogChips: [
      "Blur vs. Pixelate",
      "Solid & Emoji Covers",
      "Baked Pixels",
      "Security Guide",
    ],
    cta: {
      title: "Switch between blur, pixelation, emoji, and solid covers locally",
      description:
        "Maskit permanently bakes your chosen mask directly into the exported canvas pixels with zero recoverable original layers.",
      href: "/#upload",
      label: "Try all 4 mask styles",
    },
    blocks: [
      {
        type: "paragraph",
        text: "Movies make it look like anyone can press \"Enhance\" on a blurred face and reveal a crisp passport photo. In reality, true mathematical unblurring is impossible once pixel information is destroyed. Yet weak redaction methods still fail in surprising ways.",
      },
      {
        type: "heading",
        level: 2,
        id: "why-weak-redaction-fails",
        text: "Why weak blur and light pixelation are risky",
      },
      {
        type: "paragraph",
        text: "Generative AI super-resolution models do not recover the real hidden face; instead, they hallucinate plausible facial features that match whatever low-frequency shapes remain. However, if a blur radius is too small or pixel blocks are tiny, enough structure survives for human recognition, automated face-matching against known photos, or narrow reconstruction attacks.",
      },
      {
        type: "list",
        items: [
          {
            title: "Light Gaussian blur",
            text: "Leaves skin tone gradients, glasses frames, hairlines, and mouth shapes partially intact, making it easier for someone who already knows the person to identify them.",
          },
          {
            title: "Swirl or distort filters",
            text: "Mathematical warps often preserve all pixel data and simply rearrange it, making them famously reversible.",
          },
          {
            title: "Non-flattened project files or previews",
            text: "Some screenshot tools and PDF editors store an editable mask layer on top of the intact original image, which anyone can delete later.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "comparing-mask-styles",
        text: "Comparing the 4 masking styles by privacy strength",
      },
      {
        type: "table",
        headers: ["Mask Style", "Visual Look", "Privacy Strength", "Best Used For"],
        rows: [
          [
            "Solid Cover",
            "Opaque color block over the region",
            "Highest (100% pixel replacement)",
            "Sensitive journalism, IDs, documents, high-risk subjects",
          ],
          [
            "Emoji Overlay",
            "Opaque sticker covering facial landmarks",
            "Very High (replaces face pixels completely)",
            "Kids' photos, family posts, casual social clips",
          ],
          [
            "Heavy Pixelation",
            "Large nearest-neighbor mosaic blocks",
            "High (when block size is large relative to face)",
            "Bystanders in street photos, vlogs, and news clips",
          ],
          [
            "Strong Gaussian Blur",
            "Soft frosted blend across the face",
            "Medium-High (depends on blur intensity)",
            "Aesthetic background masking when soft look is preferred",
          ],
        ],
      },
      {
        type: "callout",
        variant: "warning",
        title: "Watch out for hair, clothing, and context clues",
        text: "Even a solid black box cannot hide a person if their name tag, tattoo, uniform, or distinctive vehicle stays visible. Review the full frame before exporting.",
      },
      {
        type: "heading",
        level: 2,
        id: "how-maskit-exports-safely",
        text: "How Maskit prevents layer recovery",
      },
      {
        type: "paragraph",
        text: "When you export a PNG, JPEG, MP4, or WebM from [Maskit](/), the browser renders your chosen blur, pixel mosaic, emoji, or solid rectangle directly onto a fresh canvas bitmap. There are no hidden alpha layers, edit histories, or original metadata embedded inside the downloaded file.",
      },
    ],
    faqs: [
      {
        question: "Can someone reverse a photo blurred in Maskit?",
        answer:
          "No layer or original pixel buffer is stored inside the exported PNG or JPEG. For maximum security on sensitive subjects, choose a solid cover, an opaque emoji, or strong pixelation/blur and inspect the final preview.",
      },
      {
        question: "Is pixelation or Gaussian blur safer?",
        answer:
          "At high intensity, both obscure facial details well, though an opaque solid cover or emoji replaces the original pixels completely and leaves zero skin-tone or contour hints behind.",
      },
    ],
  },
  {
    slug: "exif-metadata-gps-photo-privacy",
    title: "Hidden EXIF & GPS Data in Photos: Why Stripping Metadata Matters Before Sharing",
    description:
      "Every smartphone photo quietly embeds camera settings, timestamps, and often exact GPS coordinates. Here is what EXIF exposes and how to wipe it cleanly.",
    category: "Metadata & Files",
    publishedAt: "2026-12-03",
    updatedAt: "2026-12-05",
    readingTime: "5 min read",
    keywords: [
      "exif metadata privacy",
      "remove gps from photo",
      "strip exif data online",
      "photo location privacy",
      "clean image metadata browser",
    ],
    ogChips: [
      "GPS Removal",
      "Camera Fingerprint",
      "Clean Canvas Export",
      "Zero Upload",
    ],
    cta: {
      title: "Blur faces and strip EXIF metadata in one local step",
      description:
        "Maskit redraws every exported PNG and JPEG onto a fresh canvas bitmap in your browser, automatically leaving GPS and camera metadata behind.",
      href: "/#upload",
      label: "Clean & mask a photo",
    },
    blocks: [
      {
        type: "paragraph",
        text: "When you snap a photo on an iPhone or Android device, the image file stores far more than pixels. Hidden inside the file header is EXIF (Exchangeable Image File Format) metadata, often including your exact latitude and longitude, altitude, timestamp, and smartphone model.",
      },
      {
        type: "heading",
        level: 2,
        id: "what-exif-reveals",
        text: "What hidden metadata can reveal about you",
      },
      {
        type: "list",
        items: [
          {
            title: "Exact home, school, or workplace GPS",
            text: "A photo taken from a living room window or driveway can pinpoint a street address within a few meters.",
          },
          {
            title: "Precise timestamps and routines",
            text: "Combined across several uploads, capture timestamps reveal daily schedules or whether you are away from home.",
          },
          {
            title: "Device and software fingerprints",
            text: "Make, model, lens, OS version, and editing app tags can correlate anonymous accounts or verify source hardware.",
          },
          {
            title: "Embedded EXIF thumbnails",
            text: "Some older workflows crop or redact the main image while accidentally leaving an unedited miniature thumbnail inside the EXIF header.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "do-social-platforms-strip-exif",
        text: "Do social media apps remove EXIF automatically?",
      },
      {
        type: "paragraph",
        text: "Major networks like Instagram and X strip most EXIF tags on upload, but that protection disappears the moment you send photos as \"documents\" or \"original quality\" over messaging apps, attach images to email threads, upload to forums, share Google Drive links, or list items on local marketplaces.",
      },
      {
        type: "callout",
        variant: "tip",
        title: "Clean bitmap re-encoding eliminates hidden thumbnails too",
        text: "Drawing an image onto a fresh HTML5 Canvas and exporting a new PNG or JPEG discards the original file container completely, stripping GPS tags, device serial fields, and stale EXIF thumbnails in one pass.",
      },
      {
        type: "heading",
        level: 2,
        id: "how-to-strip-exif-privately",
        text: "How to wipe metadata without trusting a third-party server",
      },
      {
        type: "paragraph",
        text: "Uploading a home photo to a random online EXIF remover means sending your exact GPS coordinates to that website's server first. With [Maskit](/), your browser reads the file into memory, lets you mask any faces, license plates, or screens, and exports a brand-new clean image without a single network upload.",
      },
    ],
    faqs: [
      {
        question: "Does Maskit remove GPS location and camera info automatically?",
        answer:
          "Yes. Exported PNG and JPEG files are generated from a clean HTML5 Canvas bitmap in your browser, which omits all original EXIF headers, GPS coordinates, and embedded thumbnails.",
      },
      {
        question: "What about files sent on WhatsApp, Telegram, or email?",
        answer:
          "Sending photos as 'Document' or 'Full Resolution' on chat apps or attaching them to emails frequently keeps EXIF GPS metadata intact. Exporting through Maskit removes it before you send.",
      },
    ],
  },
  {
    slug: "client-side-vs-cloud-face-blur",
    title: "Browser-Only vs. Cloud Face Blur Tools: The Hidden Privacy Trade-Off",
    description:
      "Why uploading sensitive photos to a cloud anonymizer defeats the point of blurring them, and how WebAssembly and WebCodecs make 100% local masking possible.",
    category: "Security & Redaction",
    publishedAt: "2026-12-03",
    updatedAt: "2026-12-05",
    readingTime: "5 min read",
    keywords: [
      "no upload face blur",
      "client side face detection",
      "local browser privacy editor",
      "mediapipe webassembly face blur",
      "webcodecs video privacy",
    ],
    ogChips: [
      "Zero Uploads",
      "WebAssembly AI",
      "WebCodecs Video",
      "Offline Ready",
    ],
    cta: {
      title: "Keep sensitive media off external servers",
      description:
        "Verify it yourself: Maskit bundles its detection model locally so your photos and videos never cross the network.",
      href: "/#privacy",
      label: "See how local privacy works",
    },
    blocks: [
      {
        type: "paragraph",
        text: "There is an obvious contradiction in most \"free online face blur\" websites: to hide someone's identity, you first have to upload the unredacted photo or video to someone else's server.",
      },
      {
        type: "paragraph",
        text: "Even when a cloud service promises to delete files after an hour, the raw media still travels over the network, sits in temporary storage or CDN caches, and exposes sensitive scenes (children, medical environments, protest footage, or private IDs) to third-party infrastructure.",
      },
      {
        type: "heading",
        level: 2,
        id: "cloud-vs-local-comparison",
        text: "Cloud upload editors vs. 100% on-device browser tools",
      },
      {
        type: "table",
        headers: ["Capability", "Cloud Face Blur Site", "On-Device Browser App (Maskit)"],
        rows: [
          [
            "Raw file transmission",
            "Uploaded to remote servers",
            "Never leaves your device",
          ],
          [
            "Server retention / breach risk",
            "Depends on provider policy & logs",
            "Zero server storage or image API",
          ],
          [
            "Speed & file size limits",
            "Wait for upload & download queues",
            "Instant local RAM & GPU/WASM processing",
          ],
          [
            "Account & watermark traps",
            "Often requires sign-in or paid export",
            "No sign-up, no watermarks, free",
          ],
          [
            "Offline capability",
            "Fails without internet",
            "Works locally once loaded",
          ],
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "how-local-browser-ai-works",
        text: "How modern browsers run face detection and video export locally",
      },
      {
        type: "list",
        items: [
          {
            title: "WebAssembly (WASM) face detection",
            text: "Maskit runs on-device MediaPipe vision models compiled to WebAssembly right inside your browser tab, detecting faces in milliseconds without an API call.",
          },
          {
            title: "HTML5 Canvas pixel rendering",
            text: "Blurring, pixelation, emoji overlays, and solid covers are composited locally on your device and written into a clean export file.",
          },
          {
            title: "Browser WebCodecs for video",
            text: "For MP4 and WebM clips, frames are decoded, tracked per person, masked, and re-encoded with audio preserved directly on your CPU/GPU.",
          },
        ],
      },
      {
        type: "callout",
        variant: "privacy",
        title: "Simple way to verify any 'no-upload' claim",
        text: "Open your browser's Network DevTools tab, load the page, and drop a test image. In a true client-side editor like [Maskit](/), zero image or video bytes leave your machine.",
      },
    ],
    faqs: [
      {
        question: "Does Maskit work if I disconnect from Wi-Fi after loading the page?",
        answer:
          "Yes. Because the MediaPipe model and WebAssembly runtime load into your browser, you can turn off your connection and still detect, mask, and export photos locally.",
      },
      {
        question: "Are my filenames or thumbnails logged for analytics?",
        answer:
          "No. Maskit has no upload endpoint and never reads, logs, or stores your photos, videos, filenames, or detected faces.",
      },
    ],
  },
  {
    slug: "blur-faces-in-social-videos-guide",
    title: "How to Blur Faces in Reels, Shorts, and TikTok Videos Without Losing Audio",
    description:
      "A step-by-step workflow for tracking moving faces across video frames, keeping yourself visible while masking bystanders, and exporting MP4/WebM locally.",
    category: "Video & Creators",
    publishedAt: "2026-12-04",
    updatedAt: "2026-12-05",
    readingTime: "6 min read",
    keywords: [
      "blur faces in video online",
      "blur faces tiktok reels shorts",
      "track moving faces video",
      "blur background people video keep audio",
      "private video face masking",
    ],
    ogChips: [
      "Per-Person Tracking",
      "Keep Original Audio",
      "MP4 & WebM Export",
      "Timeline Control",
    ],
    cta: {
      title: "Track and mask faces in your next video clip locally",
      description:
        "Open Maskit Video Masking to detect recurring faces, toggle who stays visible, and export MP4 or WebM with original audio intact.",
      href: "/video",
      label: "Open Video Masking",
    },
    blocks: [
      {
        type: "paragraph",
        text: "Blurring a face in a still photo takes two clicks. But in a 30-second Reel, TikTok, or YouTube Short, people walk across the frame, turn their heads, and enter or leave the shot. Manually keyframing blur boxes frame by frame in a heavy desktop NLE quickly turns a simple edit into a chore.",
      },
      {
        type: "heading",
        level: 2,
        id: "why-creators-mask-video-faces",
        text: "Common video moments where selective face masking saves the clip",
      },
      {
        type: "list",
        items: [
          {
            title: "Street interviews and travel vlogs",
            text: "Keep the speaker or host completely sharp while blurring passersby walking behind them.",
          },
          {
            title: "Gym, classroom, and event clips",
            text: "Mask other gym-goers or students in the background without cropping out half your frame.",
          },
          {
            title: "Dashcam, doorbell, and incident footage",
            text: "Share context or road events online while obscuring bystanders and unrelated drivers.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "step-by-step-video-workflow",
        text: "Step-by-step: Masking faces in video without losing audio",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "Open the video locally",
            text: "Drop an MP4 or WebM clip into [Maskit Video Masking](/video). Your browser decodes frames locally without waiting on a server upload.",
          },
          {
            title: "Run automatic per-person tracking",
            text: "On-device face detection scans frames and groups recurring appearances into individual person tracks.",
          },
          {
            title: "Toggle who stays visible and pick styles",
            text: "Uncheck yourself or consenting guests so they remain unmasked, and assign blur, pixelation, emoji, or solid covers per person.",
          },
          {
            title: "Review edge frames on the timeline",
            text: "Scrub through quick turns or partial occlusions in the timeline and fine-tune boxes before rendering.",
          },
          {
            title: "Export MP4 or WebM with audio intact",
            text: "Render locally via WebCodecs, keeping your original synchronized voiceover, ambient sound, or music untouched.",
          },
        ],
      },
      {
        type: "callout",
        variant: "tip",
        title: "Creator tip: Mix styles for clarity",
        text: "Use subtle Gaussian blur for distant background walkers and a clean emoji or pixel mosaic when someone crosses close to the lens. Both stay anchored to the person's track.",
      },
    ],
    faqs: [
      {
        question: "Will exporting a blurred video remove or desync my audio?",
        answer:
          "No. Maskit preserves the original audio track alongside your masked video stream when exporting MP4 or WebM locally.",
      },
      {
        question: "Can I leave myself unblurred while masking everyone else in a video?",
        answer:
          "Yes. Because detections are grouped into per-person tracks, you can toggle any individual track off while keeping masks enabled for everyone else.",
      },
    ],
  },
];
