"use client";

import { useState } from "react";

import type { InviteResult as Result } from "@/lib/invitations/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function InviteResult({ result }: { result: Result }) {
  const [copied, setCopied] = useState(false);

  if (result.error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {result.error}
      </p>
    );
  }
  if (!result.message) return null;

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // The link is on screen and can be selected by hand.
    }
  }

  const { link } = result;
  return (
    <div role="status" className="grid gap-2 text-sm">
      <p className="break-words text-muted-foreground">{result.message}</p>
      {link ? (
        <div className="flex gap-2">
          <Input
            readOnly
            value={link}
            aria-label="Invitation link"
            onFocus={(event) => event.target.select()}
          />
          <Button type="button" variant="outline" onClick={() => copy(link)}>
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
