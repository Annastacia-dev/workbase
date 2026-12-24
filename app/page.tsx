import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CalendarDays,
  Clock3,
  FileCheck2,
  MessageCircle,
  Users,
} from "lucide-react";
import { cn } from "cn";

import { Logo } from "@/components/brand/logo";
import { SignInDialog } from "@/components/sign-in-dialog";
import { Button } from "@/components/ui/button";

function FloatCard({
  icon,
  title,
  className,
  children,
}: {
  icon: ReactNode;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-card p-5 text-left text-sm leading-6 text-muted-foreground shadow-[0_14px_40px_rgb(26_32_89/0.10)] ring-1 ring-brand-deep/8 transition-transform duration-300 hover:rotate-0 motion-reduce:transition-none",
        className
      )}
    >
      <div className="mb-3 flex items-center gap-2.5 font-heading text-base font-semibold text-foreground">
        <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground [&_svg]:size-4">
          {icon}
        </span>
        {title}
      </div>
      {children}
    </div>
  );
}

function LeaveCard({ className }: { className?: string }) {
  return (
    <FloatCard icon={<CalendarDays />} title="Leave request" className={className}>
      <p className="font-medium text-foreground">Jane Wanjiku</p>
      <p>Annual leave, 12–16 May</p>
      <p className="mt-3 inline-flex rounded-full bg-sun/25 px-2.5 text-xs leading-6 font-medium text-foreground">
        Waiting for approval
      </p>
    </FloatCard>
  );
}

function PayrollCard({ className }: { className?: string }) {
  return (
    <FloatCard icon={<Banknote />} title="Payroll run" className={className}>
      <p>March 2026, 48 employees</p>
      <p className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">
        KES 2.4M <span className="text-sm font-medium">net</span>
      </p>
    </FloatCard>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-1 flex-col overflow-hidden bg-muted">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5">
        <Link href="/" aria-label="Workbase home">
          <Logo />
        </Link>
        <SignInDialog>
          <Button variant="outline">Sign in</Button>
        </SignInDialog>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-6 py-10 xl:grid-cols-[300px_minmax(0,1fr)_300px]">
        <aside aria-hidden="true" className="hidden flex-col gap-6 xl:flex">
          <LeaveCard className="-rotate-2" />
          <FloatCard
            icon={<MessageCircle />}
            title="Approvals"
            className="translate-x-6 rotate-1"
          >
            <p>
              <span className="font-medium text-foreground">Mike:</span> Can you
              approve Jane’s leave?
            </p>
            <p className="mt-1.5">
              <span className="font-medium text-foreground">Sarah:</span> On it,
              checking the balance.
            </p>
          </FloatCard>
          <PayrollCard className="-rotate-1" />
        </aside>

        <section className="flex flex-col items-center text-center">
          <h1 className="max-w-2xl font-heading text-5xl leading-[1.02] font-bold tracking-tight text-balance sm:text-6xl">
            People operations, built for Africa.
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-pretty text-muted-foreground">
            Workbase puts employees, leave, payroll, and people ops in one
            workspace, whether you operate in one country or across the
            continent.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/signup">
                Get started
                <ArrowRight />
              </Link>
            </Button>
            <SignInDialog>
              <Button variant="outline" size="lg">
                Sign in
              </Button>
            </SignInDialog>
          </div>

          <div
            aria-hidden="true"
            className="mt-14 grid w-full max-w-2xl gap-5 sm:grid-cols-2 xl:hidden"
          >
            <LeaveCard className="-rotate-1" />
            <PayrollCard className="rotate-1" />
          </div>
        </section>

        <aside aria-hidden="true" className="hidden flex-col gap-6 xl:flex">
          <FloatCard icon={<Users />} title="Employee" className="rotate-2">
            <p className="font-medium text-foreground">Samuel Otieno</p>
            <p>Software Engineer, Nairobi</p>
            <p>Started 4 Mar 2024</p>
          </FloatCard>
          <FloatCard
            icon={<Clock3 />}
            title="Attendance"
            className="-translate-x-6 -rotate-1"
          >
            <p>
              <span className="font-medium text-foreground">18 present</span>{" "}
              today
            </p>
            <p>2 on leave, 1 late clock-in</p>
          </FloatCard>
          <FloatCard
            icon={<FileCheck2 />}
            title="Statutory"
            className="rotate-1"
          >
            <p>PAYE and social security are ready for filing.</p>
          </FloatCard>
        </aside>
      </main>

      <div className="bg-brand-deep">
        <div className="h-20 bg-adire [background-repeat:round_no-repeat]" />
      </div>
    </div>
  );
}
