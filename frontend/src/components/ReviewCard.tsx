import { BadgeCheck, UserRound } from "lucide-react";
import StarRating from "./StarRating";

export type CustomerReview = {
  _id: string;
  rating: number;
  title: string;
  comment: string;
  author: string;
  verifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
};

export default function ReviewCard({
  review
}: {
  review: CustomerReview;
}) {
  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-6">

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f0f4f1] text-[#103e30]">
            <UserRound size={21} />
          </div>

          <div>
            <p className="font-semibold">
              {review.author}
            </p>

            {review.verifiedPurchase && (
              <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-700">
                <BadgeCheck size={15} />
                Verified purchase
              </p>
            )}
          </div>

        </div>

        <div className="text-right">
          <StarRating value={review.rating} size={16} />

          <p className="mt-1 text-xs text-zinc-400">
            {new Date(review.createdAt).toLocaleDateString("en-IN")}
          </p>
        </div>

      </div>

      <h3 className="mt-5 font-bold">
        {review.title}
      </h3>

      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-zinc-600">
        {review.comment}
      </p>

      {review.updatedAt !== review.createdAt && (
        <p className="mt-3 text-xs text-zinc-400">
          Edited
        </p>
      )}

    </article>
  );
}
