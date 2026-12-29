"use client";

import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/** Submit button that disables itself and shows progress while its form's action runs. */
export function SubmitButton({ children, pending: busy = false, ...props }: React.ComponentProps<typeof Button> & { pending?: boolean }) {
  // `busy` is for forms submitted by hand (useActionState), which useFormStatus doesn't see.
  const pending = useFormStatus().pending || busy;
  return (
    <Button type="submit" size="lg" disabled={pending} aria-busy={pending || undefined} {...props}>
      {pending && <Loader2 aria-hidden strokeWidth={1.75} className="animate-spin" />}
      {children}
    </Button>
  );
}
