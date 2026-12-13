import { SITE_URL } from "@/lib/site";
interface JsonLdProps {
  data: Record<string, unknown> | Record<string, unknown>[];
}

interface WebAppSchemaInput {
  name: string;
  url: string;
  description: string;
  browserRequirements: string;
  featureList?: string[];
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface HowToStepEntry {
  name: string;
  text: string;
  url?: string;
}

interface HowToSchemaInput {
  name: string;
  description: string;
  url: string;
  steps: readonly HowToStepEntry[];
}

export interface BreadcrumbEntry {
  name: string;
  item: string;
}

interface ArticleSchemaInput {
  headline: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified?: string;
  image?: string;
  keywords?: readonly string[];
  section?: string;
}

/** Builds Schema.org Organization structured data for Maskit. */
export function createOrganizationSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Maskit",
    url: SITE_URL,
    logo: `${SITE_URL}/icon.png`,
    description:
      "Free, browser-based photo and video face anonymizer with 100% local on-device processing.",
    sameAs: ["https://x.com/unfiltered_ajit"],
  };
}

/** Builds Schema.org WebApplication structured data for a Maskit tool page. */
export function createWebAppSchema({
  name,
  url,
  description,
  browserRequirements,
  featureList,
}: WebAppSchemaInput): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    url,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any",
    browserRequirements,
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description,
    ...(featureList ? { featureList } : {}),
  };
}

/** Builds Schema.org FAQPage structured data from visible FAQ entries. */
export function createFaqSchema(
  entries: readonly FaqEntry[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.answer,
      },
    })),
  };
}

/** Builds Schema.org HowTo structured data for step-by-step workflows. */
export function createHowToSchema({
  name,
  description,
  url,
  steps,
}: HowToSchemaInput): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    description,
    url,
    step: steps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.name,
      text: step.text,
      ...(step.url ? { url: step.url } : {}),
    })),
  };
}

/** Builds Schema.org BreadcrumbList structured data for sub-routes. */
export function createBreadcrumbSchema(
  items: readonly BreadcrumbEntry[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: entry.item,
    })),
  };
}

/** Builds Schema.org BlogPosting structured data for editorial guide pages. */
export function createArticleSchema({
  headline,
  description,
  url,
  datePublished,
  dateModified,
  image,
  keywords,
  section,
}: ArticleSchemaInput): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline,
    description,
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    datePublished,
    dateModified: dateModified ?? datePublished,
    ...(image ? { image: [image] } : {}),
    ...(section ? { articleSection: section } : {}),
    ...(keywords?.length ? { keywords: keywords.join(", ") } : {}),
    author: {
      "@type": "Organization",
      name: "Maskit",
      url: `${SITE_URL}`,
    },
    publisher: {
      "@type": "Organization",
      name: "Maskit",
      url: `${SITE_URL}`,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icon.png`,
      },
    },
  };
}

/** Renders a serialized JSON-LD structured data script tag. */
export function JsonLd({ data }: JsonLdProps) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
