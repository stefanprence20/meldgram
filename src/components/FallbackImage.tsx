"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { ImagePlaceholderIcon } from "./Icons";

export function FallbackImage({
  fallbackClassName,
  alt,
  ...props
}: ImageProps & { fallbackClassName?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={fallbackClassName ?? "flex h-full w-full items-center justify-center bg-surface text-muted"}>
        <ImagePlaceholderIcon />
      </div>
    );
  }

  return (
    <Image
      {...props}
      alt={alt}
      onError={() => setFailed(true)}
    />
  );
}
