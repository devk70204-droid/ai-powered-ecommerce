"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Package,
  Truck,
  CheckCircle,
  ShoppingBag
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import AccountButton from "../../components/AccountButton";
import CartButton from "../../components/CartButton";
import { Order, money, formatDate } from "../../types/order";

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3001";

export default function OrdersPage() {
  const { user, token } = useAuth();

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

      <div className="mx-auto max-w-5xl px-6 py-10">
        <Link
          href="/account"
          className="mb-7 inline-flex items-center gap-2 text-sm text-zinc-500"
        >
          <ArrowLeft size={18} />
          Back to My Account
        </Link>

        <h1 className="text-4xl font-bold">My Orders</h1>

        <p className="mb-9 mt-3 text-zinc-500">
          View your purchases and order status.
        </p>

        {!user || !token ? (
          <div className="rounded-3xl border bg-white p-10 text-center">
            <Package size={55} className="mx-auto mb-5 text-zinc-400" />

            <h2 className="text-2xl font-bold">
              Sign in to view your orders
            </h2>

            <Link
              href="/login"
              className="mt-6 inline-block rounded-xl bg-[#182c26] px-8 py-3 text-white"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <OrderList key={token} token={token} />
        )}
      </div>
    </main>
  );
}

function OrderList({ token }: { token: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      try {
        const response = await fetch(`${API}/api/orders`, {
          headers: {
            Authorization: `Bearer ${token}`
          },
          cache: "no-store",
          signal: controller.signal
        });

        if (response.status === 401) {
          throw new Error("Session expired. Please sign in again.");
        }

        if (!response.ok) {
          throw new Error("Unable to load orders.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Unexpected order response.");
        }

        setOrders(data);

      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load orders."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => controller.abort();
  }, [token, reload]);

  const isActive = (order: Order) =>
    ["placed", "processing", "shipped"].includes(order.status);

  const active = orders.filter(isActive).length;

  const delivered = orders.filter(
    order => order.status === "delivered"
  ).length;

  const filtered = orders.filter(order =>
    filter === "all" ||
    (filter === "active"
      ? isActive(order)
      : order.status === filter)
  );

  if (loading) {
    return <p className="py-10">Loading your orders...</p>;
  }

  if (error) {
    return (
      <div className="rounded-2xl border bg-white p-6">
        <p role="alert" className="text-red-700">{error}</p>

        <button
          onClick={() => {
            setError("");
            setLoading(true);
            setReload(value => value + 1);
          }}
          className="mt-4 rounded-lg bg-zinc-900 px-5 py-2 text-white"
        >
          Try Again
        </button>

        <Link href="/login" className="ml-4 underline">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-8 grid grid-cols-3 gap-3">
        {[
          { label: "Recent Orders", value: orders.length, Icon: Package },
          { label: "Active Orders", value: active, Icon: Truck },
          { label: "Delivered", value: delivered, Icon: CheckCircle }
        ].map(({ label, value, Icon }) => (
          <div key={label} className="rounded-2xl border bg-white p-4 sm:p-6">
            <Icon className="mb-4 text-emerald-800" size={24} />
            <p className="text-3xl font-bold">{value}</p>
            <p className="mt-2 text-xs text-zinc-500 sm:text-sm">
              {label}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {["all", "active", "delivered", "cancelled"].map(value => (
          <button
            key={value}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={`rounded-full border px-5 py-2 text-sm capitalize ${
              filter === value
                ? "bg-[#182c26] text-white"
                : "bg-white text-zinc-600"
            }`}
          >
            {value === "all" ? "All Orders" : value}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border bg-white p-12 text-center">
          <ShoppingBag size={55} className="mx-auto mb-5 text-zinc-300" />

          <h2 className="text-2xl font-bold">No orders found</h2>

          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-[#182c26] px-6 py-3 text-white"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {filtered.map(order => (
            <article
              key={order._id}
              className="overflow-hidden rounded-2xl border bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b bg-zinc-50 p-5">
                <div>
                  <p className="font-bold">
                    Order #{order._id.slice(-8).toUpperCase()}
                  </p>

                  <p className="mt-1 text-xs text-zinc-500">
                    Placed on {formatDate(order.createdAt)}
                  </p>
                </div>

                <span className={`rounded-full px-4 py-2 text-xs font-semibold capitalize ${
                  order.status === "cancelled"
                    ? "bg-red-100 text-red-700"
                    : "bg-emerald-100 text-emerald-800"
                }`}>
                  {order.status}
                </span>
              </div>

              <div className="space-y-5 p-5">
                {order.items.map(item => (
                  <div key={item.product} className="flex items-center gap-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <Package className="absolute left-6 top-6 text-zinc-400" />
                      )}
                    </div>

                    <div className="flex-1">
                      <Link
                        href={`/products/${item.product}`}
                        className="font-semibold hover:underline"
                      >
                        {item.name}
                      </Link>

                      <p className="mt-2 text-sm text-zinc-500">
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <p className="font-bold">
                      {money(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t p-5">
                <div>
                  <p className="text-xs text-zinc-500">Order Total</p>

                  <p className="text-xl font-bold">
                    {money(order.totalAmount)}
                  </p>

                  <p className="mt-1 text-xs capitalize text-zinc-500">
                    {order.paymentMethod} - {order.paymentStatus}
                  </p>
                </div>

                <Link
                  href={`/orders/${order._id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#182c26] px-5 py-3 text-sm font-medium text-white"
                >
                  View Details
                  <ArrowRight size={17} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="mt-6 text-xs text-zinc-500">
        Showing up to 100 recent orders.
      </p>
    </>
  );
}
