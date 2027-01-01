"use client";

import { useId, useState, useTransition } from "react";
import { Check, Loader2, Package } from "lucide-react";
import { SatisSeal } from "@/components/brand/seal";
import { RatingScale } from "@/modules/surveys/components/rating-scale";
import type { ReviewProduct } from "../definition";
import { submitProductReviews } from "../public-actions";

export type RateProductsLabels = {
  title: string;
  body: string;
  /** "{product}": the product's name. */
  rateLabel: string;
  comment: string;
  name: string;
  publish: string;
  note: string;
  button: string;
  done: string;
  error: string;
};

/**
 * On the thank-you screen after a WhatsApp request for a Salla order: the customer rates each
 * product they bought. Every rating counts in the product's average; comments show on the store
 * only when the customer ticks the box, under the first name they typed.
 */
export function RateProducts({ token, products, labels }: { token: string; products: ReviewProduct[]; labels: RateProductsLabels }) {
  const id = useId();
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [name, setName] = useState("");
  const [publish, setPublish] = useState(false);
  const [state, setState] = useState<"idle" | "done" | "error">("idle");
  const [pending, startTransition] = useTransition();
  const rated = products.filter((p) => ratings[p.product]);

  if (state === "done") {
    return (
      <p role="status" className="flex items-center gap-2 rounded-control bg-mint px-4 py-3 text-sm font-semibold text-ink">
        <Check aria-hidden strokeWidth={2.5} className="size-4 shrink-0" />
        {labels.done}
      </p>
    );
  }

  return (
    <form
      className="flex w-full flex-col gap-4 rounded-card bg-white p-5 text-start text-ink"
      onSubmit={(e) => {
        e.preventDefault();
        if (rated.length === 0) return;
        startTransition(async () => {
          const result = await submitProductReviews({
            token,
            reviews: rated.map((p) => ({ product: p.product, rating: ratings[p.product], comment: comments[p.product]?.trim() || undefined })),
            name,
            publish,
          });
          setState(result.ok ? "done" : "error");
        });
      }}
    >
      <div className="flex items-start gap-3">
        <SatisSeal className="size-10" />
        <div className="flex flex-col gap-1">
          <h2 className="font-sans text-base font-bold">{labels.title}</h2>
          <p className="text-sm leading-relaxed text-ink-500">{labels.body}</p>
        </div>
      </div>

      <ul className="flex flex-col">
        {products.map((p) => (
          <li key={p.product} className="flex flex-col gap-3 border-t border-border py-4 first:border-t-0 first:pt-0">
            <div className="flex items-center gap-3">
              {p.image ? (
                // Pictures come from the store's own Salla CDN, at any size: a plain img keeps it simple.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image} alt="" width={48} height={48} className="size-12 shrink-0 rounded-control border border-border object-cover" />
              ) : (
                <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-control bg-ink-50 text-ink-400">
                  <Package strokeWidth={1.75} className="size-5" />
                </span>
              )}
              <span className="text-[15px] leading-snug font-semibold">{p.name}</span>
            </div>
            <RatingScale
              value={ratings[p.product] ?? 0}
              onChange={(value) => setRatings((r) => ({ ...r, [p.product]: value }))}
              ratingStyle="stars"
              accent="ink"
              dark={false}
              size="md"
              label={labels.rateLabel.replace("{product}", p.name)}
            />
            {ratings[p.product] ? (
              <>
                <label htmlFor={`${id}-${p.product}`} className="sr-only">
                  {labels.comment}
                </label>
                <textarea
                  id={`${id}-${p.product}`}
                  value={comments[p.product] ?? ""}
                  onChange={(e) => setComments((c) => ({ ...c, [p.product]: e.target.value }))}
                  maxLength={1000}
                  rows={2}
                  placeholder={labels.comment}
                  className="rounded-control border border-ink-200 bg-white px-3 py-2 text-base outline-none focus-visible:border-ink focus-visible:shadow-focus"
                />
              </>
            ) : null}
          </li>
        ))}
      </ul>

      {rated.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <label htmlFor={`${id}-name`} className="text-sm font-semibold">
            {labels.name}
          </label>
          <input
            id={`${id}-name`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            autoComplete="given-name"
            className="h-11 rounded-control border border-ink-200 bg-white px-3 text-base outline-none focus-visible:border-ink focus-visible:shadow-focus"
          />
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-ink" />
            <span>{labels.publish}</span>
          </label>
          <p className="text-xs text-ink-500">{labels.note}</p>
        </div>
      )}

      {state === "error" && (
        <p role="alert" className="text-sm text-ember-700">
          {labels.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || rated.length === 0}
        className="flex h-11 items-center justify-center gap-2 rounded-control bg-ink px-4 text-[15px] font-semibold text-white outline-none transition-colors duration-[140ms] hover:bg-ink-700 focus-visible:shadow-focus active:translate-y-px disabled:opacity-50"
      >
        {pending && <Loader2 aria-hidden strokeWidth={1.75} className="size-4 animate-spin" />}
        {labels.button}
      </button>
    </form>
  );
}
