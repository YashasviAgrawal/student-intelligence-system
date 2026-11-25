"use client";

import { LogOut, Moon, Sun, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import { logoutAction } from "@/features/auth/actions";
import { Avatar } from "@/components/ui/primitives";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu";

export function UserMenu({ name, email, subtitle }: { name: string; email: string; subtitle?: string | null }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Menu>
      <MenuTrigger className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left outline-none transition hover:bg-muted data-[state=open]:bg-muted">
        <Avatar name={name} size={32} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium">{name}</div>
          <div className="truncate text-xs text-muted-foreground">{subtitle ?? email}</div>
        </div>
      </MenuTrigger>
      <MenuContent align="start" side="top" className="w-60">
        <MenuLabel>
          <div className="font-medium text-foreground">{name}</div>
          <div className="truncate">{email}</div>
        </MenuLabel>
        <MenuSeparator />
        <MenuItem onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          {resolvedTheme === "dark" ? <Sun /> : <Moon />}
          {resolvedTheme === "dark" ? "Light theme" : "Dark theme"}
        </MenuItem>
        <MenuItem disabled>
          <UserRound /> Account settings
        </MenuItem>
        <MenuSeparator />
        <MenuItem onSelect={() => void logoutAction()} className="text-weak-ink [&_svg]:text-weak-ink">
          <LogOut /> Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
