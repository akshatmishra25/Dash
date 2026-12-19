import type { SVGProps } from "react";

type IconProps = Omit<SVGProps<SVGSVGElement>, "strokeWidth"> & { size?: number; strokeWidth?: number };

function Stroked({ size = 20, children, strokeWidth = 2, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

function Filled({ size = 20, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </Stroked>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M20 12H5" />
      <path d="m11 6-6 6 6 6" />
    </Stroked>
  );
}

export function ArrowDownIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M12 4v15" />
      <path d="m6 13 6 6 6-6" />
    </Stroked>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Stroked strokeWidth={2.6} {...props}>
      <path d="m5 12.5 4.5 4.5L19 7" />
    </Stroked>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Stroked>
  );
}

export function HeartIcon(props: IconProps) {
  return (
    <Filled {...props}>
      <path d="M12 20.4c-.3 0-.6-.1-.8-.3C7.1 16.9 3 13.6 3 9.3 3 6.4 5.2 4.2 8 4.2c1.6 0 3.1.7 4 2 1-1.3 2.4-2 4-2 2.8 0 5 2.2 5 5.1 0 4.3-4.1 7.6-8.2 10.8-.2.2-.5.3-.8.3Z" />
    </Filled>
  );
}

export function HeartOutlineIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M12 20.2C8 17.3 4 14 4 9.8 4 7.1 6 5.2 8.4 5.2c1.4 0 2.8.7 3.6 1.9.8-1.2 2.2-1.9 3.6-1.9C18 5.2 20 7.1 20 9.8c0 4.2-4 7.5-8 10.4Z" />
    </Stroked>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <Filled {...props}>
      <path d="M12 1.8c.5 5.4 3 8 8.2 8.7-5.2.7-7.7 3.3-8.2 8.7-.5-5.4-3-8-8.2-8.7 5.2-.7 7.7-3.3 8.2-8.7Z" />
    </Filled>
  );
}

export function SparkleOutlineIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M12 3c.5 4.8 2.7 7 7.5 7.5-4.8.5-7 2.7-7.5 7.5-.5-4.8-2.7-7-7.5-7.5C9.3 10 11.5 7.8 12 3Z" />
    </Stroked>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <Filled {...props}>
      <path d="M12 2.6c.3 0 .6.2.8.5l2.5 5 5.5.8c.7.1 1 1 .5 1.5l-4 3.9.9 5.5c.1.7-.6 1.2-1.2.9L12 17.9l-5 2.8c-.6.3-1.3-.2-1.2-.9l1-5.5-4-3.9c-.5-.5-.2-1.4.5-1.5l5.5-.8 2.4-5c.2-.3.5-.5.8-.5Z" />
    </Filled>
  );
}

export function PhoneIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M6.6 3.5h2.7c.5 0 .9.3 1 .8l.9 3.4c.1.4 0 .8-.3 1.1L9.3 10.4a13.4 13.4 0 0 0 4.3 4.3l1.6-1.6c.3-.3.7-.4 1.1-.3l3.4.9c.5.1.8.5.8 1v2.7c0 .9-.7 1.6-1.6 1.6C10.2 19 5 13.8 5 6.1c0-1.4.8-2.6 1.6-2.6Z" />
    </Stroked>
  );
}

export function PhoneIncomingIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M6.6 3.5h2.7c.5 0 .9.3 1 .8l.9 3.4c.1.4 0 .8-.3 1.1L9.3 10.4a13.4 13.4 0 0 0 4.3 4.3l1.6-1.6c.3-.3.7-.4 1.1-.3l3.4.9c.5.1.8.5.8 1v2.7c0 .9-.7 1.6-1.6 1.6C10.2 19 5 13.8 5 6.1c0-1.4.8-2.6 1.6-2.6Z" />
      <path d="M15 3.5h5.5V9" />
      <path d="M20.5 3.5 14.5 9.5" />
    </Stroked>
  );
}

export function PhoneOffIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M3 3l18 18" />
      <path d="M8.6 4.6h.7c.5 0 .9.3 1 .8l.9 3.4c.1.4 0 .8-.3 1.1l-1.2 1.2" />
      <path d="M12.1 14.2a13.5 13.5 0 0 0 1.5 1.1l1.6-1.6c.3-.3.7-.4 1.1-.3l3.4.9c.5.1.8.5.8 1v2.3c0 .9-.7 1.5-1.5 1.5-1.6 0-3.2-.3-4.7-.9" />
      <path d="M6.4 18.3A14 14 0 0 1 4.5 6.3" />
    </Stroked>
  );
}

export function MicIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
      <path d="M12 18v3" />
      <path d="M8.5 21h7" />
    </Stroked>
  );
}

export function MicOffIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M3 3l18 18" />
      <path d="M9 5.5A3 3 0 0 1 15 6v5c0 .6-.1 1.1-.4 1.6" />
      <path d="M9 9v2a3 3 0 0 0 4.6 2.6" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 10.2 5.3" />
      <path d="M18.5 11.5a6.5 6.5 0 0 1-.5 2.5" />
      <path d="M12 18v3" />
      <path d="M8.5 21h7" />
    </Stroked>
  );
}

export function VolumeIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      <path d="M15.5 9a4.3 4.3 0 0 1 0 6" />
      <path d="M18 6.5a8 8 0 0 1 0 11" />
    </Stroked>
  );
}

export function VolumeOffIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    </Stroked>
  );
}

export function WaveIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M4 10v4M8 6v12M12 9v6M16 4v16M20 8v8" />
    </Stroked>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Stroked>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20c.4-3.6 2.6-5.6 5.5-5.6s5.1 2 5.5 5.6" />
      <path d="M15.5 5.2a3.2 3.2 0 0 1 0 5.6" />
      <path d="M17.5 14.8c1.8.6 3 2.5 3.2 5.2" />
    </Stroked>
  );
}

export function MessageIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M4 6.5C4 5.1 5.1 4 6.5 4h11C18.9 4 20 5.1 20 6.5v8c0 1.4-1.1 2.5-2.5 2.5H12l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5z" />
      <path d="M8.5 9h7M8.5 12.5h4" />
    </Stroked>
  );
}

export function HandWaveIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M8.2 12.5V6.2a1.5 1.5 0 0 1 3 0v4.3" />
      <path d="M11.2 10V4.8a1.5 1.5 0 0 1 3 0V10" />
      <path d="M14.2 10.2V6a1.5 1.5 0 0 1 3 0v6.2" />
      <path d="M17.2 10.5a1.5 1.5 0 0 1 3 0v3.4c0 4-2.6 6.6-6.4 6.6-2.9 0-4.7-1.3-6.4-4l-2.1-3.4a1.5 1.5 0 0 1 2.5-1.6l1.4 1.8" />
    </Stroked>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="m6 9 6 6 6-6" />
    </Stroked>
  );
}

export function ShieldHeartIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M12 21s7-3.5 7-9V5.5L12 3 5 5.5V12c0 5.5 7 9 7 9Z" />
      <path d="M12 15.5c-2.5-1.7-3.5-3-3.5-4.4 0-1.1.8-1.9 1.8-1.9.8 0 1.4.4 1.7 1 .3-.6.9-1 1.7-1 1 0 1.8.8 1.8 1.9 0 1.4-1 2.7-3.5 4.4Z" />
    </Stroked>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <Stroked {...props}>
      <path d="M20 11a8 8 0 0 0-14.6-3.8L4 9" />
      <path d="M4 4v5h5" />
      <path d="M4 13a8 8 0 0 0 14.6 3.8L20 15" />
      <path d="M20 20v-5h-5" />
    </Stroked>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <Filled {...props}>
      <path d="M7.5 4.8c0-.8.9-1.3 1.6-.9l10 6.9c.6.4.6 1.3 0 1.7l-10 6.9c-.7.5-1.6 0-1.6-.9V4.8Z" />
    </Filled>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <Filled {...props}>
      <rect x="6" y="4.5" width="4" height="15" rx="1.3" />
      <rect x="14" y="4.5" width="4" height="15" rx="1.3" />
    </Filled>
  );
}

export function SoundWave({ bars = 5, className = "" }: { bars?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[3px] ${className}`} aria-hidden="true" style={{ height: "1.25em" }}>
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className="wave-bar"
          style={{
            height: "100%",
            animationDelay: `${i * 0.11}s`,
            animationDuration: `${0.8 + (i % 3) * 0.14}s`,
          }}
        />
      ))}
    </span>
  );
}
