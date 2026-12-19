import Link from "next/link";
import { HeartIcon, SparkleIcon } from "@/components/icons";

type LogoProps = {
  tone?: "dark" | "light";
  href?: string | null;
  className?: string;
};

export function Logo({ tone = "dark", href = "/", className = "" }: LogoProps) {
  const content = (
    <>
      <span className="relative grid h-10 w-10 -rotate-6 place-items-center rounded-[13px] bg-berry text-cream shadow-soft">
        <HeartIcon size={18} />
        <SparkleIcon size={10} className="absolute -right-1.5 -top-1.5 text-butter" />
      </span>
      <span
        className={`font-display text-[1.7rem] font-black leading-none tracking-[-0.03em] ${
          tone === "light" ? "text-cream" : "text-ink"
        }`}
      >
        Dash<span className={tone === "light" ? "text-butter" : "text-berry"}>!</span>
      </span>
    </>
  );

  const classes = `inline-flex items-center gap-2.5 rounded-2xl ${className}`;

  if (!href) {
    return <span className={classes}>{content}</span>;
  }

  return (
    <Link href={href} className={classes} aria-label="Dash! home">
      {content}
    </Link>
  );
}
