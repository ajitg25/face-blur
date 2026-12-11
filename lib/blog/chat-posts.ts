import type { BlogPost } from "./types";

/** Posts about Maskit's anonymous stranger chat. */
export const CHAT_POSTS: readonly BlogPost[] = [
  {
    slug: "talk-to-strangers-online-anonymously",
    title: "How to Talk to Strangers Online Without Showing Your Face",
    description:
      "Chat one to one with a random stranger with no sign up and no name. Wear an emoji mask, share photos with your face hidden, and nothing gets stored.",
    category: "Anonymous Chat",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    readingTime: "4 min read",
    featured: true,
    keywords: [
      "talk to strangers online",
      "anonymous chat with strangers",
      "random chat no sign up",
      "chat with strangers without showing face",
      "free anonymous chat",
    ],
    ogChips: ["No Sign Up", "Emoji Mask", "Masked Photos", "Nothing Stored"],
    cta: {
      title: "Talk to a stranger now",
      description:
        "Open Maskit chat, tick the 18+ box, and you're matched with one random person in a few seconds. No account needed.",
      href: "/chat",
      label: "Start an anonymous chat",
    },
    blocks: [
      {
        type: "paragraph",
        text: "Sometimes you just want to talk to someone new. Not your friends, not your followers, just a random person who doesn't know who you are. The problem is that most chat apps want your phone number, your email, or a profile picture before you can say a word.",
      },
      {
        type: "paragraph",
        text: "[Maskit chat](/chat) works the other way around. You open it, you get matched with one stranger, and you start talking. No account, no name, and no face unless you choose to show it.",
      },
      {
        type: "heading",
        level: 2,
        id: "how-it-works",
        text: "How it works",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "Open the chat",
            text: "Go to [maskit.space/chat](/chat). You get a random emoji as your mask for the session, like a frog or an alien. Don't like it? Tap reroll.",
          },
          {
            title: "Confirm you're 18 or older",
            text: "Tick the box to say you're an adult and that you'll be respectful, then tap find a stranger.",
          },
          {
            title: "Get matched",
            text: "You're paired with one person who is also waiting. If nobody else is around yet, you wait at the front of the line.",
          },
          {
            title: "Talk",
            text: "Send messages, see when they're typing, and tap skip whenever you want someone new.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "photos-without-your-face",
        text: "Share photos without showing your face",
      },
      {
        type: "paragraph",
        text: "This is the part that makes Maskit different. When you pick a photo or take a selfie in the chat, every face in it gets covered with your emoji right on your phone or laptop. You see the result first. You can drag the emoji, swap it for another one, or remove it from a face if you really want to. Only when you tap send it does the masked version go out. The original photo never leaves your device.",
      },
      {
        type: "callout",
        variant: "privacy",
        title: "Nothing is stored",
        text: "Messages and photos pass through live to the other person and are gone when the chat ends. Maskit doesn't keep chat logs, pictures, or names.",
      },
      {
        type: "heading",
        level: 2,
        id: "what-you-should-know",
        text: "What you should know before you start",
      },
      {
        type: "list",
        items: [
          {
            title: "It's text and photos, not video",
            text: "There's no webcam video chat. That keeps things calmer and means nobody sees you unless you send a picture.",
          },
          {
            title: "Links are blocked",
            text: "You can't send links, and links from the other side get removed. Fewer scams, fewer shady redirects.",
          },
          {
            title: "Your country is optional",
            text: "By default the stranger sees a small flag for your country. Turn off show my country before you start and they see a globe instead.",
          },
          {
            title: "Screenshots are always possible",
            text: "Anything you send can be screenshotted. Only share what you'd be fine with a stranger keeping.",
          },
        ],
      },
      {
        type: "paragraph",
        text: "If you want tips on staying safe, read [how to stay safe when chatting with strangers](/blog/stay-safe-chatting-with-strangers).",
      },
    ],
    faqs: [
      {
        question: "Do I need an account to chat with strangers on Maskit?",
        answer:
          "No. There's no sign up, no email and no phone number. You open the chat, confirm you're 18 or older, and get matched.",
      },
      {
        question: "Can the other person see my face?",
        answer:
          "Only if you choose to show it. Any photo or selfie you send has every face covered with an emoji on your device first, and you approve it before it's sent.",
      },
      {
        question: "Are my chats saved anywhere?",
        answer:
          "No. Messages pass through live to the other person and disappear when the chat ends. Maskit doesn't store chats, photos or names.",
      },
    ],
  },
  {
    slug: "omegle-alternative-anonymous-chat",
    title: "Omegle Alternative: Anonymous Chat Where Your Face Stays Hidden",
    description:
      "Omegle shut down in November 2023. Maskit chat is a free, no sign up way to talk to random strangers, with emoji masks and photos that hide faces before they're sent.",
    category: "Anonymous Chat",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    readingTime: "4 min read",
    keywords: [
      "omegle alternative",
      "sites like omegle",
      "free omegle alternative",
      "random stranger chat",
      "anonymous chat site",
    ],
    ogChips: ["Free", "No Sign Up", "Emoji Masks", "Text and Photos"],
    cta: {
      title: "Try Maskit chat",
      description:
        "Get matched with a random stranger in a few seconds. Free, no account, and your face stays hidden.",
      href: "/chat",
      label: "Chat with a stranger",
    },
    blocks: [
      {
        type: "paragraph",
        text: "Omegle shut down in November 2023 after running for about 14 years. A lot of people still miss the simple idea behind it: open a page, get paired with a random person, and see where the conversation goes.",
      },
      {
        type: "paragraph",
        text: "[Maskit chat](/chat) keeps that simple idea but changes a few things that made random chat feel risky. Here's how it compares, including what it doesn't do.",
      },
      {
        type: "heading",
        level: 2,
        id: "what-is-the-same",
        text: "What feels the same",
      },
      {
        type: "list",
        items: [
          {
            text: "One random stranger at a time.",
          },
          {
            text: "No account. You open the page and start.",
          },
          {
            text: "Skip whenever you want and get matched with someone new.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "what-is-different",
        text: "What's different",
      },
      {
        type: "table",
        headers: ["", "Maskit chat"],
        rows: [
          ["Video", "No webcam video. Text and photos only."],
          ["Your face", "Hidden. Faces in any photo you send are covered with an emoji on your device first."],
          ["Identity", "A random emoji mask, plus an optional country flag."],
          ["Links", "Blocked in both directions."],
          ["Incoming photos", "Blurred until you tap to view."],
          ["Chat history", "Not stored. Gone when the chat ends."],
          ["Age", "You confirm you're 18 or older before you start."],
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "why-no-video",
        text: "Why no video?",
      },
      {
        type: "paragraph",
        text: "Live webcam chat with strangers is where a lot of the worst experiences on random chat sites happened. Text and masked photos let you have a real conversation without putting your face on camera for someone you've never met.",
      },
      {
        type: "callout",
        variant: "warning",
        title: "Be honest with yourself about the risks",
        text: "Any chat with strangers can go badly. Maskit's report button ends the chat and stops you being matched with that person again in your current session, but it isn't a permanent ban. Leave any chat that makes you uncomfortable.",
      },
      {
        type: "paragraph",
        text: "New to this? Read [how to talk to strangers online without showing your face](/blog/talk-to-strangers-online-anonymously) for a quick walkthrough.",
      },
    ],
    faqs: [
      {
        question: "Is Maskit chat free?",
        answer:
          "Yes. It's free and there's no account or sign up.",
      },
      {
        question: "Does Maskit have video chat like Omegle did?",
        answer:
          "No. Maskit chat is text and photos only. Faces in photos are covered with an emoji before they're sent, so nobody sees your face unless you decide to remove the mask.",
      },
      {
        question: "Is Maskit chat for adults only?",
        answer:
          "Yes. You confirm you're 18 or older before you can start chatting.",
      },
    ],
  },
  {
    slug: "send-selfie-without-showing-face",
    title: "How to Send a Selfie Without Showing Your Face",
    description:
      "Take a selfie and cover your face with an emoji before you send it. Works in Maskit chat, and for any other app you can mask the photo first and then share it.",
    category: "Anonymous Chat",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    readingTime: "3 min read",
    keywords: [
      "send selfie without showing face",
      "hide face in selfie",
      "emoji over face selfie",
      "selfie without face",
      "cover face in photo before sending",
    ],
    ogChips: ["Selfie", "Emoji Over Face", "Approve First", "No Upload"],
    cta: {
      title: "Send a masked selfie",
      description:
        "Open Maskit chat, tap the camera, and your face is covered with an emoji before anything is sent.",
      href: "/chat",
      label: "Open the chat",
    },
    blocks: [
      {
        type: "paragraph",
        text: "You want to share what you're wearing, where you are, or just that you're real, but you don't want a stranger to see your face. The easy fix is to put an emoji over it before the photo leaves your phone.",
      },
      {
        type: "heading",
        level: 2,
        id: "in-maskit-chat",
        text: "In Maskit chat",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "Tap the camera button",
            text: "It's next to the message box in [Maskit chat](/chat). Your front camera opens. On phones with two cameras you can flip to the back one.",
          },
          {
            title: "Snap the photo",
            text: "Tap the big round button. The camera turns off straight away.",
          },
          {
            title: "Check the preview",
            text: "Every face Maskit finds is already covered with your emoji. Drag it if it's a little off, or pick a different emoji.",
          },
          {
            title: "Send it",
            text: "Tap send it. Only the masked photo goes out. The original stays on your device.",
          },
        ],
      },
      {
        type: "callout",
        variant: "tip",
        title: "Look at the preview before you send",
        text: "Face detection can miss a face that's turned away, very small, or partly covered. If it says no faces found, check the photo closely before sending.",
      },
      {
        type: "heading",
        level: 2,
        id: "in-other-apps",
        text: "For WhatsApp, Instagram or any other app",
      },
      {
        type: "paragraph",
        text: "Open the [Maskit photo tool](/) instead. Drop in your selfie, pick the emoji style, and download the result. Then share that file in any app you like. It also strips the location data from the photo, which is worth doing anyway. Read more about that in our guide to [EXIF metadata and GPS privacy](/blog/exif-metadata-gps-photo-privacy).",
      },
      {
        type: "paragraph",
        text: "If you'd rather blur or pixelate than use an emoji, see [how to put an emoji over a face in a photo](/blog/put-emoji-over-face-in-photo) and [how to pixelate a face](/blog/how-to-pixelate-a-face-in-a-photo).",
      },
    ],
    faqs: [
      {
        question: "Does my original selfie get uploaded?",
        answer:
          "No. The face is covered on your device, and only the masked version is sent. The original never leaves your phone or computer.",
      },
      {
        question: "Can I move the emoji if it doesn't cover my face?",
        answer:
          "Yes. In the preview you can drag the emoji, swap it for another one, or remove it from a face before sending.",
      },
    ],
  },
  {
    slug: "stay-safe-chatting-with-strangers",
    title: "How to Stay Safe When Chatting With Strangers Online",
    description:
      "Simple habits that keep random chats fun: what not to share, how to spot a scam, why photos need care, and what the report button can and can't do.",
    category: "Anonymous Chat",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    readingTime: "4 min read",
    keywords: [
      "safe chat with strangers",
      "anonymous chat safety tips",
      "how to stay safe online chatting",
      "talking to strangers online safety",
      "random chat safety",
    ],
    ogChips: ["Don't Overshare", "Spot Scams", "Mask Photos", "Leave Anytime"],
    cta: {
      title: "Chat with your face hidden",
      description:
        "Maskit chat blocks links, blurs incoming photos until you tap, and masks faces in anything you send.",
      href: "/chat",
      label: "Start chatting",
    },
    blocks: [
      {
        type: "paragraph",
        text: "Talking to strangers can be fun, and most people you meet are just bored or curious like you. A few simple habits keep it that way.",
      },
      {
        type: "heading",
        level: 2,
        id: "dont-share",
        text: "Don't share these",
      },
      {
        type: "list",
        items: [
          {
            title: "Your full name and social media handles",
            text: "One handle is often enough for someone to find your other accounts, your friends and your photos.",
          },
          {
            title: "Your phone number or email",
            text: "Keep the conversation where it started. Moving to another app is a common first step in scams.",
          },
          {
            title: "Where you live, work or study",
            text: "Even small details like a street name or your school's logo in the background add up.",
          },
          {
            title: "Anything you'd hate to see posted",
            text: "Assume every message and photo can be screenshotted and kept forever.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "spot-scams",
        text: "How to spot a scam",
      },
      {
        type: "list",
        items: [
          {
            text: "They ask you to move to another app very quickly.",
          },
          {
            text: "They send a link, or ask you to visit one. On Maskit links are blocked, so someone trying hard to share one is a red flag.",
          },
          {
            text: "The talk turns to money, gift cards, crypto or a \"great opportunity\".",
          },
          {
            text: "They push for photos, especially ones that show your face or body.",
          },
        ],
      },
      {
        type: "heading",
        level: 2,
        id: "photos",
        text: "Be careful with photos",
      },
      {
        type: "paragraph",
        text: "Photos give away more than you think: your face, your room, the view from your window, and often hidden location data. In [Maskit chat](/chat), faces are covered with an emoji before anything is sent and the location data is removed, but the background is still visible. Look at the whole photo before you send it.",
      },
      {
        type: "callout",
        variant: "warning",
        title: "What the report button does",
        text: "On Maskit, report ends the chat right away and stops you being matched with that person again in your current session. It isn't a permanent ban, because Maskit doesn't keep accounts. If someone makes you uncomfortable, report and move on.",
      },
      {
        type: "heading",
        level: 2,
        id: "leave",
        text: "You can always leave",
      },
      {
        type: "paragraph",
        text: "You don't owe a stranger a polite goodbye. If a chat feels off, tap skip or close the tab. The other person is told you left, and nothing from the chat is kept.",
      },
    ],
    faqs: [
      {
        question: "Is it safe to talk to strangers online?",
        answer:
          "It can be, if you keep personal details to yourself, don't follow links or move to other apps, and leave any chat that feels wrong. Treat everything you send as something a stranger could keep.",
      },
      {
        question: "Does reporting someone on Maskit ban them?",
        answer:
          "Not permanently. Report ends the chat and stops you being matched with them again in your current session. Maskit doesn't have accounts, so there's no profile to ban.",
      },
    ],
  },
];
