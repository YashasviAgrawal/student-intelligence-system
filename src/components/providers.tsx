"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { Tooltip } from "radix-ui";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <Tooltip.Provider delayDuration={200}>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            classNames: {
              toast:
                "!rounded-xl !border !border-border !bg-card !text-foreground !shadow-pop !font-sans",
              description: "!text-muted-foreground",
            },
          }}
        />
      </Tooltip.Provider>
    </ThemeProvider>
  );
}
