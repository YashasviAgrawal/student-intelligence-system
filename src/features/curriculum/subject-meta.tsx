import { BookOpen, FlaskConical, Globe2, Languages, Sigma, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  MATH: Sigma,
  SCI: FlaskConical,
  SST: Globe2,
  ENG: BookOpen,
  HIN: Languages,
};

export function subjectColor(slot: number) {
  return `var(--subject-${Math.min(5, Math.max(1, slot))})`;
}

export function SubjectIcon({
  code,
  slot,
  size = 36,
  className,
}: {
  code: string;
  slot: number;
  size?: number;
  className?: string;
}) {
  const Icon = ICONS[code] ?? BookOpen;
  const color = subjectColor(slot);
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center rounded-[30%]", className)}
      style={{
        width: size,
        height: size,
        color,
        background: `color-mix(in oklch, ${color} 14%, var(--card))`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklch, ${color} 22%, transparent)`,
      }}
      aria-hidden
    >
      <Icon style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={2.1} />
    </span>
  );
}

export function SubjectDot({ slot, className }: { slot: number; className?: string }) {
  return (
    <span
      className={cn("inline-block size-2 shrink-0 rounded-full", className)}
      style={{ background: subjectColor(slot) }}
      aria-hidden
    />
  );
}
