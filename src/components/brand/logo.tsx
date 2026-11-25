import { cn, APP_NAME } from "@/lib/utils";

export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={cn("shrink-0", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id="pw-g" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6d5df5" />
          <stop offset="0.55" stopColor="#5048e5" />
          <stop offset="1" stopColor="#3b2fc9" />
        </linearGradient>
        <linearGradient id="pw-s" x1="6" y1="24" x2="26" y2="8" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#pw-g)" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" stroke="#fff" strokeOpacity="0.18" />
      <path
        d="M7 23.5c3.2 0 4.1-5.5 7.3-5.5s3.6 3 6.4 3c2.6 0 3.2-6.8 4.3-11"
        stroke="url(#pw-s)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="9.5" r="2.6" fill="#fff" />
    </svg>
  );
}

export function Logo({ className, sub }: { className?: string; sub?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <div className="leading-none">
        <div className="text-[15px] font-semibold tracking-[-0.02em]">{APP_NAME}</div>
        {sub && <div className="mt-1 text-[11px] font-medium text-muted-foreground">{sub}</div>}
      </div>
    </div>
  );
}
