"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AccountButton() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Link
        href="/login"
        aria-label="Sign in"
        className="flex items-center gap-2 hover:opacity-75 transition"
      >
        <UserRound size={23} />

        <div className="hidden md:block text-left">
          <p className="text-xs opacity-70">
            Hello, guest
          </p>
          <p className="text-sm font-semibold">
            Sign in
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href="/account"
      aria-label="My account"
      className="flex items-center gap-2 hover:opacity-75 transition"
    >
      <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-900 flex items-center justify-center font-bold">
        {user.name.charAt(0).toUpperCase()}
      </div>

      <div className="hidden md:block text-left">
        <p className="text-xs opacity-70">
          Hello, {user.name.split(" ")[0]}
        </p>
        <p className="text-sm font-semibold">
          My account
        </p>
      </div>
    </Link>
  );
}
