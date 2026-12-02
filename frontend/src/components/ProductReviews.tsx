"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  MessageSquare,
  BadgeCheck,
  Pencil,
  Trash2,
  Loader2
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import RatingSummary from "./RatingSummary";
import type { ReviewSummary } from "./RatingSummary";

import ReviewCard from "./ReviewCard";
import type { CustomerReview } from "./ReviewCard";

import ReviewForm from "./ReviewForm";
import type { ReviewInput } from "./ReviewForm";

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3001";

type ExistingReview = ReviewInput & {
  _id: string;
};

type Eligibility = {
  verifiedPurchase: boolean;
  canReview: boolean;
  existingReview: ExistingReview | null;
  reason: string;
};

type ReviewResponse = {
  reviews: CustomerReview[];
  summary: ReviewSummary;
  pagination: {
    total: number;
    page: number;
    totalPages: number;
    hasNextPage: boolean;
  };
};

type Props = {
  productId: string;
  onRatingChange?: (summary: ReviewSummary) => void;
};

async function readResponse(response: Response) {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || "Review request failed."
    );
  }

  return data;
}

export default function ProductReviews(props: Props) {
  const { user, token } = useAuth();

  return (
    <ProductReviewsSession
      key={`${props.productId}-${user?.id || "guest"}-${token ? "authenticated" : "guest"}`}
      {...props}
    />
  );
}

function ProductReviewsSession({
  productId,
  onRatingChange
}: Props) {
  const { user, token } = useAuth();

  const [data, setData] = useState<ReviewResponse | null>(null);

  const [eligibility, setEligibility] =
    useState<Eligibility | null>(null);

  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const [error, setError] = useState("");
  const [eligibilityError, setEligibilityError] = useState("");
  const [message, setMessage] = useState("");

  const url = `${API}/api/reviews/${productId}`;

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "5",
          sort
        });

        if (filter) {
          params.set("rating", filter);
        }

        const response = await fetch(
          `${url}?${params}`,
          {
            signal: controller.signal,
            cache: "no-store"
          }
        );

        const result: ReviewResponse =
          await readResponse(response);

        if (!controller.signal.aborted) {
          setData(result);
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load reviews."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();

  }, [url, page, filter, sort, revision]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadEligibility() {
      setEligibility(null);
      setEligibilityError("");
      setFormOpen(false);

      if (!token) return;

      try {
        const response = await fetch(
          `${url}/eligibility`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal,
            cache: "no-store"
          }
        );

        const result: Eligibility =
          await readResponse(response);

        if (!controller.signal.aborted) {
          setEligibility(result);
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setEligibilityError(
            error instanceof Error
              ? error.message
              : "Unable to verify review eligibility."
          );
        }
      }
    }

    void loadEligibility();

    return () => controller.abort();

  }, [url, token, revision]);

  function changeFilter(value: string) {
    setFilter(value);
    setPage(1);
  }

  function refresh() {
    setPage(1);
    setRevision(value => value + 1);
  }

  async function saveReview(input: ReviewInput) {
    if (!token || !eligibility) {
      throw new Error("Please sign in first.");
    }

    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      const existing = eligibility.existingReview;

      const response = await fetch(
        existing ? `${url}/${existing._id}` : url,
        {
          method: existing ? "PATCH" : "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(input)
        }
      );

      const result = await readResponse(response);

      onRatingChange?.(result.summary);

      setFormOpen(false);

      setMessage(
        existing
          ? "Your review has been updated."
          : "Thank you! Your review has been published."
      );

      refresh();

    } finally {
      setBusy(false);
    }
  }

  async function deleteReview() {
    if (!token || !eligibility?.existingReview || busy) {
      return;
    }

    if (!window.confirm("Delete your review permanently?")) {
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${url}/${eligibility.existingReview._id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const result = await readResponse(response);

      onRatingChange?.(result.summary);

      setFormOpen(false);
      setMessage("Your review has been deleted.");

      refresh();

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete review."
      );

    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="reviews"
      className="mx-auto max-w-7xl space-y-7 px-5 py-12"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">
          Real customer experiences
        </p>

        <h2 className="mt-2 text-3xl font-bold tracking-tight">
          Customer Reviews
        </h2>

        <p className="mt-2 text-sm text-zinc-500">
          Feedback from customers who purchased this product.
        </p>
      </div>

      {data && (
        <RatingSummary
          summary={data.summary}
          onFilter={changeFilter}
        />
      )}

      {message && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          {message}
        </div>
      )}

      {(error || eligibilityError) && (
        <div
          role="alert"
          className="flex flex-wrap justify-between gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          {error || eligibilityError}

          <button
            type="button"
            disabled={busy}
            onClick={refresh}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {!user ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6">

          <div>
            <p className="font-semibold">
              Purchased this product?
            </p>

            <p className="mt-1 text-sm text-zinc-500">
              Sign in to share your experience.
            </p>
          </div>

          <Link
            href="/login"
            className="rounded-xl bg-[#103e30] px-5 py-3 text-sm font-semibold text-white"
          >
            Sign in
          </Link>

        </div>
      ) : eligibility && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6">

          {eligibility.verifiedPurchase && (
            <p className="mb-3 flex items-center gap-2 text-sm font-medium text-emerald-700">
              <BadgeCheck size={19} />
              Verified purchase
            </p>
          )}

          <p className="text-sm text-zinc-600">
            {eligibility.reason}
          </p>

          {eligibility.existingReview ? (
            <div className="mt-4 flex flex-wrap gap-3">

              <button
                type="button"
                disabled={busy}
                onClick={() => setFormOpen(true)}
                className="flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold"
              >
                <Pencil size={16} />
                Edit my review
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void deleteReview()}
                className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600"
              >
                <Trash2 size={16} />
                Delete my review
              </button>

            </div>
          ) : eligibility.canReview && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setFormOpen(true)}
              className="mt-4 rounded-xl bg-[#103e30] px-5 py-3 text-sm font-semibold text-white"
            >
              Write a review
            </button>
          )}

        </div>
      )}

      {user && token && formOpen && eligibility && (
        <ReviewForm
          key={`${user.id}-${productId}-${eligibility.existingReview?._id || "new"}`}
          initial={eligibility.existingReview || undefined}
          busy={busy}
          onSubmit={saveReview}
          onCancel={() => setFormOpen(false)}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <h3 className="text-xl font-bold">
          Customer feedback
        </h3>

        <div className="flex flex-wrap gap-3">

          <select
            aria-label="Filter reviews by rating"
            value={filter}
            onChange={event => changeFilter(event.target.value)}
            className="rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm"
          >
            <option value="">All ratings</option>

            {[5, 4, 3, 2, 1].map(star => (
              <option key={star} value={star}>
                {star} star{star === 1 ? "" : "s"}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort reviews"
            value={sort}
            onChange={event => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="highest">Highest rated</option>
            <option value="lowest">Lowest rated</option>
          </select>

        </div>

      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-3 py-12 text-zinc-500">
          <Loader2 size={23} className="animate-spin" />
          Loading reviews...
        </div>
      ) : !error && data && data.reviews.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center">

          <MessageSquare
            size={40}
            className="mx-auto mb-4 text-zinc-400"
          />

          <h3 className="font-bold">
            {filter ? "No matching reviews" : "No reviews yet"}
          </h3>

          <p className="mt-2 text-sm text-zinc-500">
            {filter
              ? "Try selecting another rating."
              : "Be the first verified customer to share your experience."}
          </p>

        </div>
      ) : !error && data && (
        <div className="space-y-4">
          {data.reviews.map(review => (
            <ReviewCard
              key={review._id}
              review={review}
            />
          ))}
        </div>
      )}

      {!loading && !error && data && data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4">

          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(value => value - 1)}
            className="rounded-xl border px-4 py-3 text-sm disabled:opacity-40"
          >
            Previous
          </button>

          <span className="text-sm text-zinc-600">
            Page {page} of {data.pagination.totalPages}
          </span>

          <button
            type="button"
            disabled={!data.pagination.hasNextPage}
            onClick={() => setPage(value => value + 1)}
            className="rounded-xl border px-4 py-3 text-sm disabled:opacity-40"
          >
            Next
          </button>

        </div>
      )}

    </section>
  );
}
