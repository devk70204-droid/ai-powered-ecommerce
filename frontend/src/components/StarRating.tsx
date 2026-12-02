"use client";

import { Star } from "lucide-react";

type Props = {
  value: number;
  onChange?: (rating: number) => void;
  size?: number;
  disabled?: boolean;
};

export default function StarRating({
  value,
  onChange,
  size = 20,
  disabled = false
}: Props) {
  return (
    <div
      className="inline-flex items-center gap-1"
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map(star => {
        const icon = (
          <Star
            size={size}
            fill={star <= Math.round(value) ? "#f59e0b" : "none"}
            color={star <= Math.round(value) ? "#f59e0b" : "#a1a1aa"}
          />
        );

        return onChange ? (
          <button
            key={star}
            type="button"
            disabled={disabled}
            aria-label={`Rate ${star} out of 5`}
            aria-pressed={value === star}
            onClick={() => onChange(star)}
            className="rounded p-1 transition hover:scale-110 disabled:opacity-50"
          >
            {icon}
          </button>
        ) : (
          <span key={star}>{icon}</span>
        );
      })}
    </div>
  );
}
