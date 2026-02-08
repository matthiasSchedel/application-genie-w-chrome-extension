/**
 * Job page text extraction logic.
 * Extracts readable text from the page, stripping navigation/footer/aside.
 */

const STRIP_SELECTORS = [
  "nav",
  "footer",
  "aside",
  "header",
  '[role="navigation"]',
  '[role="banner"]',
  '[role="contentinfo"]',
  ".cookie-banner",
  "#cookie-banner",
  ".cookie-consent",
  "#cookie-consent",
  "script",
  "style",
  "noscript"
]

const MAX_TEXT_LENGTH = 15_000

export function extractJobText(doc: Document): string {
  // Clone the body so we don't modify the actual page
  const clone = doc.body.cloneNode(true) as HTMLElement

  // Remove navigation, footer, banners, etc.
  for (const selector of STRIP_SELECTORS) {
    const elements = clone.querySelectorAll(selector)
    elements.forEach((el) => el.remove())
  }

  // Try to find the main content area
  const main =
    clone.querySelector("main") ||
    clone.querySelector('[role="main"]') ||
    clone.querySelector("article")

  const container = main || clone

  // Get text content
  let text = container.innerText || container.textContent || ""

  // Clean up excessive whitespace
  text = text
    .replace(/\t/g, " ")
    .replace(/ {2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()

  // Truncate to safe max length
  if (text.length > MAX_TEXT_LENGTH) {
    text = text.slice(0, MAX_TEXT_LENGTH) + "\n\n[Text truncated...]"
  }

  return text
}
