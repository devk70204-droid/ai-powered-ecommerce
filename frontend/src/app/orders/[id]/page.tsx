"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

import {
  ArrowLeft,
  Package,
  MapPin,
  Banknote,
  CheckCircle
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import AccountButton from "../../../components/AccountButton";
import CartButton from "../../../components/CartButton";
import { Order, money, formatDate } from "../../../types/order";

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3001";

const stages = [
  "placed",
  "processing",
  "shipped",
  "delivered"
];

export default function OrderDetailsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#f7f7f5] p-10 text-center">
        Loading order details...
      </div>
    }>
      <OrderDetailsPageContent />
    </Suspense>
  );
}

function OrderDetailsPageContent() {
  const { id } = useParams<{ id: string }>();
  const { user, token } = useAuth();

  return (
    <main className="min-h-screen bg-[#f7f7f5] text-zinc-900">
      <header className="border-b bg-white">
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
          href="/orders"
          className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-500"
        >
          <ArrowLeft size={18} />
          Back to My Orders
        </Link>

        {!user || !token ? (
          <div className="rounded-2xl border bg-white p-10 text-center">
            <h1 className="text-2xl font-bold">
              Sign in to view order details
            </h1>

            <Link href="/login" className="mt-5 inline-block underline">
              Sign In
            </Link>
          </div>
        ) : (
          <OrderDetails key={`${id}-${token}`} id={id} token={token} />
        )}
      </div>
    </main>
  );
}

function OrderDetails({
  id,
  token
}: {
  id: string;
  token: string;
}) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrder() {
      try {
        const response = await fetch(
          `${API}/api/orders/${encodeURIComponent(id)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            cache: "no-store",
            signal: controller.signal
          }
        );

        if (response.status === 404) {
          throw new Error("Order not found.");
        }

        if (response.status === 401) {
          throw new Error("Session expired. Please sign in again.");
        }

        if (!response.ok) {
          throw new Error("Unable to load order details.");
        }

        setOrder(await response.json());

      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load order."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadOrder();

    return () => controller.abort();
  }, [id, token]);

  if (loading) {
    return <p>Loading order details...</p>;
  }

  if (error || !order) {
    return (
      <div className="rounded-2xl border bg-white p-8">
        <p role="alert" className="text-red-700">
          {error || "Order not found."}
        </p>

        <Link href="/orders" className="mt-5 inline-block underline">
          Return to My Orders
        </Link>

        <Link href="/login" className="ml-4 underline">
          Sign In
        </Link>
      </div>
    );
  }

  const currentStage = stages.indexOf(order.status);
  const address = order.shippingAddress;

  return (
    <>
      <div className="mb-8">
        <p className="mb-2 text-sm text-zinc-500">Order Details</p>

        <h1 className="text-3xl font-bold sm:text-4xl">
          Order #{order._id.slice(-8).toUpperCase()}
        </h1>

        <p className="mt-3 text-sm text-zinc-500">
          Placed on {formatDate(order.createdAt)}
        </p>
      </div>

      <section className="mb-7 rounded-2xl border bg-white p-6">
        <h2 className="mb-7 text-xl font-bold">Order Progress</h2>

        {order.status === "cancelled" ? (
          <p className="rounded-xl bg-red-50 p-4 text-red-700">
            This order has been cancelled.
          </p>
        ) : (
          <div className="grid grid-cols-4">
            {stages.map((stage, index) => (
              <div key={stage} className="relative text-center">
                {index > 0 && (
                  <div className={`absolute right-1/2 top-5 h-1 w-full ${
                    index <= currentStage
                      ? "bg-emerald-700"
                      : "bg-zinc-200"
                  }`} />
                )}

                <div className={`relative z-10 mx-auto flex h-11 w-11 items-center justify-center rounded-full ${
                  index <= currentStage
                    ? "bg-emerald-800 text-white"
                    : "bg-zinc-100 text-zinc-400"
                }`}>
                  {index <= currentStage
                    ? <CheckCircle size={23} />
                    : index + 1}
                </div>

                <p className="mt-3 text-xs font-medium capitalize sm:text-sm">
                  {stage}
                </p>
              </div>
            ))}
          </div>
        )}

        <p className="mt-6 text-xs text-zinc-500">
          Recorded demo order status, not live courier tracking.
        </p>
      </section>

      <div className="grid items-start gap-7 lg:grid-cols-[1fr_340px]">
        <div className="space-y-7">
          <section className="rounded-2xl border bg-white p-6">
            <h2 className="mb-6 text-xl font-bold">Ordered Products</h2>

            <div className="space-y-6">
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
                      {money(item.price)} x {item.quantity}
                    </p>
                  </div>

                  <p className="font-bold">
                    {money(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border bg-white p-6">
            <h2 className="mb-5 flex items-center gap-3 text-xl font-bold">
              <MapPin className="text-emerald-800" />
              Delivery Address
            </h2>

            <div className="space-y-2 text-sm text-zinc-600">
              <p className="font-bold text-zinc-900">
                {address.fullName}
              </p>

              <p>{address.addressLine}</p>

              <p>
                {address.city}, {address.state} - {address.pinCode}
              </p>

              <p>{address.country}</p>
              <p>Phone: {address.phone}</p>
            </div>
          </section>
        </div>

        <aside className="space-y-7">
          <section className="rounded-2xl border bg-white p-6">
            <h2 className="mb-6 text-xl font-bold">Order Summary</h2>

            <div className="space-y-4 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{money(order.subtotal)}</span>
              </div>

              <div className="flex justify-between">
                <span>Delivery</span>
                <span>
                  {order.shippingFee === 0
                    ? "FREE"
                    : money(order.shippingFee)}
                </span>
              </div>
            </div>

            <hr className="my-6" />

            <div className="flex justify-between">
              <span className="font-semibold">Total</span>

              <span className="text-2xl font-bold">
                {money(order.totalAmount)}
              </span>
            </div>
          </section>

          <section className="rounded-2xl border bg-white p-6">
            <h2 className="mb-5 flex items-center gap-3 text-xl font-bold">
              <Banknote className="text-emerald-800" />
              Payment
            </h2>

            <p className="font-medium">
              {order.paymentMethod === "COD"
                ? "Cash on Delivery"
                : order.paymentMethod}
            </p>

            <p className="mt-3 text-sm capitalize text-zinc-500">
              Payment status: {order.paymentStatus}
            </p>

            <p className="mt-5 text-xs text-zinc-500">
              Development order. No actual payment or shipment.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
