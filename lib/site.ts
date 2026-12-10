/**
 * The one canonical origin for the site. The host redirects the apex
 * (maskit.space) to www with a 308, so every canonical tag, sitemap URL
 * and structured-data URL must use www or Google sees redirecting URLs.
 */
export const SITE_URL = "https://www.maskit.space";
