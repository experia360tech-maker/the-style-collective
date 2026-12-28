import { Link } from "@tanstack/react-router";

export function BrandLogo({
  className = "",
  light = false,
}: {
  className?: string;
  light?: boolean;
}) {
  return (
    <Link
      to="/"
      aria-label="Saraworld home"
      className={`inline-flex min-w-0 items-center gap-2 ${className}`}
    >
      <img src="/saraworld-mark.png" alt="" className="size-9 shrink-0 object-contain" />
      <span
        className={`truncate text-[13px] font-semibold tracking-[.16em] sm:text-sm ${light ? "text-white" : "text-[#09264f]"}`}
      >
        SARAWORLD
      </span>
    </Link>
  );
}
