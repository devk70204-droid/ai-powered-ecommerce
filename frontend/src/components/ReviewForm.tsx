"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import StarRating from "./StarRating";

export type ReviewInput = {
  rating: number;
  title: string;
  comment: string;
};

type Props = {
  initial?: ReviewInput;
  busy: boolean;
  onSubmit: (input: ReviewInput) => Promise<void>;
  onCancel: () => void;
};

export default function ReviewForm({
  initial,
  busy,
  onSubmit,
  onCancel
}: Props) {
  const [rating, setRating] = useState(initial?.rating || 0);
  const [title, setTitle] = useState(initial?.title || "");
  const [comment, setComment] = useState(initial?.comment || "");

  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      rating < 1 ||
      title.trim().length < 3 ||
      comment.trim().length < 10
    ) {
      setError("Select a rating and complete both review fields.");
      return;
    }

    setError("");

    try {
      await onSubmit({
        rating,
        title: title.trim(),
        comment: comment.trim()
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to submit review."
      );
    }
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6"
    >
      <h3 className="text-xl font-bold">
        {initial ? "Edit your review" : "Write a review"}
      </h3>

      <div>
        <p className="mb-2 text-sm font-medium">
          Your rating
        </p>

        <StarRating
          value={rating}
          onChange={setRating}
          size={32}
          disabled={busy}
        />

        <p className="mt-1 text-xs text-zinc-500">
          {[
            "Select a rating",
            "Poor",
            "Fair",
            "Good",
            "Very good",
            "Excellent"
          ][rating]}
        </p>
      </div>

      <label className="block">
        <span className="text-sm font-medium">
          Review title
        </span>

        <input
          required
          minLength={3}
          maxLength={100}
          value={title}
          disabled={busy}
          onChange={event => setTitle(event.target.value)}
          placeholder="Summarize your experience"
          className="mt-2 w-full rounded-xl border border-zinc-300 px-4 py-3 outline-none focus:border-emerald-700"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium">
          Your experience
        </span>

        <textarea
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          value={comment}
          disabled={busy}
          onChange={event => setComment(event.target.value)}
          placeholder="What did you like or dislike about the product?"
          className="mt-2 w-full rounded-xl border border-zinc-300 px-4 py-3 outline-none focus:border-emerald-700"
        />

        <span className="mt-1 block text-right text-xs text-zinc-400">
          {comment.length}/2000
        </span>
      </label>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">

        <button
          type="submit"
          disabled={busy || rating === 0}
          className="rounded-xl bg-[#103e30] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy
            ? "Saving..."
            : initial
              ? "Update review"
              : "Submit review"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="rounded-xl border border-zinc-300 px-6 py-3 text-sm font-semibold"
        >
          Cancel
        </button>

      </div>

    </form>
  );
}
