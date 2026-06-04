import { getRepo } from "@/lib/data";
import { getCurrentUserId } from "@/lib/session";
import { OnboardingWizard } from "@/components/OnboardingWizard";

// Doubles as create + edit: if there's a current profile we prefill it.
export default async function OnboardingPage() {
  const meId = await getCurrentUserId();
  const existing = meId ? await getRepo().getProfile(meId) : null;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">
          {existing ? "Edit your profile" : "Set up your profile"}
        </h1>
        <p className="text-sm text-slate-500">
          Tell us what you offer and what you need — that drives your matches.
        </p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <OnboardingWizard existing={existing} />
      </div>
    </div>
  );
}
