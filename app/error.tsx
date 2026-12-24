"use client";

import { useEffect } from "react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <Logo />
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          This page didn’t load
        </h1>
        <p className="mt-2 max-w-sm text-muted-foreground">
          Something went wrong on our side. Try again in a moment.
        </p>
      </div>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
