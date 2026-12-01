"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  Lock
} from "lucide-react";

import { useCart } from "../../context/CartContext";
import AccountButton from "../../components/AccountButton";
import CartButton from "../../components/CartButton";

const money = (value: number) =>
  `₹${value.toLocaleString("en-IN")}`;

export default function CartPage() {
  const {
    items,
    ready,
    cartCount,
    subtotal,
    originalTotal,
    totalSavings,
    updateQuantity,
    removeFromCart,
    clearCart
  } = useCart();

  return (
    <main className="min-h-screen bg-[#f7f7f5] text-zinc-900">

      <header className="sticky top-0 z-40 border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link href="/" className="text-3xl font-black tracking-tighter">
            NEXORA.
          </Link>

          <div className="flex items-center gap-5">
            <AccountButton />
            <CartButton />
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">

        <Link
          href="/#products"
          className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-emerald-800"
        >
          <ArrowLeft size={18} />
          Continue shopping
        </Link>

        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
          Shopping Bag
        </h1>

        {!ready && (
          <p className="mt-8 text-zinc-500">
            Loading your shopping bag...
          </p>
        )}

        {ready && items.length === 0 && (
          <div className="mt-10 rounded-3xl border bg-white px-6 py-20 text-center">

            <ShoppingBag
              size={64}
              className="mx-auto mb-6 text-zinc-300"
            />

            <h2 className="mb-3 text-2xl font-bold">
              Your shopping bag is empty
            </h2>

            <p className="mb-8 text-zinc-500">
              Discover something you love and add it to your bag.
            </p>

            <Link
              href="/#products"
              className="inline-flex items-center gap-3 rounded-xl bg-[#182c26] px-7 py-4 font-semibold text-white"
            >
              Explore products
              <ArrowRight size={18} />
            </Link>

          </div>
        )}

        {ready && items.length > 0 && (
          <>

            <div className="mb-8 mt-4 flex items-center justify-between">

              <p className="text-zinc-500">
                {cartCount} item(s) in your shopping bag
              </p>

              <button
                onClick={() => {
                  if (window.confirm("Remove all items from your bag?")) {
                    clearCart();
                  }
                }}
                className="text-sm text-red-600 hover:underline"
              >
                Clear bag
              </button>

            </div>

            <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">

              <section className="space-y-4">

                {items.map(item => (

                  <article
                    key={item._id}
                    className="flex flex-col gap-5 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row"
                  >

                    <Link
                      href={`/products/${item._id}`}
                      className="relative flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#eaece8] sm:h-36 sm:w-36"
                    >

                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="(max-width: 640px) 100vw, 144px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="text-5xl">{item.emoji}</span>
                      )}

                    </Link>

                    <div className="flex flex-1 flex-col justify-between">

                      <div className="flex items-start justify-between gap-3">

                        <div>
                          <p className="text-xs uppercase tracking-wider text-zinc-500">
                            {item.category}
                          </p>

                          <Link
                            href={`/products/${item._id}`}
                            className="mt-1 block text-lg font-semibold hover:text-emerald-800"
                          >
                            {item.name}
                          </Link>

                          <p className="mt-2 font-semibold">
                            {money(item.price)}

                            {item.originalPrice > item.price && (
                              <span className="ml-3 text-sm font-normal text-zinc-400 line-through">
                                {money(item.originalPrice)}
                              </span>
                            )}
                          </p>
                        </div>

                        <button
                          aria-label={`Remove ${item.name}`}
                          onClick={() => removeFromCart(item._id)}
                          className="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={20} />
                        </button>

                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">

                        <div className="inline-flex items-center rounded-lg border">

                          <button
                            aria-label={`Decrease ${item.name} quantity`}
                            disabled={item.quantity <= 1}
                            onClick={() =>
                              updateQuantity(
                                item._id,
                                item.quantity - 1
                              )
                            }
                            className="p-3 disabled:opacity-30"
                          >
                            <Minus size={16} />
                          </button>

                          <span className="min-w-9 text-center font-semibold">
                            {item.quantity}
                          </span>

                          <button
                            aria-label={`Increase ${item.name} quantity`}
                            disabled={item.quantity >= item.stock}
                            onClick={() =>
                              updateQuantity(
                                item._id,
                                item.quantity + 1
                              )
                            }
                            className="p-3 disabled:opacity-30"
                          >
                            <Plus size={16} />
                          </button>

                        </div>

                        <p className="text-lg font-bold">
                          {money(item.price * item.quantity)}
                        </p>

                      </div>

                    </div>

                  </article>

                ))}

              </section>

              <aside className="rounded-2xl border border-zinc-200 bg-white p-6 lg:sticky lg:top-28">

                <h2 className="mb-7 text-2xl font-bold">
                  Order Summary
                </h2>

                <div className="space-y-4 text-sm">

                  <div className="flex justify-between gap-3">
                    <span className="text-zinc-500">
                      Original price
                    </span>
                    <span>{money(originalTotal)}</span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-zinc-500">
                      Product discount
                    </span>
                    <span className="font-medium text-emerald-700">
                      -{money(totalSavings)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-zinc-500">
                      Delivery
                    </span>
                    <span className="font-medium text-emerald-700">
                      FREE
                    </span>
                  </div>

                </div>

                <hr className="my-6 border-zinc-200" />

                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold">
                    Total amount
                  </span>
                  <span className="text-2xl font-bold">
                    {money(subtotal)}
                  </span>
                </div>

                {totalSavings > 0 && (
                  <p className="mt-5 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
                    You are saving {money(totalSavings)} on this order.
                  </p>
                )}

                <Link
                  href="/checkout"
                  className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-[#182c26] py-4 font-semibold text-white hover:bg-emerald-900"
                >
                  Proceed to Checkout
                  <ArrowRight size={19} />
                </Link>

                <div className="mt-5 flex items-center justify-center gap-2 text-xs text-zinc-500">
                  <Lock size={14} />
                  Order review before confirmation
                </div>

                <p className="mt-4 text-center text-xs text-zinc-500">
                  Prices and availability will be verified at checkout.
                </p>

              </aside>

            </div>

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
