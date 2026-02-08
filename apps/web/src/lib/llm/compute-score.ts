import type { RequirementsAndGrounding } from '@application-genie/shared';

/**
 * Deterministic match score computation based on grounding map.
 *
 * Formula:
 *   matchScore = mustHaveSkillsCoverage * 50
 *              + responsibilitiesAlignment * 30
 *              + seniorityFit * 10
 *              + keywordCoverage * 10
 *
 * Each sub-score is a ratio (0–1) of requirements with confidence >= threshold.
 */
export function computeMatchScore(
  data: RequirementsAndGrounding
): {
  matchScore: number;
  breakdown: {
    mustHaveSkills: number;
    responsibilities: number;
    seniorityFit: number;
    keywords: number;
  };
} {
  const { requirements, grounding } = data;

  // Build a lookup: requirement text -> confidence
  const confidenceMap = new Map<string, number>();
  for (const entry of grounding) {
    confidenceMap.set(entry.requirement.toLowerCase(), entry.confidence);
  }

  function getConfidence(req: string): number {
    return confidenceMap.get(req.toLowerCase()) ?? 0;
  }

  // 1. Must-have skills coverage (threshold: 0.4)
  const mustHaveTotal = requirements.mustHaveSkills.length;
  const mustHaveCovered = mustHaveTotal > 0
    ? requirements.mustHaveSkills.filter((s) => getConfidence(s) >= 0.4).length / mustHaveTotal
    : 1; // If no must-haves listed, full score

  // 2. Responsibilities alignment (threshold: 0.3)
  const respTotal = requirements.responsibilities.length;
  const respCovered = respTotal > 0
    ? requirements.responsibilities.filter((r) => getConfidence(r) >= 0.3).length / respTotal
    : 1;

  // 3. Seniority fit — heuristic based on grounding entry for seniority
  const seniorityConf = getConfidence(requirements.seniority);
  // Also check if seniority appears as a keyword
  const seniorityFit = Math.max(
    seniorityConf,
    getConfidence(`seniority: ${requirements.seniority}`)
  );
  // If seniority wasn't grounded at all, give benefit of the doubt
  const seniorityScore = seniorityConf === 0 && seniorityFit === 0 ? 0.5 : seniorityFit;

  // 4. Keyword coverage (threshold: 0.3)
  const kwTotal = requirements.keywords.length;
  const kwCovered = kwTotal > 0
    ? requirements.keywords.filter((k) => getConfidence(k) >= 0.3).length / kwTotal
    : 1;

  // Weighted total
  const raw =
    mustHaveCovered * 50 +
    respCovered * 30 +
    seniorityScore * 10 +
    kwCovered * 10;

  const matchScore = Math.round(Math.min(100, Math.max(0, raw)));

  return {
    matchScore,
    breakdown: {
      mustHaveSkills: Math.round(mustHaveCovered * 100),
      responsibilities: Math.round(respCovered * 100),
      seniorityFit: Math.round(seniorityScore * 100),
      keywords: Math.round(kwCovered * 100),
    },
  };
}
