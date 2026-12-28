import { Star } from "lucide-react";

interface RatingStarsProps {
  rating: number;
  size?: number;
  /** When set, the stars are exposed as a single labelled image to assistive tech. */
  label?: string;
  className?: string;
}

export function RatingStars({ rating, size = 14, label, className = "" }: RatingStarsProps) {
  const rounded = Math.round(rating);
  const stars = (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={size}
          strokeWidth={1.75}
          className={value <= rounded ? "fill-mustard text-mustard" : "fill-transparent text-ink/20"}
        />
      ))}
    </span>
  );

  if (!label) return stars;
  return (
    <span role="img" aria-label={label} className="inline-flex">
      {stars}
    </span>
  );
}
