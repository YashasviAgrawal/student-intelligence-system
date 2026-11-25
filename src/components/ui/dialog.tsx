"use client";

import * as React from "react";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

function Overlay({ className }: { className?: string }) {
  return (
    <D.Overlay
      className={cn(
        "fixed inset-0 z-50 bg-[oklch(0.18_0.02_280/0.42)] backdrop-blur-[2px] data-[state=open]:animate-fade-in",
        className,
      )}
    />
  );
}

export function DialogContent({
  className,
  children,
  title,
  description,
  hideClose,
  ...props
}: React.ComponentProps<typeof D.Content> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  hideClose?: boolean;
}) {
  return (
    <D.Portal>
      <Overlay />
      <D.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto",
          "rounded-2xl border border-border bg-card p-6 shadow-pop outline-none data-[state=open]:animate-scale-in",
          className,
        )}
        {...props}
      >
        <div className="mb-5 pr-8">
          <D.Title className="text-lg font-semibold tracking-[-0.01em]">{title}</D.Title>
          {description ? (
            <D.Description className="mt-1 text-sm text-muted-foreground">{description}</D.Description>
          ) : (
            <D.Description className="sr-only">{typeof title === "string" ? title : "Dialog"}</D.Description>
          )}
        </div>
        {children}
        {!hideClose && (
          <D.Close
            className="absolute right-4 top-4 grid size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="size-4" />
          </D.Close>
        )}
      </D.Content>
    </D.Portal>
  );
}

/** Mobile-first bottom sheet. On wide screens it docks as a centred card. */
export function SheetContent({
  className,
  children,
  title,
  description,
  ...props
}: React.ComponentProps<typeof D.Content> & { title: React.ReactNode; description?: React.ReactNode }) {
  return (
    <D.Portal>
      <Overlay />
      <D.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] border border-b-0 border-border bg-card px-5 pb-safe shadow-pop outline-none",
          "data-[state=open]:animate-sheet-up",
          className,
        )}
        {...props}
      >
        <div className="sticky top-0 z-10 -mx-5 bg-card/95 px-5 pb-3 pt-3 backdrop-blur">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border-strong" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <D.Title className="text-[17px] font-semibold tracking-[-0.01em]">{title}</D.Title>
              {description ? (
                <D.Description className="mt-0.5 text-[13px] text-muted-foreground">{description}</D.Description>
              ) : (
                <D.Description className="sr-only">{typeof title === "string" ? title : "Sheet"}</D.Description>
              )}
            </div>
            <D.Close
              className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground"
              aria-label="Close"
            >
              <X className="size-4" />
            </D.Close>
          </div>
        </div>
        <div className="pb-5">{children}</div>
      </D.Content>
    </D.Portal>
  );
}

export const Sheet = D.Root;
export const SheetTrigger = D.Trigger;
export const SheetClose = D.Close;
