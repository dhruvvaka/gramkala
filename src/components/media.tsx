/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";

interface PhotoProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  style?: CSSProperties;
  /** Set on the LCP image only (hero / product gallery). Everything else lazy-loads. */
  priority?: boolean;
}

/**
 * Central image primitive: always renders explicit width/height, lazy-loads by
 * default and uses plain <img> because uploads are stored as data URLs.
 */
export function Photo({
  src,
  alt,
  width = 900,
  height = 1125,
  className,
  style,
  priority = false,
}: PhotoProps) {
  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={className}
      style={style}
    />
  );
}
