"use client";
import ProductReviews from "../../../components/ProductReviews";

import WishlistHeart from "../../../components/WishlistHeart";
import WishlistButton from "../../../components/WishlistButton";

import { Suspense } from "react";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import AccountButton from "../../../components/AccountButton";
import { useCart } from "../../../context/CartContext";
import CartButton from "../../../components/CartButton";
import {
  ArrowLeft,
  ChevronRight,
  ShoppingBag,
  Minus,
  Plus,
  Star,
  ZoomIn,
  X,
  Package
} from "lucide-react";

type Product = {
  _id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  originalPrice: number;
  emoji: string;
  image: string;
  rating: number;
  reviewCount?: number;
  stock: number;
};

const API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

const money = (price: number) =>
  `₹${price.toLocaleString("en-IN")}`;

function ProductDetailPageContent() {
  const { id } = useParams<{ id: string }>();

  return <ProductDetails key={id} id={id} />;
}

function ProductDetails({ id }: { id: string }) {
  const router = useRouter();
  const { addToCart, items, ready } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProduct() {
      try {
        const response = await fetch(
          `${API}/api/products/${encodeURIComponent(id)}`,
          { signal: controller.signal }
        );

        if (response.status === 404 || response.status === 400) {
          throw new Error("Product not found.");
        }

        if (!response.ok) {
          throw new Error("Unable to load product.");
        }

        const data: Product = await response.json();

        if (controller.signal.aborted) return;

        setProduct(data);
        setLoading(false);

        try {
          const result = await fetch(
            `${API}/api/products`,
            { signal: controller.signal }
          );

          if (result.ok) {
            const items: Product[] = await result.json();

            if (!controller.signal.aborted) {
              setRelated(
                items.filter(item =>
                  item.category === data.category &&
                  item._id !== data._id
                ).slice(0, 4)
              );
            }
          }
        } catch {
          // Related products are optional.
        }

      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (!zoom) return;

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setZoom(false);
    }

    window.addEventListener("keydown", handleKey);

    return () =>
      window.removeEventListener("keydown", handleKey);
  }, [zoom]);

  const discount =
    product && product.originalPrice > product.price
      ? Math.round(
          (1 - product.price / product.originalPrice) * 100
        )
      : 0;

  return (
    <main className="min-h-screen bg-[#f7f7f5] text-zinc-900">

      <header className="sticky top-0 z-40 border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-3xl font-black tracking-tighter">
            NEXORA.
          </Link>

          <div className="flex items-center gap-5">
            <AccountButton />
            <WishlistButton /><CartButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">

        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-emerald-800">
          <ArrowLeft size={18} />
          Back to store
        </Link>

        {loading && (
          <div className="grid animate-pulse gap-10 md:grid-cols-2">
            <div className="aspect-square rounded-3xl bg-zinc-200" />
            <div className="space-y-6 py-8">
              <div className="h-6 w-1/3 rounded bg-zinc-200" />
              <div className="h-12 rounded bg-zinc-200" />
              <div className="h-8 w-1/2 rounded bg-zinc-200" />
              <div className="h-32 rounded bg-zinc-200" />
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-3xl border bg-white p-12 text-center">
            <Package size={48} className="mx-auto mb-5 text-zinc-400" />
            <h1 className="mb-4 text-3xl font-bold">{error}</h1>
            <Link href="/" className="inline-block rounded-xl bg-[#182c26] px-6 py-3 text-white">
              Explore products
            </Link>
          </div>
        )}

        {!loading && !error && product && (
          <>
            <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
              <Link href="/">Home</Link>
              <ChevronRight size={14} />
              <span>{product.category}</span>
              <ChevronRight size={14} />
              <span className="font-medium text-zinc-900">
                {product.name}
              </span>
            </nav>

            <section className="grid gap-10 lg:grid-cols-2 lg:gap-16">

              <div>
                <div className="group relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl bg-[#eaece8]">

                  {product.image ? (
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <span className="text-9xl">{product.emoji}</span>
                  )}

                  {discount > 0 && (
                    <span className="absolute left-5 top-5 rounded-full bg-[#182c26] px-4 py-2 text-sm font-semibold text-white">
                      {discount}% OFF
                    </span>
                  )}

                  {product.image && (
                    <button
                      aria-label="Enlarge product image"
                      onClick={() => setZoom(true)}
                      className="absolute bottom-5 right-5 rounded-full bg-white p-4 shadow-md"
                    >
                      <ZoomIn size={23} />
                    </button>
                  )}
                </div>

                <p className="mt-4 text-center text-sm text-zinc-500">
                  {product.image
                    ? "Click the zoom icon to enlarge the image"
                    : "Product image unavailable"}
                </p>
              </div>

              <div className="py-3">
                <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-emerald-800">
                  {product.category}
                </p>

                <h1 className="mb-5 text-4xl font-bold tracking-tight md:text-5xl">
                  {product.name}
                </h1>

                <div className="mb-6 flex items-center gap-2">
                  <Star size={20} fill="#eab308" color="#eab308" />
                  <span className="font-semibold">
                    {product.reviewCount ? `${product.rating.toFixed(1)} / 5` : "Not rated yet"}
                  </span>
                  <span className="text-sm text-zinc-500">
                    {product.reviewCount || 0} verified reviews
                  </span>
                </div>

                <div className="mb-3 flex flex-wrap items-center gap-4">
                  <span className="text-4xl font-bold">
                    {money(product.price)}
                  </span>

                  {discount > 0 && (
                    <span className="text-xl text-zinc-400 line-through">
                      {money(product.originalPrice)}
                    </span>
                  )}
                </div>

                {discount > 0 && (
                  <p className="mb-5 font-medium text-emerald-700">
                    You save {money(product.originalPrice - product.price)}
                    {" "}({discount}%)
                  </p>
                )}

                <hr className="my-7 border-zinc-200" />

                <h2 className="mb-3 text-lg font-semibold">
                  About this product
                </h2>

                <p className="leading-relaxed text-zinc-600">
                  {product.description}
                </p>

                <p className={`my-6 font-medium ${
                  product.stock > 0
                    ? "text-emerald-700"
                    : "text-red-600"
                }`}>
                  {product.stock > 0
                    ? `${product.stock} items in stock`
                    : "Out of stock"}
                </p>

                <p className="mb-3 text-sm font-semibold">Quantity</p>

                <div className="inline-flex items-center rounded-xl border border-zinc-300 bg-white">
                  <button
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1 || product.stock === 0}
                    onClick={() => {
                      setQuantity(old => Math.max(1, old - 1));
                      setMessage("");
                    }}
                    className="p-4 disabled:opacity-30"
                  >
                    <Minus size={20} />
                  </button>

                  <span className="min-w-12 text-center font-semibold">
                    {product.stock > 0 ? quantity : 0}
                  </span>

                  <button
                    aria-label="Increase quantity"
                    disabled={quantity >= product.stock}
                    onClick={() => {
                      setQuantity(old => Math.min(product.stock, old + 1));
                      setMessage("");
                    }}
                    className="p-4 disabled:opacity-30"
                  >
                    <Plus size={20} />
                  </button>
                </div>

                <p className="mb-7 mt-4 text-sm text-zinc-600">
                  Total:{" "}
                  <span className="font-bold text-zinc-900">
                    {money(product.price * (product.stock > 0 ? quantity : 0))}
                  </span>
                </p>

                <div className="flex gap-3">
                  <button
                    disabled={!ready || product.stock === 0}
                    onClick={() => {
  const existing = items.find(item => item._id === product._id);
  const available = Math.max(0, product.stock - (existing?.quantity || 0));
  if (quantity > available) {
    setMessage(`Only ${available} more item(s) can be added.`);
    return;
  }
  addToCart(product, quantity);
  setMessage(`${quantity} item(s) added to your shopping bag.`);
}}
                    className="flex flex-1 items-center justify-center gap-3 rounded-xl bg-[#182c26] py-4 font-semibold text-white hover:bg-emerald-900 disabled:opacity-40"
                  >
                    <ShoppingBag size={20} />
                    Add to Cart
                  </button>

                  <WishlistHeart productId={product._id} size={24} className="rounded-xl border border-zinc-300 bg-white px-5 hover:border-red-400" />
                </div>

                <button
                  disabled={!ready || product.stock === 0}
                  onClick={() => {
  const existing = items.find(item => item._id === product._id);
  const available = Math.max(0, product.stock - (existing?.quantity || 0));
  if (quantity > available) {
    setMessage(`Only ${available} more item(s) can be added.`);
    return;
  }
  addToCart(product, quantity);
  router.push("/cart");
}}
                  className="mt-4 w-full rounded-xl border border-[#182c26] py-4 font-semibold text-[#182c26] hover:bg-emerald-50 disabled:opacity-40"
                >
                  Buy Now
                </button>

                {message && (
                  <div role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                    {message}
                  </div>
                )}
              </div>
            </section>
            <ProductReviews
              key={product._id}
              productId={product._id}
              onRatingChange={summary => {
                setProduct(current =>
                  current && current._id === product._id
                    ? {
                        ...current,
                        rating: summary.average,
                        reviewCount: summary.total
                      }
                    : current
                );
              }}
            />


            {related.length > 0 && (
              <section className="mt-20">
                <h2 className="mb-2 text-3xl font-bold tracking-tight">
                  You may also like
                </h2>
                <p className="mb-8 text-zinc-500">
                  Explore more from {product.category}.
                </p>

                <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
                  {related.map(item => (
                    <Link
                      key={item._id}
                      href={`/products/${item._id}`}
                      className="group overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:shadow-lg"
                    >
                      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-[#eaece8]">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="(max-width: 768px) 50vw, 25vw"
                            className="object-cover transition duration-500 group-hover:scale-110"
                          />
                        ) : (
                          <span className="text-6xl">{item.emoji}</span>
                        )}
                      </div>

                      <div className="p-4">
                        <p className="text-xs text-zinc-500">
                          {item.category}
                        </p>
                        <h3 className="mt-2 font-semibold">{item.name}</h3>
                        <p className="mt-2 text-lg font-bold">
                          {money(item.price)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {zoom && product.image && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Enlarged product image"
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-8"
                onClick={() => setZoom(false)}
              >
                <button
                  autoFocus
                  aria-label="Close image"
                  onClick={() => setZoom(false)}
                  className="absolute right-6 top-6 z-10 rounded-full bg-white p-3 text-black"
                >
                  <X size={25} />
                </button>

                <div
                  className="relative h-[80vh] w-full max-w-4xl"
                  onClick={event => event.stopPropagation()}
                >
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="100vw"
                    className="object-contain"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <footer className="mt-16 border-t bg-white px-6 py-10 text-center text-sm text-zinc-500">
        <p className="mb-2 text-2xl font-black text-zinc-900">
          NEXORA.
        </p>
        <p>Discover. Shop. Experience.</p>
        <p className="mt-4">© 2026 Nexora</p>
      </footer>
    </main>
  );
}


export default function ProductDetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#f7f7f5] p-10 text-center">
        Loading product details...
      </div>
    }>
      <ProductDetailPageContent />
    </Suspense>
  );
}
