import type { FaqEntry } from "@/components/seo/JsonLd";

export type BlogCategory =
  | "Social Media Privacy"
  | "Security & Redaction"
  | "Video & Creators"
  | "How It Works"
  | "Metadata & Files"
  | "Anonymous Chat";

export type BlogBlock =
  | {
      type: "heading";
      level: 2 | 3;
      id: string;
      text: string;
    }
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "list";
      ordered?: boolean;
      items: readonly {
        title?: string;
        text: string;
      }[];
    }
  | {
      type: "callout";
      variant: "tip" | "warning" | "privacy";
      title: string;
      text: string;
    }
  | {
      type: "table";
      headers: readonly string[];
      rows: readonly (readonly string[])[];
    };

export interface BlogCta {
  title: string;
  description: string;
  href: string;
  label: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  category: BlogCategory;
  publishedAt: string;
  updatedAt: string;
  readingTime: string;
  featured?: boolean;
  keywords: readonly string[];
  ogChips: readonly string[];
  cta: BlogCta;
  blocks: readonly BlogBlock[];
  faqs: readonly FaqEntry[];
}
