"use client";
import AccountButton from "../components/AccountButton";
import { useCart } from "../context/CartContext";
import CartButton from "../components/CartButton";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Search, Heart, Sparkles, ArrowRight } from "lucide-react";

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



export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [categories, setCategories] =
    useState<string[]>(["All"]);

  const [categoryCounts, setCategoryCounts] =
    useState<Record<string, number>>({});

  const [categoryError, setCategoryError] =
    useState("");

  const [categoryLoading, setCategoryLoading] =
    useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const api =
          process.env.NEXT_PUBLIC_API_URL ||
          "http://localhost:3001";

        const response = await fetch(
          `${api}/api/categories`,
          {
            signal: controller.signal,
            cache: "no-store"
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load categories");
        }

        const data = await response.json();

        const counts: Record<string, number> = {
          All: data.total
        };

        const names = data.categories.map(
          (item: { name: string; count: number }) => {
            counts[item.name] = item.count;
            return item.name;
          }
        );

        if (!controller.signal.aborted) {
          setCategories(["All", ...names]);
          setCategoryCounts(counts);
          setCategoryError("");

          setCategory(current =>
            current === "All" || names.includes(current)
              ? current
              : "All"
          );
        }

      } catch {
        if (!controller.signal.aborted) {
          setCategoryError(
            "Categories temporarily unavailable."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCategoryLoading(false);
        }
      }
    }

    loadCategories();

    return () => controller.abort();
  }, []);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("0");
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [retry, setRetry] = useState(0);

  const { addToCart, ready } = useCart();
  const [wishlist, setWishlist] = useState<string[]>([]);

  const invalidPrice =
    (minPrice !== "" && (!Number.isFinite(Number(minPrice)) || Number(minPrice) < 0)) ||
    (maxPrice !== "" && (!Number.isFinite(Number(maxPrice)) || Number(maxPrice) < 0)) ||
    (minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice));

  function clearFilters() {
    setSearch("");
    setCategory("All");
    setMinPrice("");
    setMaxPrice("");
    setMinRating("0");
    setInStock(false);
    setSort("newest");
    setPage(1);
  }

  useEffect(() => {
    if (invalidPrice) return;

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          paginate: "true",
          page: String(page),
          limit: "6",
          sort
        });

        if (search.trim()) params.set("search", search.trim());
        if (category !== "All") params.set("category", category);
        if (minPrice !== "") params.set("minPrice", minPrice);
        if (maxPrice !== "") params.set("maxPrice", maxPrice);
        if (minRating !== "0") params.set("minRating", minRating);
        if (inStock) params.set("inStock", "true");

        const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

        const response = await fetch(
          `${api}/api/products?${params.toString()}`,
          {
            signal: controller.signal,
            cache: "no-store"
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load matching products.");
        }

        const data = await response.json();

        if (!Array.isArray(data.products) || !data.pagination) {
          throw new Error("Unexpected product API response.");
        }

        if (!controller.signal.aborted) {
          setProducts(data.products);
          setTotal(data.pagination.total);
          setTotalPages(data.pagination.totalPages);
        }

      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Unable to load products.");
          setProducts([]);
          setTotal(0);
          setTotalPages(0);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };

  }, [search, category, minPrice, maxPrice, minRating, inStock, sort, page, retry, invalidPrice]);

  const filtered = products;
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
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="w-28 bg-transparent text-sm outline-none sm:w-40"
              />
            </div>
            <div className="relative">
              <Heart size={23} />
              <span className="absolute -right-2 -top-2 rounded-full bg-zinc-900 px-1.5 text-xs text-white">
                {wishlist.length}
              </span>
            </div>
            <CartButton />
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
{categoryLoading && (
  <p className="mb-3 text-sm text-gray-500">
    Loading categories...
  </p>
)}

{categoryError && (
  <p className="mb-3 text-sm text-red-600">
    {categoryError}
  </p>
)}
        <div className="flex flex-wrap gap-3">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => { setCategory(c); setPage(1); }}
              className={`rounded-full border px-6 py-3 text-sm font-medium transition ${
                category === c ? "bg-zinc-900 text-white" : "bg-white hover:bg-zinc-100"
              }`}
            >
              <span>
                {c}
                {categoryCounts[c] !== undefined && (
                  <span className="ml-1 text-xs opacity-60">
                    ({categoryCounts[c]})
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section id="products" className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 flex items-center gap-3">
          <Sparkles className="text-emerald-700" />
          <h2 className="text-3xl font-bold tracking-tight">Discover our collection</h2>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">

          <aside className="rounded-2xl border border-zinc-200 bg-white p-6 lg:sticky lg:top-28">

            <div className="mb-6">
              <h3 className="text-xl font-bold">Advanced Product Filters</h3>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-2 text-sm font-medium text-emerald-800 underline"
              >
                Clear all filters
              </button>
            </div>

            <div className="border-t py-5">
              <h4 className="mb-4 font-semibold">Categories</h4>

              <div className="space-y-3">
                {categories.map((c) => (
                  <label key={c} className="flex cursor-pointer items-center gap-3 text-sm">
                    <input
                      type="radio"
                      name="product-category"
                      checked={category === c}
                      onChange={() => { setCategory(c); setPage(1); }}
                      className="accent-emerald-800"
                    />
                    <span>
                      {c}
                      {categoryCounts[c] !== undefined && (
                        <span className="ml-1 text-xs opacity-60">
                          ({categoryCounts[c]})
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="border-t py-5">
              <h4 className="mb-4 font-semibold">Price range</h4>

              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs text-zinc-500">
                  Min price
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={minPrice}
                    onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                    className="mt-2 w-full rounded-lg border px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-700"
                  />
                </label>

                <label className="text-xs text-zinc-500">
                  Max price
                  <input
                    type="number"
                    min="0"
                    placeholder="Any"
                    value={maxPrice}
                    onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                    className="mt-2 w-full rounded-lg border px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-700"
                  />
                </label>
              </div>

              {invalidPrice && (
                <p className="mt-2 text-xs text-red-600">
                  Enter a valid price range.
                </p>
              )}
            </div>

            <div className="border-t py-5">
              <h4 className="mb-4 font-semibold">Customer rating</h4>

              <div className="space-y-3">
                {["0", "3", "4", "4.5"].map((rating) => (
                  <label key={rating} className="flex cursor-pointer items-center gap-3 text-sm">
                    <input
                      type="radio"
                      name="product-rating"
                      checked={minRating === rating}
                      onChange={() => { setMinRating(rating); setPage(1); }}
                      className="accent-emerald-800"
                    />
                    {rating === "0" ? "All ratings" : `${rating} stars and above`}
                  </label>
                ))}
              </div>
            </div>

            <div className="border-t py-5">
              <h4 className="mb-4 font-semibold">Availability</h4>

              <label className="flex cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => { setInStock(e.target.checked); setPage(1); }}
                  className="h-4 w-4 accent-emerald-800"
                />
                In-stock products only
              </label>
            </div>

            <div className="rounded-xl bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-900">
              Filters are automatically applied to the product catalogue.
            </div>

          </aside>

          <div className="min-w-0">

            <div className="mb-5 rounded-2xl border bg-white p-4">
              <div className="mb-4 flex items-center gap-3 rounded-xl bg-zinc-100 px-4 py-3">
                <Search size={20} />
                <input
                  aria-label="Search product catalogue"
                  value={search}
                  maxLength={100}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  placeholder="Search products, descriptions and categories..."
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-zinc-500" aria-live="polite">
                  {invalidPrice ? "Invalid price range" : loading ? "Searching..." : error ? "Search unavailable" : `${total} products found`}
                </p>

                <label className="flex items-center gap-2 text-sm">
                  Sort by:
                  <select
                    value={sort}
                    onChange={(e) => { setSort(e.target.value); setPage(1); }}
                    className="max-w-full rounded-lg border bg-white px-3 py-2 outline-none"
                  >
                    <option value="newest">Newest arrivals</option>
                    <option value="price-low">Price: Low to high</option>
                    <option value="price-high">Price: High to low</option>
                    <option value="rating">Highest rated</option>
                    <option value="name-asc">Name: A to Z</option>
                    <option value="name-desc">Name: Z to A</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
          {(!invalidPrice && !loading && !error ? filtered : []).map((product) => (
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
                  disabled={!ready || product.stock === 0} onClick={() => addToCart(product, 1)}
                  className="mt-4 w-full rounded-xl bg-zinc-900 py-3 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  Add to Cart
                </button>
              </div>
            </article>
          ))}
        </div>

        {invalidPrice ? (
              <div className="rounded-2xl border bg-white p-10 text-center text-red-600">
                Please enter a valid price range.
              </div>
            ) : loading ? (
              <div className="py-16 text-center text-zinc-500">
                Loading products...
              </div>
            ) : error ? (
              <div className="rounded-2xl border bg-white p-10 text-center">
                <p className="text-red-600">{error}</p>
                <button
                  onClick={() => setRetry((old) => old + 1)}
                  className="mt-4 rounded-xl bg-zinc-900 px-6 py-3 text-white"
                >
                  Try again
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border bg-white px-6 py-16 text-center">
                <Search size={40} className="mx-auto mb-4 text-zinc-400" />
                <h3 className="text-xl font-bold">No products found</h3>
                <p className="mt-2 text-sm text-zinc-500">
                  Try a different search or adjust your filters.
                </p>
                <button
                  onClick={clearFilters}
                  className="mt-5 rounded-xl bg-emerald-900 px-6 py-3 text-sm text-white"
                >
                  Clear all filters
                </button>
              </div>
            ) : null}

            {!invalidPrice && !loading && !error && totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-4">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((old) => old - 1)}
                  className="rounded-xl border bg-white px-5 py-3 text-sm disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="text-sm font-medium">
                  Page {page} of {totalPages}
                </span>

                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((old) => old + 1)}
                  className="rounded-xl bg-zinc-900 px-5 py-3 text-sm text-white disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}

          </div>
        </div>
      </section>

      <footer className="mt-12 border-t bg-white px-6 py-10 text-center text-sm text-zinc-500">
        <p className="mb-2 text-2xl font-black text-zinc-900">NEXORA.</p>
        <p>Discover. Shop. Experience.</p>
        <p className="mt-4">© 2026 Nexora</p>
      <div className="mt-4 text-center text-sm">
  <a
    href="/image-credits.html"
    className="underline underline-offset-4"
  >
    Product Image Credits
  </a>
</div>
</footer>
    </main>
  );
}










