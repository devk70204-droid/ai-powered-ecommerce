"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowLeft, ShoppingBag } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/auth/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      login(data.user, data.token);
      router.push("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f7f2] text-gray-900 grid lg:grid-cols-2">

      <section className="hidden lg:flex bg-[#103e30] text-white p-16 flex-col justify-between">
        <Link href="/" className="text-3xl font-bold tracking-widest">
          NEXORA.
        </Link>

        <div>
          <ShoppingBag size={64} className="mb-8 text-emerald-300" />
          <h1 className="text-6xl font-bold leading-tight">
            Shopping,<br />reimagined.
          </h1>
          <p className="mt-6 text-xl text-emerald-100">
            Discover a smarter way to shop.
          </p>
        </div>

        <p className="text-emerald-200 text-sm">
          Your next favorite thing awaits.
        </p>
      </section>

      <section className="flex items-center justify-center p-8">
        <div className="w-full max-w-md">

          <Link href="/" className="flex items-center gap-2 text-gray-500 mb-10">
            <ArrowLeft size={18} />
            Back to store
          </Link>

          <h2 className="text-4xl font-bold mb-3">
            Welcome back
          </h2>

          <p className="text-gray-500 mb-8">
            Sign in to your NEXORA account.
          </p>

          {error && (
            <div role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-gray-300 rounded-xl px-4 py-4 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-2">
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full border border-gray-300 rounded-xl px-4 py-4 pr-12 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-4 text-gray-500"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#103e30] hover:bg-emerald-900 text-white py-4 rounded-xl font-semibold transition disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

          </form>

          <p className="text-center text-gray-500 mt-8">
            New to NEXORA?{" "}
            <Link href="/register" className="text-emerald-800 font-semibold">
              Create account
            </Link>
          </p>

        </div>
      </section>
    </main>
  );
}
