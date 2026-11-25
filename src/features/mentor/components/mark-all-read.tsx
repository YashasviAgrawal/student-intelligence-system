"use client";

import { useTransition } from "react";
import { CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markNotificationsReadAction } from "../actions";

export function MarkAllRead() {
  const [pending, start] = useTransition();
  return (
    <div className="mb-3 flex justify-end">
      <Button variant="ghost" size="sm" loading={pending} onClick={() => start(() => markNotificationsReadAction())}>
        <CheckCheck /> Mark all read
      </Button>
    </div>
  );
}
