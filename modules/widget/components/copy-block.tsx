"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** A code or text block with a copy button. Code reads left to right in both languages. */
export function CopyBlock({ text, copyLabel, copiedLabel, primary = false, code = true }: { text: string; copyLabel: string; copiedLabel: string; primary?: boolean; code?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <pre
        dir={code ? "ltr" : "auto"}
        className={cn("overflow-x-auto whitespace-pre-wrap rounded-control px-4 py-3 text-start text-[13px] leading-relaxed", code ? "bg-ink font-mono text-white" : "border border-border bg-white font-sans text-ink")}
      >
        <code>{text}</code>
      </pre>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant={primary ? "default" : "outline"}
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
          }}
        >
          {copied ? <Check aria-hidden strokeWidth={1.75} /> : <Copy aria-hidden strokeWidth={1.75} />}
          {copyLabel}
        </Button>
        <span aria-live="polite" className="text-[13px] text-mint-700">
          {copied ? copiedLabel : ""}
        </span>
      </div>
    </div>
  );
}
