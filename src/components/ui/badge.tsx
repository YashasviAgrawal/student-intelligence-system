import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-medium [&_svg]:size-3.5",
  {
    variants: {
      tone: {
        neutral: "bg-muted text-muted-foreground",
        primary: "bg-primary-soft text-primary-soft-foreground",
        strong: "bg-strong-soft text-strong-ink",
        average: "bg-average-soft text-average-ink",
        weak: "bg-weak-soft text-weak-ink",
        info: "bg-info-soft text-info-ink",
        outline: "border border-border bg-card text-muted-foreground",
        ink: "bg-white/12 text-ink-foreground ring-1 ring-inset ring-white/15",
      },
      size: {
        sm: "h-5 px-2 text-[11px]",
        md: "h-6 px-2.5 text-xs",
        lg: "h-7 px-3 text-[13px]",
      },
    },
    defaultVariants: { tone: "neutral", size: "md" },
  },
);

const dotColor: Record<string, string> = {
  neutral: "bg-faint-foreground",
  primary: "bg-primary",
  strong: "bg-strong",
  average: "bg-average",
  weak: "bg-weak",
  info: "bg-info",
  outline: "bg-faint-foreground",
  ink: "bg-white",
};

export function Badge({
  className,
  tone,
  size,
  dot,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants> & { dot?: boolean }) {
  return (
    <span className={cn(badgeVariants({ tone, size }), className)} {...props}>
      {dot && <span className={cn("size-1.5 rounded-full", dotColor[tone ?? "neutral"])} />}
      {children}
    </span>
  );
}
