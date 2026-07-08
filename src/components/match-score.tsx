import { tierMeta, type MatchTier } from "@/lib/talent-data";
import { cn } from "@/lib/utils";

export function MatchScoreBadge({
  score,
  tier,
  className,
}: {
  score: number;
  tier: MatchTier;
  className?: string;
}) {
  const meta = tierMeta[tier];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium",
        meta.className,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label} · {score}%
    </span>
  );
}

export function ScoreRing({ score, size = 88 }: { score: number; size?: number }) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  const color =
    score >= 85
      ? "var(--success)"
      : score >= 70
        ? "var(--primary)"
        : score >= 50
          ? "var(--azul-yellow)"
          : "var(--destructive)";
  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Match score ${score}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={8}
          className="fill-none stroke-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={8}
          strokeLinecap="round"
          className="fill-none transition-all"
          style={{ stroke: color, strokeDasharray: c, strokeDashoffset: offset }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-semibold tabular-nums text-foreground">{score}</span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Match
        </span>
      </div>
    </div>
  );
}
