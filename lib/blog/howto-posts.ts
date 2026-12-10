import type { BlogPost } from "./types";

/** Step-by-step guides, one per search people actually type. */
export const HOWTO_POSTS: readonly BlogPost[] = [
  {
    slug: "how-to-pixelate-a-face-in-a-photo",
    title: "How to Pixelate a Face in a Photo (Free, No Upload)",
    description:
      "Pixelate one face or every face in a photo right in your browser. Pick the block size, keep the people you want visible, and download a clean PNG or JPEG.",
    category: "Security & Redaction",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readingTime: "4 min read",
    keywords: [
      "pixelate face in photo",
      "pixelate face online free",
      "how to pixelate a face",
      "mosaic face photo",
      "censor face in picture",
    ],
    ogChips: ["Pixelate", "Pick Each Face", "No Upload", "PNG or JPEG"],
    cta: {
      title: "Pixelate a face in your photo now",
      description:
        "Drop a photo into Maskit. Faces are found on your device, and you can pixelate them and download the result without uploading anything.",
      href: "/#upload",
      label: "Pixelate a photo free",
    },
    blocks: [
      {
        type: "paragraph",
        text: "Pixelating a face turns it into a grid of big colored squares. It's the classic \"news report\" look, and it's one of the quickest ways to hide someone before you share a photo.",
      },
      {
        type: "paragraph",
        text: "You don't need Photoshop or an app for this. You can do it in your browser with [Maskit](/), and your photo never leaves your device.",
      },
      {
        type: "heading",
        level: 2,
        id: "steps",
        text: "How to pixelate a face, step by step",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "Open your photo",
            text: "Go to [Maskit](/) and drop in a JPEG, PNG, or WebP photo. Faces are found automatically, and every face starts out hidden.",
          },
          {
            title: "Choose Pixelate",
            text: "In the Effect style panel, pick Pixelate. Every hidden face switches to blocks right away.",
          },
          {
            title: "Set the block size",
            text: "Drag the Block size slider. A higher value means bigger blocks and less detail left behind.",
          },
          {
            title: "Keep the people you want visible",
            text: "Untick a face in the list, or click the eye icon on its box, to leave that person as they are.",
          },
          {
            title: "Add any face that was missed",
            text: "Click Add face and drag a box over it. Small, turned-away, or blurry faces sometimes need this.",
          },
          {
            title: "Check and download",
            text: "Use Before / After to compare, then download a PNG or JPEG at the original size.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "how-big-should-the-blocks-be",
        text: "How big should the blocks be?",
      },
      {
        type: "paragraph",
        text: "Bigger is safer. With small blocks, the eyes, nose, and mouth still show through as shapes, and someone who knows the person may still recognize them.",
      },
      {
        type: "paragraph",
        text: "A good rule: if you squint at the result and can still tell who it is, the blocks are too small. We go into why in [Can AI unblur pixelated faces?](/blog/can-ai-unblur-pixelated-faces).",
      },
      {
        type: "callout",
        variant: "tip",
        title: "Want it fully gone?",
        text: "Pixelation hides a face well when the blocks are big. If you want no detail left at all, switch that face to Solid or to an [emoji](/blog/put-emoji-over-face-in-photo) instead.",
      },
      {
        type: "heading",
        level: 2,
        id: "different-effect-per-face",
        text: "Use a different effect for each face",
      },
      {
        type: "paragraph",
        text: "Sometimes you want one person pixelated and another covered with a smiley. Click a face to select it, then switch the style panel from All faces to that face. Any change you make now only applies to that one person.",
      },
      {
        type: "heading",
        level: 2,
        id: "why-in-the-browser",
        text: "Why do this in your browser?",
      },
      {
        type: "paragraph",
        text: "Many \"free online\" editors upload your photo to their server first. That means a stranger's computer gets the unhidden original. Maskit does everything on your own device, and the file you download has its hidden location data (EXIF) removed. More on that in [Browser-only vs. cloud face blur tools](/blog/client-side-vs-cloud-face-blur).",
      },
      {
        type: "paragraph",
        text: "Need to do the same in a clip? The [video tool](/video) tracks each face from frame to frame, so the blocks follow the person as they move.",
      },
    ],
    faqs: [
      {
        question: "Can I pixelate only one face in a group photo?",
        answer:
          "Yes. Untick the faces you want to keep visible, or select one face and switch the style panel to that face, so only that person is pixelated.",
      },
      {
        question: "Is pixelating a face safe enough?",
        answer:
          "With big blocks it hides a face well for everyday sharing. Small blocks can leave enough shape for people to recognize someone. For no detail at all, use a solid cover or an emoji.",
      },
      {
        question: "Does my photo get uploaded anywhere?",
        answer:
          "No. Face detection and pixelation run in your browser, and the downloaded file has its EXIF metadata removed.",
      },
    ],
  },
  {
    slug: "put-emoji-over-face-in-photo",
    title: "How to Put an Emoji Over a Face in a Photo",
    description:
      "Cover faces with a smiley, sunglasses, or any of 12 emojis in your browser. Move and resize each emoji, mix effects per person, and download without uploading.",
    category: "Social Media Privacy",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readingTime: "4 min read",
    keywords: [
      "put emoji over face",
      "emoji face cover photo",
      "cover face with emoji",
      "add emoji to face in photo",
      "smiley over face picture",
    ],
    ogChips: ["12 Emojis", "Drag & Resize", "Per Face", "No Upload"],
    cta: {
      title: "Put an emoji over a face now",
      description:
        "Drop a photo into Maskit. Each face gets an emoji automatically, and you can move, resize, or swap it before you download.",
      href: "/#upload",
      label: "Add emojis to a photo",
    },
    blocks: [
      {
        type: "paragraph",
        text: "An emoji over a face is the friendliest way to hide someone. The photo still feels warm and fun, but nobody can see who's under the smiley.",
      },
      {
        type: "paragraph",
        text: "It's how a lot of parents share kids' photos, and how people post group shots when not everyone wants to be online. Here's how to do it in a minute, with nothing to install.",
      },
      {
        type: "heading",
        level: 2,
        id: "steps",
        text: "How to cover a face with an emoji",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "Open your photo",
            text: "Go to [Maskit](/) and drop in your photo. Faces are found on your device, and each one gets an emoji right away.",
          },
          {
            title: "Pick your emoji",
            text: "Choose from 12 emojis in the side panel, like 😊, 😎, 🥳, or 🤖. It changes on every face at once.",
          },
          {
            title: "Make it bigger or smaller",
            text: "Use the Emoji size slider for all faces. To change just one, use the − and + buttons on that face's label, pinch with two fingers, or hold Ctrl and scroll over it.",
          },
          {
            title: "Move it into place",
            text: "Drag the emoji with your mouse or finger. Handy when a head is tilted or partly turned.",
          },
          {
            title: "Download",
            text: "Pick PNG or JPEG and download. The emoji is baked into the image, so it can't be peeled off later.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "different-emoji-per-person",
        text: "Give each person their own emoji",
      },
      {
        type: "paragraph",
        text: "Click a face, then switch the style panel from All faces to that face. Now you can give your friend 😎 and your cousin 🥳. You can even use an emoji on one face and [pixelation](/blog/how-to-pixelate-a-face-in-a-photo) on another.",
      },
      {
        type: "heading",
        level: 2,
        id: "keep-some-faces",
        text: "Keep some faces visible",
      },
      {
        type: "paragraph",
        text: "Every face starts hidden, so nothing slips through by accident. To show someone, untick them in the face list or click the eye icon on their box. To remove an emoji you just added, click the × on its label.",
      },
      {
        type: "callout",
        variant: "tip",
        title: "Make sure it covers the whole face",
        text: "An emoji that only covers the middle of a face can leave the hairline, ears, or jaw showing. Make it big enough that you can't tell who it is.",
      },
      {
        type: "heading",
        level: 2,
        id: "videos",
        text: "Emojis on faces in videos",
      },
      {
        type: "paragraph",
        text: "The [video tool](/video) works the same way. Each face is tracked across the clip, so the emoji stays on the person as they move. There's a full walkthrough in [How to blur faces in Reels, Shorts, and TikTok](/blog/blur-faces-in-social-videos-guide).",
      },
    ],
    faqs: [
      {
        question: "Can I use a different emoji for each face?",
        answer:
          "Yes. Select a face, switch the style panel to that face, and pick a different emoji. The other faces keep theirs.",
      },
      {
        question: "Can I move or resize the emoji?",
        answer:
          "Yes. Drag it to move it. Resize it with the − and + buttons on its label, by pinching, by holding Ctrl and scrolling, or with the size slider.",
      },
      {
        question: "Can someone remove the emoji from my downloaded photo?",
        answer:
          "No. The emoji is drawn into the image itself when you download, so there's no separate layer to delete.",
      },
    ],
  },
  {
    slug: "blur-child-face-before-posting",
    title: "How to Blur Your Child's Face Before Posting Online",
    description:
      "Share family and school photos without showing your child's face. A simple routine to hide kids' faces, check the background, and strip location data before you post.",
    category: "Social Media Privacy",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readingTime: "5 min read",
    keywords: [
      "blur child face before posting",
      "hide kids faces in photos",
      "blur child face online",
      "children photo privacy social media",
      "cover baby face in picture",
    ],
    ogChips: ["Kids' Privacy", "Emoji or Blur", "Location Removed", "No Upload"],
    cta: {
      title: "Hide your child's face before you post",
      description:
        "Drop a family photo into Maskit. Faces are hidden automatically on your device, and you choose who stays visible.",
      href: "/#upload",
      label: "Hide faces in a photo",
    },
    blocks: [
      {
        type: "paragraph",
        text: "You want to share the first day of school, the birthday cake, the goal at the weekend match. You also might not want your child's face out there for good, before they're old enough to have a say.",
      },
      {
        type: "paragraph",
        text: "Hiding their face lets you do both. It takes about a minute, and you can do it without sending the photo to any app or website first.",
      },
      {
        type: "heading",
        level: 2,
        id: "why-hide",
        text: "Why many parents hide their kids' faces",
      },
      {
        type: "list",
        items: [
          {
            title: "Photos are hard to take back",
            text: "Once a photo is posted, people can screenshot it, save it, or repost it. Deleting your post doesn't delete their copies.",
          },
          {
            title: "Faces can be searched",
            text: "There are tools that find other photos of a person from one picture of their face.",
          },
          {
            title: "Kids get a say later",
            text: "Hiding their face now leaves the choice to them when they're older.",
          },
        ],
      },
      {
        type: "paragraph",
        text: "We cover the bigger picture in [Why blurring faces before posting matters](/blog/why-blur-faces-social-media).",
      },
      {
        type: "heading",
        level: 2,
        id: "steps",
        text: "How to hide your child's face, step by step",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "Open the photo",
            text: "Go to [Maskit](/) and drop in the photo. Every face it finds is hidden straight away.",
          },
          {
            title: "Pick a style",
            text: "An emoji keeps the photo cheerful. Blur or pixelation looks more neutral. A solid cover hides the most.",
          },
          {
            title: "Show the people you're happy to share",
            text: "Untick yourself or other adults in the face list if they're fine being seen.",
          },
          {
            title: "Look for faces it missed",
            text: "Small faces in the background, babies held close, or kids looking down can be missed. Click Add face and drag a box over them.",
          },
          {
            title: "Check the rest of the photo",
            text: "Look for school logos, name tags, house numbers, and street signs. Use Add face to box over those too.",
          },
          {
            title: "Download and post",
            text: "Download as PNG or JPEG and post that copy, not the original.",
          },
        ],
      },
      {
        type: "callout",
        variant: "privacy",
        title: "Your photo also carries your location",
        text: "Phone photos often store exactly where they were taken. Maskit removes this hidden data from the file you download. See [Hidden EXIF and GPS data in photos](/blog/exif-metadata-gps-photo-privacy) for what's in there.",
      },
      {
        type: "heading",
        level: 2,
        id: "which-style",
        text: "Which style should you use?",
      },
      {
        type: "table",
        headers: ["Style", "Looks like", "Best for"],
        rows: [
          ["Emoji", "A smiley or sunglasses face", "Fun family posts. See [emoji covers](/blog/put-emoji-over-face-in-photo)."],
          ["Blur", "Soft and smudged", "A calm, natural look. Turn the strength up high."],
          ["Pixelate", "Big squares", "A clear \"hidden on purpose\" look. See [pixelation](/blog/how-to-pixelate-a-face-in-a-photo)."],
          ["Solid", "A plain color block", "When you want nothing left to see."],
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "videos",
        text: "School plays and match videos",
      },
      {
        type: "paragraph",
        text: "For clips, use the [video tool](/video). It follows each child's face across the video, and you can keep the original sound.",
      },
    ],
    faqs: [
      {
        question: "Is it safe to post my child's photo if their face is covered?",
        answer:
          "Covering their face removes the most identifying detail. Also check for name tags, school logos, and location details, and post the downloaded copy so the hidden location data is gone.",
      },
      {
        question: "What if a small face in the background isn't detected?",
        answer:
          "Click Add face and drag a box over it. You can also lower the detection filter to catch smaller or less clear faces.",
      },
      {
        question: "Does the photo of my child get uploaded?",
        answer:
          "No. Everything runs in your browser on your own device. The photo is not sent to a server.",
      },
    ],
  },
];
