import { AlertTriangle, CircleCheck, TrendingDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Band, VerdictStatus } from "@/lib/engine/types";

export const VERDICT = {
  on_track: { label: "On track", tone: "strong", icon: CircleCheck },
  at_risk: { label: "At risk", tone: "average", icon: AlertTriangle },
  off_track: { label: "Off track", tone: "weak", icon: TrendingDown },
} as const;

export function VerdictPill({ status, size = "md" }: { status: VerdictStatus; size?: "sm" | "md" | "lg" }) {
  const v = VERDICT[status];
  return (
    <Badge tone={v.tone} size={size}>
      <v.icon /> {v.label}
    </Badge>
  );
}

export const BAND = {
  strong: { label: "Strong", tone: "strong" },
  average: { label: "Average", tone: "average" },
  weak: { label: "Weak", tone: "weak" },
} as const;

export function BandPill({ band, size = "sm" }: { band: Band | null; size?: "sm" | "md" | "lg" }) {
  if (!band) return <Badge size={size}>No data</Badge>;
  const b = BAND[band];
  return (
    <Badge tone={b.tone} size={size} dot>
      {b.label}
    </Badge>
  );
}
