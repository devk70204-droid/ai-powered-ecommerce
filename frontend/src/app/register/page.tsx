"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  ArrowLeft,
  ShoppingBag,
  CheckCircle
} from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Password is too long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed");
      }

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  const inputStyle =
    "w-full border border-gray-300 rounded-xl px-4 py-3.5 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700";

  return (
    <main className="min-h-screen bg-[#f7f7f2] text-gray-900 grid lg:grid-cols-2">

      <section className="hidden lg:flex bg-[#103e30] text-white p-16 flex-col justify-between">

        <Link href="/" className="text-3xl font-bold tracking-widest">
          NEXORA.
        </Link>

        <div>
          <ShoppingBag size={64} className="mb-8 text-emerald-300" />

          <h1 className="text-6xl font-bold leading-tight">
            Your journey<br />starts here.
          </h1>

          <p className="mt-6 text-xl text-emerald-100">
            Join a smarter shopping experience.
          </p>

          <div className="mt-10 space-y-5">

            {[
              "Discover your favorite products",
              "Create your personal account",
              "Enjoy a seamless shopping experience"
            ].map(item => (
              <div key={item} className="flex items-center gap-3">
                <CheckCircle size={22} className="text-emerald-300" />
                <span>{item}</span>
              </div>
            ))}

          </div>
        </div>

        <p className="text-emerald-200 text-sm">
          Discover more. Shop smarter.
        </p>

      </section>

      <section className="flex items-center justify-center p-8">

        <div className="w-full max-w-md">

          <Link href="/" className="flex items-center gap-2 text-gray-500 mb-8">
            <ArrowLeft size={18} />
            Back to store
          </Link>

          {success ? (

            <div className="text-center bg-white rounded-2xl p-8 shadow-sm">

              <CheckCircle
                size={64}
                className="mx-auto mb-6 text-emerald-700"
              />

              <h2 className="text-3xl font-bold mb-4">
                Account created!
              </h2>

              <p className="text-gray-500 mb-8">
                Welcome to NEXORA. You can now sign in
                using your new account.
              </p>

              <button
                onClick={() => router.push("/login")}
                className="w-full bg-[#103e30] text-white py-4 rounded-xl font-semibold"
              >
                Continue to login
              </button>

            </div>

          ) : (

            <>

              <h2 className="text-4xl font-bold mb-3">
                Create account
              </h2>

              <p className="text-gray-500 mb-7">
                Become a part of NEXORA.
              </p>

              {error && (
                <div role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl mb-5">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">

                <div>
                  <label htmlFor="name" className="block text-sm font-medium mb-2">
                    Full name
                  </label>

                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium mb-2">
                    Email address
                  </label>

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={inputStyle}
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
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={72}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className={`${inputStyle} pr-12`}
                    />

                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-4 text-gray-500"
                    >
                      {showPassword
                        ? <EyeOff size={20} />
                        : <Eye size={20} />
                      }
                    </button>

                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium mb-2">
                    Confirm password
                  </label>

                  <input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className={inputStyle}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#103e30] hover:bg-emerald-900 text-white py-4 rounded-xl font-semibold transition disabled:opacity-50"
                >
                  {loading ? "Creating account..." : "Create account"}
                </button>

              </form>

              <p className="text-center text-gray-500 mt-8">
                Already have an account?{" "}
                <Link href="/login" className="text-emerald-800 font-semibold">
                  Sign in
                </Link>
              </p>

            </>

          )}

        </div>

      </section>

    </main>
  );
}
