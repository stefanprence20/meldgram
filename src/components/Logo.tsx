export function Logo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Left shape - slightly transparent */}
      <rect
        x="6"
        y="12"
        width="34"
        height="34"
        rx="10"
        transform="rotate(-6 6 12)"
        fill="currentColor"
        opacity="0.45"
      />
      {/* Right shape - slightly transparent */}
      <rect
        x="22"
        y="16"
        width="34"
        height="34"
        rx="10"
        transform="rotate(6 22 16)"
        fill="currentColor"
        opacity="0.45"
      />
      {/* Center node - AI spark */}
      <circle cx="32" cy="30" r="6" fill="currentColor" opacity="0.95" />
      {/* Connection lines radiating from center */}
      <line x1="32" y1="24" x2="32" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <line x1="37" y1="27" x2="44" y2="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <line x1="27" y1="27" x2="20" y2="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      {/* Outer dots - network nodes */}
      <circle cx="32" cy="12" r="2.5" fill="currentColor" opacity="0.8" />
      <circle cx="45" cy="19" r="2.5" fill="currentColor" opacity="0.8" />
      <circle cx="19" cy="19" r="2.5" fill="currentColor" opacity="0.8" />
    </svg>
  );
}

export function LogoFull({ className }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className ?? ""}`}>
      <Logo size={28} className="text-accent" />
      <span className="text-lg font-bold tracking-tight text-foreground">
        Meld<span className="text-accent">gram</span>
      </span>
    </div>
  );
}
