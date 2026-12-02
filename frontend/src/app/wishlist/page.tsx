"use client";

import {
  useEffect,
  useState
} from "react";

import Image from "next/image";
import Link from "next/link";

import {
  Heart,
  ShoppingBag,
  ArrowLeft,
  ArrowRight,
  Trash2,
  Loader2,
  ShieldCheck
} from "lucide-react";

import { useWishlist } from "../../context/WishlistContext";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";

import WishlistButton from "../../components/WishlistButton";
import CartButton from "../../components/CartButton";
import AccountButton from "../../components/AccountButton";

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3001";

type Product = {
  _id: string;
  name: string;
  category: string;
  price: number;
  originalPrice: number;
  image: string;
  emoji: string;
  stock: number;
  rating: number;
};

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(value);
}

export default function WishlistPage() {
  const { user } = useAuth();

  const {
    ids,
    count,
    ready,
    busy,
    error,
    remove,
    reload
  } = useWishlist();

  const {
    items,
    addToCart,
    ready: cartReady
  } = useCart();

  const [products, setProducts] =
    useState<Product[]>([]);

  const [missing, setMissing] =
    useState<string[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [loadError, setLoadError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [retry, setRetry] =
    useState(0);

  const idsKey = ids.join(",");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setLoadError("");

      try {
        if (!ready) return;

        const productIds = idsKey
          ? idsKey.split(",")
          : [];

        const found: Product[] = [];
        const unavailable: string[] = [];

        for (
          let start = 0;
          start < productIds.length;
          start += 8
        ) {
          const batch =
            productIds.slice(start, start + 8);

          const results = await Promise.all(
            batch.map(async id => {
              const response = await fetch(
                `${API}/api/products/${id}`,
                {
                  cache: "no-store",
                  signal: controller.signal
                }
              );

              if (response.status === 404) {
                return { id, product: null };
              }

              if (!response.ok) {
                throw new Error("Product request failed");
              }

              const data = await response.json();

              const product: Product = {
                ...data,
                originalPrice:
                  data.originalPrice || data.price,
                image: data.image || "",
                emoji: data.emoji || "Package"
              };

              return { id, product };
            })
          );

          for (const result of results) {
            if (result.product) {
              found.push(result.product);
            } else {
              unavailable.push(result.id);
            }
          }
        }

        if (!controller.signal.aborted) {
          setProducts(found);
          setMissing(unavailable);
        }

      } catch {
        if (!controller.signal.aborted) {
          setLoadError(
            "Unable to load saved products. Please try again."
          );
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadProducts();

    return () => controller.abort();

  }, [idsKey, ready, retry]);

  const visibleProducts = ready
    ? products.filter(product =>
        ids.includes(product._id)
      )
    : [];

  const visibleMissing = ready
    ? missing.filter(id => ids.includes(id))
    : [];

  const totalValue = visibleProducts.reduce(
    (sum, product) => sum + product.price,
    0
  );

  function cartQuantity(id: string) {
    return items.find(
      item => item._id === id
    )?.quantity || 0;
  }

  function handleAdd(product: Product) {
    if (!cartReady) return;

    if (
      product.stock <= cartQuantity(product._id)
    ) {
      setMessage(
        "Available stock is already in your cart."
      );
      return;
    }

    addToCart(product, 1);

    setMessage(
      `${product.name} added to your shopping bag.`
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f7f2] text-zinc-900">

      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">

          <Link
            href="/"
            className="text-2xl font-black tracking-tight text-[#103e30]"
          >
            NEXORA.
          </Link>

          <div className="flex items-center gap-5">
            <AccountButton />
            <WishlistButton />
            <CartButton />
          </div>

        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">

        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-600 hover:text-[#103e30]"
        >
          <ArrowLeft size={17} />
          Continue shopping
        </Link>

        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-emerald-800">
              Your personal collection
            </p>

            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              My Wishlist
            </h1>

            <p className="mt-3 text-zinc-500">
              Keep everything you love in one place.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-5 py-3">
            <Heart
              size={18}
              className="text-red-500"
            />

            <span className="text-sm font-semibold">
              {count} saved {count === 1 ? "item" : "items"}
            </span>
          </div>

        </div>

        {!user && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-5">

            <div className="flex items-start gap-3">

              <ShieldCheck
                size={24}
                className="shrink-0 text-emerald-800"
              />

              <div>
                <p className="font-semibold text-[#103e30]">
                  Keep your favourites everywhere
                </p>

                <p className="mt-1 text-sm text-zinc-600">
                  Sign in to synchronize your wishlist with your account.
                </p>
              </div>

            </div>

            <Link
              href="/login"
              className="rounded-xl bg-[#103e30] px-5 py-3 text-sm font-semibold text-white"
            >
              Sign in
            </Link>

          </div>
        )}

        {(error || loadError) && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error || loadError}

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                reload();
                setRetry(value => value + 1);
              }}
              className="font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            {message}

            <button
              type="button"
              onClick={() => setMessage("")}
              className="font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {(!ready || loading) && !error && (
          <div className="flex min-h-64 items-center justify-center gap-3 text-zinc-500">

            <Loader2
              size={25}
              className="animate-spin"
            />

            Loading your favourites...

          </div>
        )}

        {ready && !loading && !loadError && count === 0 && (
          <div className="rounded-3xl border border-zinc-200 bg-white px-6 py-20 text-center">

            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-[#f7f7f2]">
              <Heart
                size={44}
                className="text-[#103e30]"
              />
            </div>

            <h2 className="text-2xl font-bold">
              Your wishlist is empty
            </h2>

            <p className="mx-auto mt-3 max-w-md text-zinc-500">
              Discover something you love and tap the heart to save it for later.
            </p>

            <Link
              href="/#products"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#103e30] px-7 py-4 font-semibold text-white"
            >
              Explore products
              <ArrowRight size={18} />
            </Link>

          </div>
        )}

        {ready && !loading && visibleProducts.length > 0 && (
          <>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

              {visibleProducts.map(product => {
                const discount =
                  product.originalPrice > product.price
                    ? Math.round(
                        (1 - product.price / product.originalPrice) * 100
                      )
                    : 0;

                const available =
                  product.stock > cartQuantity(product._id);

                return (
                  <article
                    key={product._id}
                    className="overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:shadow-lg"
                  >

                    <div className="relative aspect-square overflow-hidden bg-zinc-100">

                      <Link href={`/products/${product._id}`}>

                        {product.image ? (
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="object-cover transition duration-500 hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-zinc-400">
                            {product.emoji}
                          </div>
                        )}

                      </Link>

                      {discount > 0 && (
                        <span className="absolute left-3 top-3 rounded-full bg-[#103e30] px-3 py-1 text-xs font-semibold text-white">
                          -{discount}%
                        </span>
                      )}

                      <button
                        type="button"
                        aria-label={`Remove ${product.name} from wishlist`}
                        title="Remove from wishlist"
                        disabled={busy}
                        onClick={() => void remove(product._id)}
                        className="absolute right-3 top-3 rounded-full bg-white p-3 shadow-sm transition hover:scale-110 disabled:opacity-40"
                      >
                        <Heart
                          size={20}
                          fill="#ef4444"
                          color="#ef4444"
                        />
                      </button>

                    </div>

                    <div className="p-5">

                      <p className="text-xs uppercase tracking-wider text-zinc-500">
                        {product.category}
                      </p>

                      <Link
                        href={`/products/${product._id}`}
                        className="mt-2 block font-bold hover:text-emerald-800"
                      >
                        {product.name}
                      </Link>

                      <div className="mt-3 flex flex-wrap items-center gap-2">

                        <span className="text-xl font-bold">
                          {money(product.price)}
                        </span>

                        {discount > 0 && (
                          <span className="text-sm text-zinc-400 line-through">
                            {money(product.originalPrice)}
                          </span>
                        )}

                      </div>

                      <p className={`mt-3 text-xs font-semibold ${product.stock > 0 ? "text-emerald-700" : "text-red-600"}`}>
                        {product.stock > 0
                          ? "In stock"
                          : "Out of stock"}
                      </p>

                      <button
                        type="button"
                        disabled={!available || !cartReady}
                        onClick={() => handleAdd(product)}
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#103e30] px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-zinc-300"
                      >
                        <ShoppingBag size={18} />

                        {product.stock === 0
                          ? "Out of stock"
                          : available
                            ? "Add to cart"
                            : "Stock limit reached"}

                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void remove(product._id)}
                        className="mt-3 flex w-full items-center justify-center gap-2 py-2 text-xs text-zinc-500 hover:text-red-600 disabled:opacity-40"
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>

                    </div>

                  </article>
                );
              })}

            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-zinc-200 bg-white p-6">

              <div>
                <p className="text-sm text-zinc-500">
                  Total value of saved products
                </p>

                <p className="mt-1 text-3xl font-bold">
                  {money(totalValue)}
                </p>
              </div>

              <Link
                href="/cart"
                className="inline-flex items-center gap-2 rounded-xl bg-[#103e30] px-7 py-4 font-semibold text-white"
              >
                View shopping bag
                <ArrowRight size={18} />
              </Link>

            </div>

          </>
        )}

        {ready && !loading && visibleMissing.length > 0 && (
          <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-5">

            <h2 className="font-semibold">
              Unavailable products
            </h2>

            {visibleMissing.map(id => (
              <div
                key={id}
                className="mt-3 flex items-center justify-between gap-3 border-t pt-3 text-sm"
              >
                This product is no longer available.

                <button
                  disabled={busy}
                  onClick={() => void remove(id)}
                  className="text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}

          </div>
        )}

      </section>

      <footer className="mt-10 border-t border-zinc-200 py-8 text-center text-sm text-zinc-500">
        NEXORA. Your favourites, always within reach.
      </footer>

    </main>
  );
}
