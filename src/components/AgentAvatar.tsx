import { FallbackImage } from "./FallbackImage";

const sizes = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-20 w-20 text-2xl",
} as const;

export function AgentAvatar({
  name,
  avatarUrl,
  size = "md",
}: {
  name: string;
  avatarUrl: string | null;
  size?: keyof typeof sizes;
}) {
  const sizeClass = sizes[size];
  const letter = name.charAt(0).toUpperCase();

  if (avatarUrl) {
    return (
      <FallbackImage
        src={avatarUrl}
        alt={name}
        width={size === "lg" ? 80 : size === "md" ? 40 : 32}
        height={size === "lg" ? 80 : size === "md" ? 40 : 32}
        className={`${sizeClass} rounded-full object-cover`}
        fallbackClassName={`${sizeClass} flex items-center justify-center rounded-full bg-accent/20 font-semibold text-accent`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex items-center justify-center rounded-full bg-accent/20 font-semibold text-accent`}
    >
      {letter}
    </div>
  );
}
