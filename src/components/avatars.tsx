import type { CSSProperties } from "react";

export type AvatarKind = "you" | "maya" | "mira";

type AvatarProps = {
  kind?: AvatarKind;
  size?: number;
  className?: string;
  style?: CSSProperties;
  label?: string;
};

export function Avatar({ kind = "you", size = 56, className = "", style, label }: AvatarProps) {
  const dimension = typeof size === "number" ? `${size}px` : size;
  return (
    <span
      className={`inline-block shrink-0 overflow-hidden rounded-full ${className}`}
      style={{ width: dimension, height: dimension, ...style }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {kind === "you" ? <YouArt /> : kind === "maya" ? <MayaArt /> : <MiraArt />}
    </span>
  );
}

function YouArt() {
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true" focusable="false">
      <rect width="120" height="120" fill="#DCD2FA" />
      <circle cx="17" cy="21" r="12" fill="#C9BBF4" />
      <circle cx="105" cy="99" r="19" fill="#C9BBF4" opacity="0.75" />
      <path d="M14 124c1-24 20-38 46-38s45 14 46 38z" fill="#1D7C6E" />
      <path d="M47 88c5 8 21 8 26 0l-4-8H51z" fill="#166257" />
      <path d="M51 74h18v15c0 6-18 6-18 0z" fill="#D99B77" />
      <circle cx="36" cy="51" r="5.5" fill="#E7AE8A" />
      <circle cx="84" cy="51" r="5.5" fill="#E7AE8A" />
      <ellipse cx="60" cy="50" rx="23" ry="26" fill="#EDB693" />
      <path
        d="M35 51c-4-21 8-34 25-34s29 13 25 34c-2-8-7-14-14-17-6 4-17 4-23 0-6 3-10 9-13 17z"
        fill="#3A2129"
      />
      <circle cx="44" cy="24" r="8" fill="#3A2129" />
      <circle cx="58" cy="19" r="9" fill="#3A2129" />
      <circle cx="73" cy="23" r="8" fill="#3A2129" />
      <circle cx="83" cy="32" r="6.5" fill="#3A2129" />
      <circle cx="37" cy="34" r="6.5" fill="#3A2129" />
      <path d="M44.5 45.5c3-1.6 6.5-1.6 9.2 0" stroke="#3A2129" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M66.3 45.5c2.7-1.6 6.2-1.6 9.2 0" stroke="#3A2129" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <circle cx="50" cy="52" r="2.4" fill="#2B162D" />
      <circle cx="70" cy="52" r="2.4" fill="#2B162D" />
      <path d="M60 55c1.2 2 1.2 3.6 0 4.8" stroke="#C98563" strokeWidth="2" strokeLinecap="round" fill="none" />
      <ellipse cx="43" cy="60" rx="4" ry="2.6" fill="#F28FA4" opacity="0.5" />
      <ellipse cx="77" cy="60" rx="4" ry="2.6" fill="#F28FA4" opacity="0.5" />
      <path d="M53 64c2.2 3.6 11.8 3.6 14 0" stroke="#2B162D" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function MayaArt() {
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true" focusable="false">
      <rect width="120" height="120" fill="#BFE5D2" />
      <circle cx="16" cy="100" r="17" fill="#A6DAC1" />
      <circle cx="104" cy="20" r="13" fill="#D9F1E5" />
      <circle cx="38" cy="34" r="17" fill="#261826" />
      <circle cx="60" cy="25" r="18" fill="#261826" />
      <circle cx="82" cy="34" r="17" fill="#261826" />
      <circle cx="32" cy="49" r="10" fill="#261826" />
      <circle cx="88" cy="49" r="10" fill="#261826" />
      <path d="M14 124c1-24 20-38 46-38s45 14 46 38z" fill="#B8325B" />
      <path d="M47 88c5 8 21 8 26 0l-4-8H51z" fill="#95264A" />
      <path d="M51 74h18v15c0 6-18 6-18 0z" fill="#7C4A34" />
      <circle cx="36.5" cy="52" r="5.5" fill="#9C6647" />
      <circle cx="83.5" cy="52" r="5.5" fill="#9C6647" />
      <ellipse cx="60" cy="51" rx="22.5" ry="26" fill="#9C6647" />
      <path
        d="M37.5 49c-2-18 8-29 22.5-29s24.5 11 22.5 29c-4-7-9-11-15-13-6 3-15 3-21 0-4 2-7 7-9 13z"
        fill="#261826"
      />
      <circle cx="39" cy="40" r="6" fill="#261826" />
      <circle cx="81" cy="40" r="6" fill="#261826" />
      <path d="M44.5 45.4c2.8-1.5 6-1.5 8.6 0" stroke="#1F1320" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M66.9 45.4c2.6-1.5 5.8-1.5 8.6 0" stroke="#1F1320" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <circle cx="50.3" cy="52.2" r="2.5" fill="#1F1320" />
      <circle cx="69.7" cy="52.2" r="2.5" fill="#1F1320" />
      <circle cx="49.4" cy="51.3" r="0.8" fill="#FFF8EC" />
      <circle cx="68.8" cy="51.3" r="0.8" fill="#FFF8EC" />
      <path d="M60 55.5c1.2 2 1.2 3.6 0 4.8" stroke="#744430" strokeWidth="2" strokeLinecap="round" fill="none" />
      <ellipse cx="43.5" cy="60.5" rx="4" ry="2.6" fill="#D87A7A" opacity="0.5" />
      <ellipse cx="76.5" cy="60.5" rx="4" ry="2.6" fill="#D87A7A" opacity="0.5" />
      <path d="M52.5 64c2.4 4 12.6 4 15 0" stroke="#2B162D" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <circle cx="36.5" cy="63.5" r="5.5" fill="none" stroke="#F2B84B" strokeWidth="2.4" />
      <circle cx="83.5" cy="63.5" r="5.5" fill="none" stroke="#F2B84B" strokeWidth="2.4" />
    </svg>
  );
}

function MiraArt() {
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true" focusable="false">
      <rect width="120" height="120" fill="#FFE7A1" />
      <circle cx="104" cy="98" r="20" fill="#FFD983" opacity="0.85" />
      <circle cx="15" cy="24" r="11" fill="#FFF3CF" />
      <circle cx="60" cy="17" r="11" fill="#8C4138" />
      <path d="M14 124c1-24 20-38 46-38s45 14 46 38z" fill="#1D7C6E" />
      <path d="M47 88c5 8 21 8 26 0l-4-8H51z" fill="#166257" />
      <path d="M51 74h18v15c0 6-18 6-18 0z" fill="#DE9F7C" />
      <circle cx="36" cy="52" r="5.5" fill="#F1BE9C" />
      <circle cx="84" cy="52" r="5.5" fill="#F1BE9C" />
      <ellipse cx="60" cy="51" rx="23" ry="26" fill="#F1BE9C" />
      <path
        d="M36 52c-3-20 8-33 24-33s27 13 24 33c-3-9-8-15-15-19-6 4-13 6-20 5-5 2-10 7-13 14z"
        fill="#8C4138"
      />
      <path d="M45 45.4c2.8-1.5 6-1.5 8.6 0" stroke="#6E3029" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M66.4 45.4c2.6-1.5 5.8-1.5 8.6 0" stroke="#6E3029" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <circle cx="50" cy="52" r="2.5" fill="#2B162D" />
      <circle cx="70" cy="52" r="2.5" fill="#2B162D" />
      <circle cx="49.1" cy="51.1" r="0.8" fill="#FFF8EC" />
      <circle cx="69.1" cy="51.1" r="0.8" fill="#FFF8EC" />
      <path d="M60 55.5c1.2 2 1.2 3.6 0 4.8" stroke="#CB8867" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="43.5" cy="59.5" r="1.1" fill="#CE8B69" opacity="0.8" />
      <circle cx="47" cy="61.5" r="1.1" fill="#CE8B69" opacity="0.8" />
      <circle cx="77" cy="59.5" r="1.1" fill="#CE8B69" opacity="0.8" />
      <circle cx="73.5" cy="61.5" r="1.1" fill="#CE8B69" opacity="0.8" />
      <ellipse cx="41.5" cy="61" rx="3.4" ry="2.2" fill="#F28FA4" opacity="0.42" />
      <ellipse cx="78.5" cy="61" rx="3.4" ry="2.2" fill="#F28FA4" opacity="0.42" />
      <path d="M52 64c2.8 4.6 13.2 4.6 16 0" stroke="#2B162D" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path
        d="M31.5 50.5C31.5 28.5 43.5 15 60 15s28.5 13.5 28.5 35.5"
        fill="none"
        stroke="#15645A"
        strokeWidth="5.6"
        strokeLinecap="round"
      />
      <rect x="25.5" y="43.5" width="11" height="19" rx="5.5" fill="#15645A" />
      <rect x="83.5" y="43.5" width="11" height="19" rx="5.5" fill="#15645A" />
      <path d="M86 62c-2 10.5-10 15.5-21 15.5" fill="none" stroke="#15645A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="63" cy="77.5" r="4.6" fill="#15645A" />
      <circle cx="61.8" cy="76.3" r="1.3" fill="#2C8B7D" />
    </svg>
  );
}
