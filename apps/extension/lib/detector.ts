/**
 * Job page detection logic.
 * Checks URL patterns and page content for job-related indicators.
 */

const JOB_URL_PATTERNS = [
  /\/jobs?\//i,
  /\/careers?\//i,
  /\/apply/i,
  /\/positions?\//i,
  /\/vacancies/i,
  /\/openings?\//i,
  /greenhouse\.io/i,
  /lever\.co/i,
  /workable\.com/i,
  /personio\./i,
  /smartrecruiters\.com/i,
  /ashbyhq\.com/i,
  /boards\.greenhouse/i,
  /jobs\.lever/i,
  /myworkdayjobs/i,
  /icims\.com/i,
  /bamboohr\.com\/jobs/i,
  /recruitee\.com/i,
  /breezy\.hr/i,
  /join\.com/i
]

const JOB_HEADING_KEYWORDS = [
  "responsibilities",
  "requirements",
  "qualifications",
  "about the role",
  "what you'll do",
  "what we're looking for",
  "who you are",
  "about this role",
  "job description",
  "role description",
  "your responsibilities",
  "your qualifications",
  "key responsibilities",
  "minimum qualifications",
  "preferred qualifications",
  "about the position",
  "apply now",
  "apply for this job",
  "submit application"
]

export function detectJobPage(url: string, doc: Document): boolean {
  // Check URL patterns
  for (const pattern of JOB_URL_PATTERNS) {
    if (pattern.test(url)) return true
  }

  // Check page headings for job-related keywords
  const headings = doc.querySelectorAll("h1, h2, h3, h4")
  for (const heading of headings) {
    const text = heading.textContent?.toLowerCase() || ""
    for (const keyword of JOB_HEADING_KEYWORDS) {
      if (text.includes(keyword)) return true
    }
  }

  return false
}
