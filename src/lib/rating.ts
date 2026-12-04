/** A rating is shown only when it is backed by at least one real review. Otherwise null. */
export function shownRating(t: { rating?: string | number | null; reviewCount?: number | null }): string | null {
  const n = Number(t.rating);
  return (t.reviewCount ?? 0) > 0 && Number.isFinite(n) && n > 0 ? n.toFixed(1) : null;
}
