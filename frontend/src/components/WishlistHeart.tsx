"use client";

import { Heart } from "lucide-react";
import { useWishlist } from "../context/WishlistContext";

type Props = {
  productId: string;
  size?: number;
  className?: string;
};

export default function WishlistHeart({
  productId,
  size = 22,
  className = ""
}: Props) {
  const {
    isSaved,
    toggle,
    ready,
    busy
  } = useWishlist();

  const saved = isSaved(productId);

  return (
    <button
      type="button"
      aria-label={
        saved
          ? "Remove from wishlist"
          : "Add to wishlist"
      }
      aria-pressed={saved}
      title={
        saved
          ? "Remove from wishlist"
          : "Add to wishlist"
      }
      disabled={!ready || busy}
      onClick={() => void toggle(productId)}
      className={`transition-all duration-200 disabled:cursor-wait disabled:opacity-50 ${className}`}
    >
      <Heart
        size={size}
        fill={saved ? "#ef4444" : "none"}
        color={saved ? "#ef4444" : "currentColor"}
      />
    </button>
  );
}
