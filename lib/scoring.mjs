export const weights = Object.freeze({
  testing: 20,
  documentation: 15,
  identity: 10,
  reputation: 10,
  origin: 10,
  traceability: 10,
  service: 5,
  listing: 5,
  pricing: 5,
  delivery: 5,
  ethics: 3,
  social: 2,
});
export function score(
  criteria,
  { conflict = false, safetyConcern = false } = {},
) {
  let coverage = 0,
    total = 0;
  const valid = new Set(),
    used = new Set();
  for (const [key, w] of Object.entries(weights)) {
    const item = criteria[key];
    if (
      !item ||
      item.verified !== true ||
      typeof item.evidenceId !== 'string' ||
      !item.evidenceId.trim() ||
      !Number.isFinite(item.score) ||
      item.score < 0 ||
      item.score > 100
    )
      continue;
    const id = item.evidenceId.trim();
    if (used.has(id))
      return { score: null, coverage: 0, status: 'insufficient_evidence' };
    used.add(id);
    if (typeof item.rationale !== 'string' || item.rationale.trim().length < 30)
      continue;
    valid.add(key);
    coverage += w;
    total += w * item.score;
  }
  if (
    conflict ||
    safetyConcern ||
    coverage < 80 ||
    !['testing', 'documentation', 'identity'].every((k) => valid.has(k))
  )
    return {
      score: null,
      coverage,
      status: conflict
        ? 'conflict_review_required'
        : safetyConcern
          ? 'safety_review_required'
          : 'insufficient_evidence',
    };
  return { score: Math.round(total / coverage), coverage, status: 'rated' };
}
