export function SkillBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "offer" | "need" | "match";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-slate-100 text-slate-600",
    offer: "bg-sky-50 text-sky-700",
    need: "bg-violet-50 text-violet-700",
    match: "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
