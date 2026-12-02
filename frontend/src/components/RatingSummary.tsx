import StarRating from "./StarRating";

export type ReviewSummary = {
  average: number;
  total: number;
  distribution: Record<string, number>;
};

type Props = {
  summary: ReviewSummary;
  onFilter: (rating: string) => void;
};

export default function RatingSummary({
  summary,
  onFilter
}: Props) {
  return (
    <div className="grid gap-8 rounded-2xl border border-zinc-200 bg-white p-6 sm:grid-cols-2 sm:p-8">

      <div className="flex flex-col justify-center">
        <p className="text-sm text-zinc-500">
          Overall customer rating
        </p>

        <div className="my-3 flex items-baseline gap-2">
          <span className="text-5xl font-bold text-[#103e30]">
            {summary.total ? summary.average.toFixed(1) : "0.0"}
          </span>

          <span className="text-zinc-400">/ 5</span>
        </div>

        <StarRating value={summary.average} size={23} />

        <p className="mt-3 text-sm text-zinc-500">
          {summary.total
            ? `Based on ${summary.total} verified reviews`
            : "No customer reviews yet"}
        </p>
      </div>

      <div className="space-y-3">
        {[5, 4, 3, 2, 1].map(star => {
          const count = summary.distribution[String(star)] || 0;

          const percent = summary.total
            ? count / summary.total * 100
            : 0;

          return (
            <button
              type="button"
              key={star}
              onClick={() => onFilter(String(star))}
              className="flex w-full items-center gap-3 text-sm hover:text-emerald-800"
            >
              <span className="w-8">{star} &#9733;</span>

              <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <span className="w-8 text-right text-zinc-500">
                {count}
              </span>
            </button>
          );
        })}
      </div>

    </div>
  );
}
