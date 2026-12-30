"use client";

import { useSyncExternalStore, useState } from "react";
import { X } from "lucide-react";
import { GoalArt } from "@/components/brand/moments";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";

const subscribe = () => () => {};

/** A small celebration when a branch reaches the goal. Dismissed once per branch, goal and view. */
export function GoalMoment({ storageKey, title, body, action, href, dismiss }: { storageKey: string; title: string; body: string; action: string; href: string; dismiss: string }) {
  // Read on the client only, so the server never renders a moment the team already dismissed.
  const stored = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(storageKey) === "1",
    () => true,
  );
  const [closed, setClosed] = useState(false);
  if (stored || closed) return null;

  const close = () => {
    window.localStorage.setItem(storageKey, "1");
    setClosed(true);
  };

  return (
    <section role="status" className="relative flex flex-col gap-4 overflow-hidden rounded-card bg-mint p-4 text-ink sm:flex-row sm:items-center sm:p-5">
      <GoalArt className="w-full max-w-48 shrink-0 rounded-[14px] sm:w-44" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-display text-xl font-extrabold tracking-tight">{title}</p>
        <p className="text-sm">{body}</p>
      </div>
      <Button asChild variant="outline" className="self-start border-ink bg-white sm:self-center">
        <Link href={href}>{action}</Link>
      </Button>
      <Button variant="ghost" size="icon-sm" onClick={close} aria-label={dismiss} className="absolute end-2 top-2 hover:bg-mint-600">
        <X aria-hidden strokeWidth={1.75} />
      </Button>
    </section>
  );
}
