import type { Candidate, ConnectionRequest } from "@/lib/types";
import { COMMITMENTS, ROLE_TYPES } from "@/lib/types";
import { Avatar } from "./Avatar";
import { SkillBadge } from "./SkillBadge";
import { ConnectionControl } from "./ConnectionControl";

const roleLabel = (v: string) => ROLE_TYPES.find((r) => r.value === v)?.label ?? v;
const commitmentLabel = (v: string) =>
  COMMITMENTS.find((c) => c.value === v)?.label ?? v;

// A single card in the 3-column discovery grid.
export function ProfileCard({
  candidate,
  meId,
  connection,
}: {
  candidate: Candidate;
  meId: string;
  connection: ConnectionRequest | null;
}) {
  const { profile, score, theyOfferYouNeed, youOfferTheyNeed, distanceKm } =
    candidate;
  const matchSkills = new Set(theyOfferYouNeed.map((s) => s.toLowerCase()));

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start gap-3">
        <Avatar profile={profile} size={44} />
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{profile.name}</h3>
          <p className="truncate text-sm text-slate-500">{profile.headline}</p>
        </div>
        {score > 0 && (
          <span className="ml-auto shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
            {score} match
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs text-slate-500">
        <SkillBadge>{roleLabel(profile.role)}</SkillBadge>
        <SkillBadge>{commitmentLabel(profile.commitment)}</SkillBadge>
        <SkillBadge>{profile.locationLabel}</SkillBadge>
        {distanceKm != null && (
          <SkillBadge>{Math.round(distanceKm)} km away</SkillBadge>
        )}
      </div>

      <p className="line-clamp-3 text-sm text-slate-600">{profile.pitch}</p>

      {theyOfferYouNeed.length > 0 && (
        <div className="rounded-lg bg-emerald-50/60 p-2.5">
          <p className="mb-1 text-xs font-semibold text-emerald-800">
            They offer what you need
          </p>
          <div className="flex flex-wrap gap-1.5">
            {theyOfferYouNeed.map((s) => (
              <SkillBadge key={s} tone="match">
                {s}
              </SkillBadge>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="mb-1 text-xs font-medium text-slate-400">Offers</p>
        <div className="flex flex-wrap gap-1.5">
          {profile.skillsOffered.map((s) => (
            <SkillBadge key={s} tone={matchSkills.has(s.toLowerCase()) ? "match" : "offer"}>
              {s}
            </SkillBadge>
          ))}
        </div>
      </div>

      {youOfferTheyNeed.length > 0 && (
        <p className="text-xs text-slate-400">
          You offer{" "}
          <span className="font-medium text-violet-600">
            {youOfferTheyNeed.join(", ")}
          </span>{" "}
          that they need.
        </p>
      )}

      <div className="mt-auto pt-1">
        <ConnectionControl meId={meId} otherId={profile.id} connection={connection} />
      </div>
    </article>
  );
}
