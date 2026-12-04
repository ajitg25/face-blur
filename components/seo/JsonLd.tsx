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
