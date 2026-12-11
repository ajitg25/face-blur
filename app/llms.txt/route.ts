import { getAllBlogPosts } from "@/lib/blog";
import { HOME_FAQS, VIDEO_FAQS } from "@/lib/faq-data";
import { SITE_URL } from "@/lib/site";

/** Plain-Markdown summary of the site for AI search and answer engines. */
export function GET() {
  const posts = getAllBlogPosts();
  const faq = [...HOME_FAQS, ...VIDEO_FAQS]
    .map((f) => `### ${f.question}\n\n${f.answer}`)
    .join("\n\n");

  const body = `# Maskit

> Free face blur tool for photos and videos that runs entirely in your browser. Faces are detected on your device, hidden with an emoji, blur, pixelation or a solid cover, and exported without uploading anything.

- Price: free, no account, no watermark
- Privacy: photos and videos never leave the device; image exports strip EXIF metadata
- Photos: PNG or JPEG export at original resolution
- Videos: faces are tracked across frames; MP4 or WebM export with the original audio

## Tools

- [Blur faces in photos](${SITE_URL}/): upload a photo, faces are found automatically, pick an effect per face, download.
- [Blur faces in videos](${SITE_URL}/video): upload a video, each face is tracked across frames, pick an effect per face, export.

## About

- [Features](${SITE_URL}/features): masking styles, photo and video options, export formats.
- [How it works](${SITE_URL}/how-it-works): the four steps and what runs on the device.
- [Privacy](${SITE_URL}/privacy): what stays local, EXIF removal, what analytics record.
- [FAQ](${SITE_URL}/faq): common questions about uploads, EXIF, reversing blur and video.

## Guides

${posts.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.description}`).join("\n")}

## FAQ

${faq}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
