import { cn } from "cn";

/** The Workbase "w on a base". Files for use outside the app are in public/brand. */
export function LogoMark({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <rect
        width="64"
        height="64"
        rx="16"
        className={inverted ? "fill-white" : "fill-brand"}
      />
      <path
        d="M16 17v11a8 8 0 0 0 16 0V17M32 28a8 8 0 0 0 16 0V17"
        fill="none"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={inverted ? "stroke-brand" : "stroke-white"}
      />
      <rect
        x="12.5"
        y="44"
        width="39"
        height="6.5"
        rx="3.25"
        className="fill-sun"
      />
    </svg>
  );
}

export function Logo({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 font-heading text-xl font-bold tracking-tight",
        className
      )}
    >
      <LogoMark inverted={inverted} />
      workbase
    </span>
  );
}
