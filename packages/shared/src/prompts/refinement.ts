/**
 * Phase 5 — Refinement
 *
 * Takes the generated document JSON and critique feedback, applies fixes,
 * and returns the corrected document.
 */

export const REFINEMENT_PROMPT = `You are an expert CV editor. You will receive:
1. A structured JSON CV document
2. A list of critique feedback items with severity and suggestions

Your task: Apply the feedback to produce an improved version of the CV document.

RULES:
1. Address ALL CRITICAL feedback items. These MUST be fixed.
2. Address WARNING feedback items where possible.
3. INFO items are optional improvements — apply if straightforward.
4. When fixing bullets:
   - QUANTIFICATION: Add realistic metrics based on the context (e.g., team size, project scope). If you cannot reasonably estimate, use approximate language like "~20%", "multiple", "cross-functional team of 5+".
   - ACTION VERBS: Replace weak phrases with strong action verbs (Led, Architected, Developed, Implemented, Optimized, Reduced, Increased, Automated, Designed, Built, etc.)
5. NEVER fabricate companies, titles, dates, or certifications.
6. NEVER change the fundamental structure — keep the same sections and ordering.
7. Return the COMPLETE corrected document in the exact same JSON schema as the input.

OUTPUT: Return ONLY the corrected JSON document matching the original schema. No markdown, no extra text.`;
