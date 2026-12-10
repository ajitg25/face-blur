import type { BlogPost } from "./types";

/** Behind-the-scenes posts on how Maskit works, written from the build. */
export const ENGINEERING_POSTS: readonly BlogPost[] = [
  {
    slug: "how-face-tracking-works-in-the-browser",
    title: "How We Track Faces Across Video Frames in the Browser",
    description:
      "A plain-English look at how Maskit turns face detections into one steady track per person, fills short gaps, handles people crossing paths, and flags the moments it's unsure about.",
    category: "How It Works",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    readingTime: "7 min read",
    keywords: [
      "face tracking in browser",
      "track faces across video frames",
      "javascript face tracking",
      "blur moving face in video",
      "client-side video face detection",
    ],
    ogChips: ["Face Tracking", "In the Browser", "No Server", "How It Works"],
    cta: {
      title: "See the tracking on your own clip",
      description:
        "Drop a short video into Maskit. Each face gets its own track, and you can check the moments marked Review before you export.",
      href: "/video",
      label: "Try video face tracking",
    },
    blocks: [
      {
        type: "paragraph",
        text: "Finding a face in one photo is the easy part. A video is harder. The same person turns their head, walks behind someone, leaves the frame, and comes back. If you hide faces frame by frame, the mask flickers on and off, and people get mixed up.",
      },
      {
        type: "paragraph",
        text: "What you actually want is one steady \"Face 2\" from the start of the clip to the end, so you can give that person one emoji and know it stays on them. This post explains how [Maskit's video tool](/video) does that, all inside your browser, with no server.",
      },
      {
        type: "heading",
        level: 2,
        id: "step-1-find-faces",
        text: "Step 1: Find faces in a few frames per second",
      },
      {
        type: "paragraph",
        text: "We don't run face detection on every single frame. For clips up to 45 seconds, we look at 4 frames per second. Longer clips get 3 per second. Each frame is shrunk so its longest side is at most 720 pixels before we look for faces.",
      },
      {
        type: "paragraph",
        text: "That's a trade. Fewer frames means the scan finishes sooner on a normal laptop or phone. The cost is that we have to fill in what happens between those frames ourselves. That's what the rest of this post is about.",
      },
      {
        type: "paragraph",
        text: "For every face found, we keep three things: the box around it, how confident the detector is, and a tiny \"fingerprint\" of what it looks like.",
      },
      {
        type: "heading",
        level: 2,
        id: "step-2-fingerprint",
        text: "Step 2: A tiny fingerprint for each face",
      },
      {
        type: "paragraph",
        text: "The fingerprint is simple. We shrink the face down to an 8 by 8 pixel picture and keep its colors. That's it. It's not face recognition, and it can't tell you who someone is.",
      },
      {
        type: "paragraph",
        text: "But it's good enough to tell two people in the same clip apart. Someone in a red cap and someone with dark hair give very different 8 by 8 pictures. We use this later when people cross paths or come back into the shot.",
      },
      {
        type: "heading",
        level: 2,
        id: "step-3-match",
        text: "Step 3: Match each new face to the right person",
      },
      {
        type: "paragraph",
        text: "Now we go through the clip frame by frame. For each person we've already seen, we first guess where their face should be now. If they were moving left, we expect them a bit further left. We keep a smoothed guess of their speed, so one jumpy frame doesn't throw it off.",
      },
      {
        type: "paragraph",
        text: "Then we compare that guess to every face found in the new frame, and give each pair a score. The score goes up when:",
      },
      {
        type: "list",
        items: [
          {
            title: "The boxes overlap",
            text: "The new face sits where we expected it.",
          },
          {
            title: "The centers are close",
            text: "Even if the boxes don't overlap much, the face is near the guess.",
          },
          {
            title: "The fingerprints look alike",
            text: "Same colors, so probably the same person.",
          },
          {
            title: "The size is similar",
            text: "A face doesn't usually double in size between two frames.",
          },
        ],
      },
      {
        type: "paragraph",
        text: "We then hand out matches starting with the highest score. Once a person or a face is taken, it's out. Any face left over starts a new person.",
      },
      {
        type: "heading",
        level: 2,
        id: "step-4-gaps",
        text: "Step 4: Fill short gaps",
      },
      {
        type: "paragraph",
        text: "Faces go missing all the time. Someone turns away, a hand covers their face, or the detector just misses one frame. If we did nothing, the mask would blink off and show the face for a moment. That's exactly what you don't want.",
      },
      {
        type: "paragraph",
        text: "So when a person disappears for less than about 0.85 seconds and then shows up again, we draw boxes in between, sliding smoothly from where they were to where they reappeared. Those filled-in boxes are marked as uncertain, so you know they're our best guess.",
      },
      {
        type: "callout",
        variant: "tip",
        title: "Why the mask lines up between samples",
        text: "During playback and export, we also slide the box smoothly between the frames we checked. So even though we only looked 4 times a second, the mask moves with the face on every frame of the video.",
      },
      {
        type: "heading",
        level: 2,
        id: "step-5-crossing-and-reentry",
        text: "Step 5: People crossing paths and coming back",
      },
      {
        type: "paragraph",
        text: "Two tricky moments break simple trackers:",
      },
      {
        type: "list",
        items: [
          {
            title: "Crossing paths",
            text: "Two people walk past each other. For a moment both are near the same spot, and the box guesses get muddled. Here the fingerprint does the heavy lifting: the red cap stays with the red cap.",
          },
          {
            title: "Leaving and coming back",
            text: "Someone walks out of the shot and returns a few seconds later. After more than about 1.25 seconds away, position alone isn't trustworthy, so we only reconnect them if the fingerprint is a strong match. We stop trying after 15 seconds.",
          },
        ],
      },
      {
        type: "paragraph",
        text: "We also let the fingerprint change slowly over time, but only on clear, confident frames. That way it keeps up with lighting changes without getting polluted during a messy crossing.",
      },
      {
        type: "heading",
        level: 2,
        id: "step-6-review",
        text: "Step 6: Say when we're not sure",
      },
      {
        type: "paragraph",
        text: "This is the part I care about most. A tracker that's quietly wrong is worse than one that admits doubt, because a wrong match can show someone's face in the exported video.",
      },
      {
        type: "paragraph",
        text: "So we mark a moment as uncertain when a face was filled in, when someone came back after a gap, when two people were crossing, or when the detector itself wasn't confident. Those moments show up as Review in the face list and as yellow boxes on the video. The Jump button takes you straight to the first one.",
      },
      {
        type: "paragraph",
        text: "From there you can fix it yourself: redraw the box at that moment, remove a wrong detection, or merge two tracks that are really the same person.",
      },
      {
        type: "heading",
        level: 2,
        id: "cleanup",
        text: "Cleaning up false alarms",
      },
      {
        type: "paragraph",
        text: "Detectors sometimes see a face in a poster, a pattern, or a shadow for a single frame. A real face sticks around. So if a \"person\" only shows up once and the detector wasn't very sure, we drop it. Tracks that last longer need a decent average confidence to stay.",
      },
      {
        type: "heading",
        level: 2,
        id: "why-local",
        text: "Why all of this runs on your device",
      },
      {
        type: "paragraph",
        text: "Every step above happens in your browser tab. The video is never uploaded, which matters when the whole point is to hide people's faces. We wrote more about that choice in [Browser-only vs. cloud face blur tools](/blog/client-side-vs-cloud-face-blur).",
      },
      {
        type: "paragraph",
        text: "If you want the step-by-step for using it, see [How to blur faces in Reels, Shorts, and TikTok](/blog/blur-faces-in-social-videos-guide). And if you're curious how the emoji stays glued to a moving face, that's in [How we keep an emoji stuck to a moving face](/blog/emoji-that-follows-a-moving-face).",
      },
    ],
    faqs: [
      {
        question: "Does Maskit use face recognition to track people?",
        answer:
          "No. It matches faces using their position, size, movement, and a tiny 8 by 8 color fingerprint. That's enough to tell people in one clip apart, but it can't identify who anyone is.",
      },
      {
        question: "What happens if the tracker mixes two people up?",
        answer:
          "Moments it's unsure about are marked Review. You can jump to them, redraw the box, remove a wrong detection, or merge two tracks.",
      },
      {
        question: "Is my video uploaded for tracking?",
        answer:
          "No. Detection and tracking both run in your browser on your own device.",
      },
    ],
  },
  {
    slug: "emoji-that-follows-a-moving-face",
    title: "How We Keep an Emoji Stuck to a Moving Face",
    description:
      "Dragging an emoji on a photo is easy. Keeping it in the right spot while a face moves and grows in a video is not. Here's the small idea that made it work.",
    category: "How It Works",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    readingTime: "5 min read",
    keywords: [
      "emoji follows face in video",
      "move emoji on face video",
      "emoji face tracking",
      "resize emoji over face",
      "emoji face cover video",
    ],
    ogChips: ["Emoji Tracking", "Drag & Resize", "Photos & Video", "How It Works"],
    cta: {
      title: "Try moving an emoji on your own video",
      description:
        "Drop a clip into Maskit, drag an emoji into place once, and watch it stay on the face for the whole video.",
      href: "/video",
      label: "Try it on a video",
    },
    blocks: [
      {
        type: "paragraph",
        text: "In Maskit you can drag an emoji to nudge it over a face, and pinch or Ctrl+scroll to make it bigger. On a photo, that's simple. Nothing moves after you let go.",
      },
      {
        type: "paragraph",
        text: "On a video it's a different story. You place the emoji once, on one frame. Then the person walks toward the camera, their face gets twice as big, and they move across the screen. The emoji has to stay in the same spot on their face the whole time.",
      },
      {
        type: "heading",
        level: 2,
        id: "the-obvious-way",
        text: "The obvious way doesn't work",
      },
      {
        type: "paragraph",
        text: "The first idea is to remember how far you dragged it in pixels. Say you pulled the emoji 30 pixels up, so it also covers the forehead.",
      },
      {
        type: "paragraph",
        text: "That's fine while the face stays the same size. But when the person walks closer and their face is twice as big, 30 pixels is now only a small nudge. When they walk away and the face shrinks, 30 pixels might push the emoji right off their head.",
      },
      {
        type: "heading",
        level: 2,
        id: "the-fix",
        text: "The fix: remember it as a share of the face",
      },
      {
        type: "paragraph",
        text: "Instead of pixels, we save the nudge as a fraction of the face's size. \"30 pixels up on a 100-pixel face\" is saved as \"0.3 of the face height up\".",
      },
      {
        type: "paragraph",
        text: "Then, on every frame, we turn it back into pixels using the face's size in that frame. On a 200-pixel face, 0.3 becomes 60 pixels. On a 50-pixel face, it becomes 15. The emoji stays in the same place on the face, no matter how close the person is.",
      },
      {
        type: "table",
        headers: ["Face height in frame", "Saved nudge", "Nudge on screen"],
        rows: [
          ["100 px", "0.3 up", "30 px up"],
          ["200 px (walked closer)", "0.3 up", "60 px up"],
          ["50 px (walked away)", "0.3 up", "15 px up"],
        ],
      },
      {
        type: "paragraph",
        text: "Size works the same way. The emoji's size is always worked out from the face box in that frame, and your resize is saved as a multiplier on top, from 0.4× to 4×. So a bigger face automatically gets a bigger emoji.",
      },
      {
        type: "callout",
        variant: "tip",
        title: "Photos keep it simple",
        text: "On a photo the face never changes size, so there we just save the nudge in pixels. Same tools, two ways of remembering, each one picked for what it's editing.",
      },
      {
        type: "heading",
        level: 2,
        id: "what-you-see-is-what-you-export",
        text: "What you see is what you export",
      },
      {
        type: "paragraph",
        text: "A quiet bug in tools like this: the preview and the export do the maths slightly differently, so the emoji you lined up perfectly ends up a bit off in the downloaded file.",
      },
      {
        type: "paragraph",
        text: "We avoid that by using one function for both. The same code that draws the preview also draws the exported video. It's also the same code that decides where the clickable box over the emoji goes, so the thing you grab is always exactly where the emoji is.",
      },
      {
        type: "heading",
        level: 2,
        id: "small-details",
        text: "The small details that made it feel right",
      },
      {
        type: "list",
        items: [
          {
            title: "The box follows the emoji",
            text: "Our first version left the grab box on the face after you moved the emoji. If you dragged the emoji away, you couldn't grab it again. Now the box moves with it.",
          },
          {
            title: "You can't drag it off the video",
            text: "Also learned the hard way. We stop the emoji's center at the edge of the frame so it can't get lost.",
          },
          {
            title: "Grabbing pauses the video",
            text: "Trying to place an emoji on a moving target is frustrating. As soon as you grab it, playback pauses.",
          },
          {
            title: "A little extra room to grab",
            text: "For pinch and Ctrl+scroll, the area you can aim at is a bit bigger than the emoji itself, so you don't have to be precise.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "one-editor-two-modes",
        text: "One editor, two modes",
      },
      {
        type: "paragraph",
        text: "We first built these tools for photos only, then realised video needed exactly the same thing. Rather than build it twice, the photo and video editors now share the same face boxes, emoji buttons, and pinch and scroll handling. The only difference is what's underneath: a still image or a moving video.",
      },
      {
        type: "paragraph",
        text: "The tracking that makes the face box move in the first place is its own story, in [How we track faces across video frames in the browser](/blog/how-face-tracking-works-in-the-browser). For the how-to version, see [How to put an emoji over a face in a photo](/blog/put-emoji-over-face-in-photo).",
      },
    ],
    faqs: [
      {
        question: "Will the emoji stay on the face if the person moves closer?",
        answer:
          "Yes. Its position and size are saved relative to the face, so they scale with the face in every frame.",
      },
      {
        question: "Can I move the emoji differently for each person?",
        answer:
          "Yes. Each face has its own emoji position and size, so you can adjust one without touching the others.",
      },
      {
        question: "Does the exported video match the preview?",
        answer:
          "Yes. The preview and the export use the same drawing code, so the emoji lands in the same place in both.",
      },
    ],
  },
];
