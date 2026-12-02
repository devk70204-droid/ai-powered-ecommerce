"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UserRound,
  Package,
  Heart,
  MapPin,
  LogOut,
  ArrowLeft
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

type Profile = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};

export default function AccountPage() {
  const router = useRouter();
  const { user, token, logout } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      router.replace("/login");
      return;
    }

    const controller = new AbortController();

    async function fetchProfile() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/auth/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            cache: "no-store",
            signal: controller.signal
          }
        );

        if (response.status === 401) {
          logout();
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load your profile");
        }

        const data = await response.json();
        setProfile(data);

      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load account"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchProfile();

    return () => controller.abort();
  }, [token, router, logout]);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  if (!user || !token) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        Redirecting to login...
      </main>
    );
  }

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join("");

  return (
    <main className="min-h-screen bg-[#f7f7f2] text-gray-900">

      <header className="bg-[#103e30] text-white px-6 py-5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">

          <Link href="/" className="text-2xl font-bold tracking-widest">
            NEXORA.
          </Link>

          <Link href="/" className="text-sm hover:underline">
            Continue shopping
          </Link>

        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-12">

        <Link href="/" className="flex items-center gap-2 text-gray-500 mb-8">
          <ArrowLeft size={18} />
          Back to store
        </Link>

        <h1 className="text-4xl font-bold mb-3">
          My account
        </h1>

        <p className="text-gray-500 mb-8">
          Welcome back, {user.name}
        </p>

        {error && (
          <div role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl mb-6">
            {error}
          </div>
        )}

        <section className="bg-white rounded-2xl border border-gray-200 p-8 mb-8">

          <div className="flex items-center gap-5 mb-8">

            <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-900 flex items-center justify-center text-2xl font-bold">
              {initials || <UserRound />}
            </div>

            <div>
              <h2 className="text-2xl font-semibold">
                {user.name}
              </h2>

              <p className="text-gray-500 break-all">
                {user.email}
              </p>

              <span className="inline-block mt-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs capitalize">
                {user.role}
              </span>
            </div>

          </div>

          <hr className="border-gray-200 mb-8" />

          {loading ? (
            <p className="text-gray-500">
              Loading account information...
            </p>
          ) : profile ? (
            <div className="grid sm:grid-cols-2 gap-8">

              {[
                ["Full name", profile.name],
                ["Email address", profile.email],
                ["Account type", profile.role],
                [
                  "Member since",
                  new Date(profile.createdAt).toLocaleDateString(
                    "en-IN",
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric"
                    }
                  )
                ]
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-sm text-gray-500 mb-2">
                    {label}
                  </p>
                  <p className="font-semibold break-all">
                    {value}
                  </p>
                </div>
              ))}

            </div>
          ) : (
            <p className="text-gray-500">
              Profile information unavailable.
            </p>
          )}

        </section>

                <section className="grid sm:grid-cols-3 gap-5 mb-8">

          <Link
            href="/orders"
            className="group block bg-white rounded-2xl border border-gray-200 p-6 transition-all duration-300 hover:border-emerald-700 hover:shadow-lg hover:-translate-y-1"
          >
            <Package size={30} className="text-emerald-800 mb-4" />

            <h3 className="font-semibold text-lg">
              My Orders
            </h3>

            <p className="text-gray-500 text-sm mt-2">
              View your purchases, delivery details and order status.
            </p>

            <p className="text-emerald-800 font-semibold text-sm mt-5 group-hover:underline">
              View All Orders &rarr;
            </p>
          </Link>

          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <Heart size={30} className="text-emerald-800 mb-4" />

            <h3 className="font-semibold text-lg">
              Wishlist
            </h3>

            <p className="text-gray-500 text-sm mt-2">
              Save and manage your favourite products.
            </p>

            <Link href="/wishlist" className="mt-5 inline-flex rounded-lg bg-[#103e30] px-4 py-2 text-sm font-semibold text-white">
              View wishlist
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <MapPin size={30} className="text-emerald-800 mb-4" />

            <h3 className="font-semibold text-lg">
              Addresses
            </h3>

            <p className="text-gray-500 text-sm mt-2">
              Manage your saved delivery addresses.
            </p>

            <p className="text-gray-400 text-xs mt-5">
              Coming soon
            </p>
          </div>

        </section>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 border border-red-300 text-red-600 hover:bg-red-50 rounded-xl px-6 py-3 font-medium transition"
        >
          <LogOut size={20} />
          Sign out
        </button>

      </div>
    </main>
  );
}
