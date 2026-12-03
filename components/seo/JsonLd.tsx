interface JsonLdProps {
  data: Record<string, unknown>;
}

interface WebAppSchemaInput {
  name: string;
  url: string;
  description: string;
  browserRequirements: string;
  featureList?: string[];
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
