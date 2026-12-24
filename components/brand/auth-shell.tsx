import Link from "next/link";

import { Logo } from "@/components/brand/logo";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh flex-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="hidden flex-col bg-brand-deep text-white lg:flex">
        <Link
          href="/"
          aria-label="Workbase home"
          className="w-fit px-12 pt-12 pb-10"
        >
          <Logo inverted />
        </Link>
        <div className="flex-1 bg-adire" />
        <p className="px-12 pt-10 pb-12 font-heading text-4xl leading-tight font-bold tracking-tight">
          People operations,
          <br />
          built for Africa.
        </p>
      </div>
      <main className="flex flex-col items-center justify-center gap-8 px-5 py-12">
        <Link href="/" aria-label="Workbase home" className="lg:hidden">
          <Logo />
        </Link>
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
