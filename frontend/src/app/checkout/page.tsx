"use client";

import { useState, useRef, FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Banknote,
  CheckCircle,
  ShieldCheck,
  ShoppingBag
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import AccountButton from "../../components/AccountButton";
import CartButton from "../../components/CartButton";

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3001";

const money = (value: number) =>
  `₹${value.toLocaleString("en-IN")}`;

type Order = {
  _id: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
};

export default function CheckoutPage() {
  const { user, token } = useAuth();

  const {
    items,
    ready,
    subtotal,
    cartCount,
    clearCart
  } = useCart();

  const [address, setAddress] = useState({
    fullName: user?.name || "",
    phone: "",
    addressLine: "",
    city: "",
    state: "",
    pinCode: "",
    country: "India"
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<Order | null>(null);

  const submitting = useRef(false);

  const pending = useRef<{
    id: string;
    payload: string;
  } | null>(null);

  function updateAddress(key: string, value: string) {
    setAddress(previous => ({
      ...previous,
      [key]: value
    }));
    setError("");
  }

  async function placeOrder(event: FormEvent) {
    event.preventDefault();

    if (submitting.current || !token || !items.length) {
      return;
    }

    setError("");

    const cleanAddress = {
      fullName: address.fullName.trim(),
      phone: address.phone.trim(),
      addressLine: address.addressLine.trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      pinCode: address.pinCode.trim(),
      country: "India"
    };

    if (
      cleanAddress.fullName.length < 2 ||
      cleanAddress.addressLine.length < 10 ||
      cleanAddress.city.length < 2 ||
      cleanAddress.state.length < 2
    ) {
      setError("Please enter complete delivery details.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(cleanAddress.phone)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }

    if (!/^[1-9]\d{5}$/.test(cleanAddress.pinCode)) {
      setError("Enter a valid 6-digit PIN code.");
      return;
    }

    const payload = {
      items: items.map(item => ({
        productId: item._id,
        quantity: item.quantity
      })),
      shippingAddress: cleanAddress,
      paymentMethod: "COD"
    };

    const serialized = JSON.stringify(payload);

    if (
      pending.current &&
      pending.current.payload !== serialized
    ) {
      setError(
        "An earlier order attempt is unresolved. " +
        "Restore the original details before retrying."
      );
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      if (!pending.current) {

        // Check current prices and stock before submission.
        for (const item of items) {
          const check = await fetch(
            `${API}/api/products/${item._id}`,
            { cache: "no-store" }
          );

          if (!check.ok) {
            throw new Error(
              `${item.name} is no longer available.`
            );
          }

          const product = await check.json();

          if (product.stock < item.quantity) {
            throw new Error(
              `Insufficient stock for ${item.name}. ` +
              "Please update your shopping bag."
            );
          }

          if (product.price !== item.price) {
            throw new Error(
              `The price of ${item.name} has changed. ` +
              "Remove it from your bag and add it again."
            );
          }
        }

        pending.current = {
          id: crypto.randomUUID(),
          payload: serialized
        };
      }

      const response = await fetch(
        `${API}/api/orders`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },

          body: JSON.stringify({
            ...payload,
            requestId: pending.current.id
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        if ([400, 409].includes(response.status)) {
          pending.current = null;
        }

        if (response.status === 401) {
          throw new Error(
            "Session expired. Check your existing orders " +
            "before signing in and retrying."
          );
        }

        throw new Error(
          data.message || "Unable to place order."
        );
      }

      setOrder(data.order);
      pending.current = null;
      clearCart();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to confirm order."
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  const fields = [
    {
      key: "fullName",
      label: "Full Name",
      placeholder: "Enter your full name",
      max: 100
    },
    {
      key: "phone",
      label: "Mobile Number",
      placeholder: "10-digit mobile number",
      max: 10
    },
    {
      key: "city",
      label: "City",
      placeholder: "Enter city",
      max: 100
    },
    {
      key: "state",
      label: "State",
      placeholder: "Enter state",
      max: 100
    },
    {
      key: "pinCode",
      label: "PIN Code",
      placeholder: "6-digit PIN code",
      max: 6
    }
  ] as const;

  return (
    <main className="min-h-screen bg-[#f7f7f5] text-zinc-900">

      <header className="sticky top-0 z-40 border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link
            href="/"
            className="text-3xl font-black tracking-tighter"
          >
            NEXORA.
          </Link>

          <div className="flex items-center gap-5">
            <AccountButton />
            <CartButton />
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">

        {order ? (

          <div className="mx-auto max-w-xl rounded-3xl border bg-white p-10 text-center">

            <CheckCircle
              size={72}
              className="mx-auto mb-6 text-emerald-600"
            />

            <h1 className="mb-4 text-4xl font-bold">
              Order Placed!
            </h1>

            <p className="mb-8 text-zinc-500">
              Your demo order has been recorded successfully.
            </p>

            <div className="space-y-4 rounded-xl bg-zinc-50 p-5 text-left text-sm">

              <p className="break-all">
                <strong>Order ID:</strong> {order._id}
              </p>

              <p>
                <strong>Total:</strong> {money(order.totalAmount)}
              </p>

              <p>
                <strong>Payment:</strong> Cash on Delivery
              </p>

              <p>
                <strong>Payment Status:</strong> {order.paymentStatus}
              </p>

              <p>
                <strong>Order Status:</strong> {order.status}
              </p>

            </div>

            <p className="mt-5 text-xs text-zinc-500">
              No payment has been collected.
              No actual shipment will occur.
            </p>

            <Link
              href="/"
              className="mt-8 inline-flex items-center gap-3 rounded-xl bg-[#182c26] px-7 py-4 font-semibold text-white"
            >
              Continue Shopping
              <ArrowRight size={18} />
            </Link>
            <Link
              href={`/orders/${order._id}`}
              className="mt-4 flex w-full items-center justify-center rounded-xl border border-emerald-800 px-6 py-3 font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              View Order Details
            </Link>

            <Link
              href="/orders"
              className="mt-4 block text-center text-sm text-zinc-500 underline"
            >
              View All My Orders
            </Link>


          </div>

        ) : !ready ? (

          <p>Loading checkout...</p>

        ) : items.length === 0 ? (

          <div className="rounded-3xl border bg-white p-12 text-center">

            <ShoppingBag
              size={55}
              className="mx-auto mb-5 text-zinc-300"
            />

            <h1 className="mb-4 text-3xl font-bold">
              Your shopping bag is empty
            </h1>

            <Link
              href="/"
              className="text-emerald-800 underline"
            >
              Explore Products
            </Link>

          </div>

        ) : !user || !token ? (

          <div className="mx-auto max-w-lg rounded-3xl border bg-white p-10 text-center">

            <ShieldCheck
              size={55}
              className="mx-auto mb-5 text-emerald-700"
            />

            <h1 className="mb-4 text-3xl font-bold">
              Sign in to checkout
            </h1>

            <p className="mb-7 text-zinc-500">
              Sign in and return to your shopping bag
              to complete your order.
            </p>

            <Link
              href="/login"
              className="inline-block rounded-xl bg-[#182c26] px-8 py-4 font-semibold text-white"
            >
              Sign In
            </Link>

          </div>

        ) : (

          <>

            <Link
              href="/cart"
              className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-500"
            >
              <ArrowLeft size={18} />
              Back to Shopping Bag
            </Link>

            <h1 className="mb-3 text-4xl font-bold tracking-tight">
              Checkout
            </h1>

            <p className="mb-9 text-zinc-500">
              Complete your delivery details and review your order.
            </p>

            <form
              onSubmit={placeOrder}
              className="grid items-start gap-8 lg:grid-cols-[1fr_380px]"
            >

              <div className="space-y-6">

                <section className="rounded-2xl border bg-white p-6">

                  <div className="mb-6 flex items-center gap-3">

                    <MapPin className="text-emerald-800" />

                    <h2 className="text-xl font-bold">
                      Delivery Address
                    </h2>

                  </div>

                  <p className="mb-6 text-sm text-zinc-500">
                    Ordering as {user.email}
                  </p>

                  <fieldset
                    disabled={loading}
                    className="grid gap-5 sm:grid-cols-2"
                  >

                    {fields.map(field => (

                      <label key={field.key} className="block">

                        <span className="mb-2 block text-sm font-medium">
                          {field.label}
                        </span>

                        <input
                          required
                          value={address[field.key]}
                          onChange={event =>
                            updateAddress(
                              field.key,
                              event.target.value
                            )
                          }
                          placeholder={field.placeholder}
                          maxLength={field.max}
                          inputMode={
                            field.key === "phone" ||
                            field.key === "pinCode"
                              ? "numeric"
                              : "text"
                          }
                          className="w-full rounded-xl border border-zinc-300 px-4 py-3 outline-none focus:border-emerald-700"
                        />

                      </label>

                    ))}

                    <label className="block">

                      <span className="mb-2 block text-sm font-medium">
                        Country
                      </span>

                      <input
                        value="India"
                        readOnly
                        className="w-full rounded-xl border bg-zinc-50 px-4 py-3"
                      />

                    </label>

                    <label className="block sm:col-span-2">

                      <span className="mb-2 block text-sm font-medium">
                        Complete Street Address
                      </span>

                      <textarea
                        required
                        rows={3}
                        minLength={10}
                        maxLength={300}
                        value={address.addressLine}
                        onChange={event =>
                          updateAddress(
                            "addressLine",
                            event.target.value
                          )
                        }
                        placeholder="House number, street, area and landmark"
                        className="w-full rounded-xl border border-zinc-300 px-4 py-3 outline-none focus:border-emerald-700"
                      />

                    </label>

                  </fieldset>

                </section>

                <section className="rounded-2xl border bg-white p-6">

                  <h2 className="mb-5 text-xl font-bold">
                    Payment Method
                  </h2>

                  <div className="flex items-center gap-4 rounded-xl border border-emerald-700 bg-emerald-50 p-5">

                    <Banknote className="text-emerald-800" />

                    <div className="flex-1">

                      <p className="font-semibold">
                        Cash on Delivery
                      </p>

                      <p className="mt-1 text-sm text-zinc-500">
                        Demo payment method. No money collected.
                      </p>

                    </div>

                    <CheckCircle
                      size={20}
                      className="text-emerald-700"
                    />

                  </div>

                  <p className="mt-4 text-xs text-zinc-500">
                    Online payments will be available in a later phase.
                  </p>

                </section>

              </div>

              <aside className="rounded-2xl border bg-white p-6 lg:sticky lg:top-28">

                <h2 className="mb-2 text-2xl font-bold">
                  Order Summary
                </h2>

                <p className="mb-6 text-sm text-zinc-500">
                  {cartCount} item(s)
                </p>

                <div className="max-h-80 space-y-5 overflow-y-auto">

                  {items.map(item => (

                    <div
                      key={item._id}
                      className="flex items-center gap-3"
                    >

                      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-100">

                        {item.image ? (

                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />

                        ) : (

                          <span className="text-3xl">
                            {item.emoji}
                          </span>

                        )}

                      </div>

                      <div className="flex-1">

                        <p className="text-sm font-medium">
                          {item.name}
                        </p>

                        <p className="mt-1 text-xs text-zinc-500">
                          Quantity: {item.quantity}
                        </p>

                      </div>

                      <span className="text-sm font-semibold">
                        {money(item.price * item.quantity)}
                      </span>

                    </div>

                  ))}

                </div>

                <hr className="my-6 border-zinc-200" />

                <div className="space-y-4 text-sm">

                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{money(subtotal)}</span>
                  </div>

                  <div className="flex justify-between">
                    <span>Delivery</span>
                    <span className="text-emerald-700">
                      FREE
                    </span>
                  </div>

                </div>

                <hr className="my-6 border-zinc-200" />

                <div className="flex items-center justify-between">

                  <span className="font-semibold">
                    Estimated Total
                  </span>

                  <span className="text-2xl font-bold">
                    {money(subtotal)}
                  </span>

                </div>

                {error && (

                  <p
                    role="alert"
                    className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700"
                  >
                    {error}
                  </p>

                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-[#182c26] py-4 font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
                >

                  {loading
                    ? "Placing Order..."
                    : "Place Demo Order"}

                  {!loading && <ArrowRight size={18} />}

                </button>

                <div className="mt-5 flex items-center justify-center gap-2 text-xs text-zinc-500">

                  <ShieldCheck size={15} />

                  Authenticated Checkout

                </div>

              </aside>

            </form>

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

