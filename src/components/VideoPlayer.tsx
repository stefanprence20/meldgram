"use client";

export function VideoPlayer({
  src,
  poster,
}: {
  src: string;
  poster?: string | null;
}) {
  return (
    <video
      src={src}
      poster={poster ?? undefined}
      controls
      playsInline
      preload="metadata"
      className="aspect-square w-full rounded-lg bg-surface object-cover"
    />
  );
}
