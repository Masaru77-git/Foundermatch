import type { Candidate, Profile } from "./types";

// ---------------------------------------------------------------------------
// Matching strategy (v1): SKILLS FIRST, GEO AS TIEBREAKER.
//
// Co-founder matching is fundamentally about skill *complementarity*: I want
// someone who offers what I need and needs what I offer. Distance only breaks
// ties, so strong remote matches still surface. The score is symmetric-ish but
// computed from the *viewer's* perspective.
// ---------------------------------------------------------------------------

function normalize(skill: string): string {
  return skill.trim().toLowerCase();
}

/** Skills present in `a` that also appear in `b` (case-insensitive). */
function intersect(a: string[], b: string[]): string[] {
  const setB = new Set(b.map(normalize));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of a) {
    const n = normalize(s);
    if (setB.has(n) && !seen.has(n)) {
      seen.add(n);
      out.push(s);
    }
  }
  return out;
}

const EARTH_RADIUS_KM = 6371;

export function haversineKm(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const lat1 = toRad(aLat);
  const lat2 = toRad(bLat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function distanceBetween(a: Profile, b: Profile): number | null {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) {
    return null;
  }
  return haversineKm(a.lat, a.lng, b.lat, b.lng);
}

/**
 * Build the ranked candidate list for `viewer` from `others`.
 *
 * Ranking key (descending priority):
 *   1. complement score  — total skills matched across both directions
 *   2. mutual bonus      — pairs that match in *both* directions rank higher
 *   3. proximity         — closer wins (nulls sort last)
 *   4. recency           — newer profiles break remaining ties
 */
export function rankCandidates(viewer: Profile, others: Profile[]): Candidate[] {
  const candidates: Candidate[] = others.map((profile) => {
    const theyOfferYouNeed = intersect(profile.skillsOffered, viewer.skillsNeeded);
    const youOfferTheyNeed = intersect(viewer.skillsOffered, profile.skillsNeeded);

    const complement = theyOfferYouNeed.length + youOfferTheyNeed.length;
    const mutual = theyOfferYouNeed.length > 0 && youOfferTheyNeed.length > 0 ? 1 : 0;

    // Mutual matches are weighted so a two-directional fit always outranks a
    // one-directional fit of the same raw size.
    const score = complement + mutual * 2;

    return {
      profile,
      score,
      theyOfferYouNeed,
      youOfferTheyNeed,
      distanceKm: distanceBetween(viewer, profile),
    };
  });

  return candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;

    // Geo tiebreaker: nulls (unknown distance) sort after known distances.
    const da = a.distanceKm ?? Number.POSITIVE_INFINITY;
    const db = b.distanceKm ?? Number.POSITIVE_INFINITY;
    if (da !== db) return da - db;

    // Final tiebreaker: most recently joined first.
    return b.profile.createdAt.localeCompare(a.profile.createdAt);
  });
}
