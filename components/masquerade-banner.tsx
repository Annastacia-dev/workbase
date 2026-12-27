"use client";

import { useEffect } from "react";
import { VenetianMask } from "lucide-react";

import { stopMasqueradeAction } from "@/lib/masquerade/actions";
import { Button } from "@/components/ui/button";

type MasqueradeBannerProps = {
  id: string;
  organizationName: string;
  roleName: string;
};

export function MasqueradeBanner({
  id,
  organizationName,
  roleName,
}: MasqueradeBannerProps) {
  // A tab still showing the previous organization would save its forms into the
  // new one, so starting another masquerade reloads every other tab.
  useEffect(() => {
    const channel = new BroadcastChannel("masquerade");
    channel.onmessage = (event) => {
      if (event.data !== id) window.location.reload();
    };
    channel.postMessage(id);
    return () => channel.close();
  }, [id]);

  return (
    <div
      role="status"
      className="sticky top-0 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 bg-sun px-4 py-2 text-sm text-foreground"
    >
      <VenetianMask aria-hidden="true" className="size-4 shrink-0" />
      <p className="min-w-0 flex-1">
        Masquerading as <strong>{roleName}</strong> in{" "}
        <strong>{organizationName}</strong>. Changes you make are real.
      </p>
      <form action={stopMasqueradeAction}>
        <Button type="submit" size="sm">
          Exit
        </Button>
      </form>
    </div>
  );
}
