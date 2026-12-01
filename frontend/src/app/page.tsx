"use client";
import AccountButton from "../components/AccountButton";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ShoppingBag, Search, Heart, Sparkles, ArrowRight, Menu } from "lucide-react";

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
  stock: number;
};

const categories = ["All", "Electronics", "Fashion", "Accessories", "Home"];

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/products`)
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load products");
        return response.json();
      })
      .then((data) => {
        setProducts(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Unable to connect to the product API.");
        setLoading(false);
      });
  }, []);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState<string[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);

  const filtered = products.filter((p) =>
    (category === "All" || p.category === category) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-[#f7f7f5] text-zinc-900">
      <header className="sticky top-0 z-50 border-b bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-5">
          <h1 className="text-3xl font-black tracking-tighter">NEXORA.</h1>

          <div className="hidden gap-7 text-sm font-medium md:flex">
            <a href="#products">Shop</a>
            <a href="#categories">Categories</a>
            <a href="#products">New Arrivals</a>
          </div>

          <div className="flex items-center gap-5">
            <AccountButton />
            <div className="flex items-center gap-2 rounded-full bg-zinc-100 px-4 py-2">
              <Search size={18} />
              <input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-28 bg-transparent text-sm outline-none sm:w-40"
              />
            </div>
            <div className="relative">
              <Heart size={23} />
              <span className="absolute -right-2 -top-2 rounded-full bg-zinc-900 px-1.5 text-xs text-white">
                {wishlist.length}
              </span>
            </div>
            <div className="relative">
              <ShoppingBag size={23} />
              <span className="absolute -right-2 -top-2 rounded-full bg-zinc-900 px-1.5 text-xs text-white">
                {cart.length}
              </span>
            </div>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-8">
        <div className="rounded-3xl bg-[#182c26] px-8 py-20 text-white md:px-16">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-xs">
            <Sparkles size={15} /> THE FUTURE OF SHOPPING
          </div>
          <h2 className="max-w-3xl text-5xl font-bold tracking-tight md:text-7xl">
            Discover more.<br />Shop smarter.
          </h2>
          <p className="mt-6 max-w-lg text-lg text-white/70">
            Explore a curated collection of everyday essentials, premium fashion and innovative technology.
          </p>
          <a href="#products" className="mt-8 inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 font-semibold text-zinc-900">
            Explore Collection <ArrowRight size={18} />
          </a>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-7xl px-6 py-5">
        <h2 className="mb-5 text-2xl font-bold">Shop by category</h2>
        <div className="flex flex-wrap gap-3">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full border px-6 py-3 text-sm font-medium transition ${
                category === c ? "bg-zinc-900 text-white" : "bg-white hover:bg-zinc-100"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      <section id="products" className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 flex items-center gap-3">
          <Sparkles className="text-emerald-700" />
          <h2 className="text-3xl font-bold tracking-tight">Discover our collection</h2>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {filtered.map((product) => (
            <article key={product._id} className="group overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
              <div className="relative flex aspect-square overflow-hidden items-center justify-center bg-[#eaece8] text-7xl">
                <Link href={`/products/${product._id}`} aria-label={`View ${product.name}`} className="absolute inset-0 flex items-center justify-center">{product.image ? (
  <Image
    src={product.image}
    alt={product.name}
    fill
    sizes="(max-width: 768px) 50vw, 25vw"
    className="object-cover transition-transform duration-500 group-hover:scale-110"
  />
) : (
  <span>{product.emoji}</span>
)}</Link>
                <button
                  aria-label="Toggle wishlist"
                  onClick={() => setWishlist((old) =>
                    old.includes(product._id)
                      ? old.filter((id) => id !== product._id)
                      : [...old, product._id]
                  )}
                  className="absolute right-3 top-3 z-10 rounded-full bg-white p-2 shadow-md transition hover:scale-110"
                >
                  <Heart
                    size={20}
                    fill={wishlist.includes(product._id) ? "#ef4444" : "none"}
                    color={wishlist.includes(product._id) ? "#ef4444" : "currentColor"}
                  />
                </button>
              </div>
              <div className="p-4">
                <p className="text-xs text-zinc-500">{product.category}</p>
                <h3 className="mt-1 font-semibold"><Link href={`/products/${product._id}`} className="hover:text-emerald-800 hover:underline">{product.name}</Link></h3>
<p className="mt-2 text-sm text-amber-600">
  ★ {product.rating.toFixed(1)} / 5
</p>
<p className="mt-1 text-xs text-emerald-700">
  {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
</p>
{product.originalPrice > product.price && (
  <div className="mt-2 flex flex-wrap items-center gap-2">
    <span className="text-sm text-zinc-400 line-through">
      ₹{product.originalPrice.toLocaleString("en-IN")}
    </span>
    <span className="rounded bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-700">
      {Math.round((1 - product.price / product.originalPrice) * 100)}% OFF
    </span>
  </div>
)}
                <p className="mt-2 text-xl font-bold">
                  ₹{product.price.toLocaleString("en-IN")}
                </p>
                <button
                  onClick={() => setCart((old) => [...old, product._id])}
                  className="mt-4 w-full rounded-xl bg-zinc-900 py-3 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  Add to Cart
                </button>
              </div>
            </article>
          ))}
        </div>

        {loading && <p className="py-10 text-center">Loading products...</p>}
{error && <p className="py-10 text-center text-red-600">{error}</p>}
{!loading && !error && filtered.length === 0 && (
          <p className="py-16 text-center text-zinc-500">No products found.</p>
        )}
      </section>

      <footer className="mt-12 border-t bg-white px-6 py-10 text-center text-sm text-zinc-500">
        <p className="mb-2 text-2xl font-black text-zinc-900">NEXORA.</p>
        <p>Discover. Shop. Experience.</p>
        <p className="mt-4">© 2026 Nexora</p>
      </footer>
    </main>
  );
}





