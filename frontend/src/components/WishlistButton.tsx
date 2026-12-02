"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useWishlist } from "../context/WishlistContext";

export default function WishlistButton() {
  const { count, ready } = useWishlist();

  return (
    <Link
      href="/wishlist"
      aria-label={`Wishlist, ${count} saved products`}
      title="My wishlist"
      className="relative inline-flex items-center justify-center transition hover:text-emerald-800"
    >
      <Heart size={23} />

      <span className="absolute -right-2 -top-2 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-[#103e30] px-1 text-[10px] font-bold text-white">
        {ready ? count : 0}
      </span>
    </Link>
  );
}
