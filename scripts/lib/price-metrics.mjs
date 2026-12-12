const DAY = 86_400_000;

export const VERIFIED_DROP_MIN_PCT = 3;
export const VERIFIED_DROP_MIN_SAVING = 2;
const DROP_LABEL_DAYS = 30;

const isMaterialDrop = (fromPrice, currentPrice) => {
  if (!Number.isFinite(fromPrice) || !Number.isFinite(currentPrice) || fromPrice <= 0) return false;
  const saving = fromPrice - currentPrice;
  return saving >= VERIFIED_DROP_MIN_SAVING && (saving / fromPrice) * 100 >= VERIFIED_DROP_MIN_PCT;
};

export const shortDate = (iso) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

export const daysSince = (iso, now = new Date().toISOString()) => {
  if (!iso) return Number.POSITIVE_INFINITY;
  const then = new Date(iso).getTime();
  const current = new Date(now).getTime();
  if (!Number.isFinite(then) || !Number.isFinite(current)) return Number.POSITIVE_INFINITY;
  return Math.max(0, (current - then) / DAY);
};

export const relativeDays = (iso, now = new Date().toISOString()) => {
  const days = Math.floor(daysSince(iso, now));
  if (!Number.isFinite(days)) return null;
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
};

/**
 * @param {{
 *   price: number | null,
 *   previous?: { price?: number | null, last_drop_at?: string | null, last_drop_pct?: number | null, last_drop_from_price?: number | null },
 *   aggregate?: { lowest_price?: number | null, lowest_price_30?: number | null, average_price_30?: number | null, average_price?: number | null, history_points?: number | null, first_seen?: string | null },
 *   now?: string
 * }} input
 */
export const computePriceSignals = ({ price, previous, aggregate, now = new Date().toISOString() }) => {
  const checkedAt = now;
  const checkedLabel = shortDate(now);
  const current = Number(price);
  const hasPrice = Number.isFinite(current) && current > 0;

  const previousPriceRaw = Number(previous?.price);
  const hasPrevious = Number.isFinite(previousPriceRaw) && previousPriceRaw > 0;

  let lastDropAt = previous?.last_drop_at ?? null;
  let lastDropPct =
    previous?.last_drop_pct == null ? null : Number(previous.last_drop_pct);
  let lastDropFromPrice =
    previous?.last_drop_from_price == null ? null : Number(previous.last_drop_from_price);

  const previousBaseline = Number(previous?.last_drop_from_price);
  const hadActiveDrop =
    Boolean(previous?.last_drop_at) &&
    hasPrevious &&
    Number.isFinite(previousBaseline) &&
    previousBaseline > 0 &&
    isMaterialDrop(previousBaseline, previousPriceRaw);

  if (hasPrice && hasPrevious) {
    if (hadActiveDrop && isMaterialDrop(previousBaseline, current)) {
      // Keep the original baseline and date. Small follow-up changes must not
      // erase a meaningful drop or make it look newly discovered.
      lastDropAt = previous?.last_drop_at ?? now;
      lastDropPct = ((previousBaseline - current) / previousBaseline) * 100;
      lastDropFromPrice = previousBaseline;
    } else if (current < previousPriceRaw && isMaterialDrop(previousPriceRaw, current)) {
      lastDropAt = now;
      lastDropPct = ((previousPriceRaw - current) / previousPriceRaw) * 100;
      lastDropFromPrice = previousPriceRaw;
    } else {
      lastDropAt = null;
      lastDropPct = null;
      lastDropFromPrice = null;
    }
  }

  const dropIsRecent = lastDropAt && daysSince(lastDropAt, now) <= DROP_LABEL_DAYS;
  const dropIsActive =
    Boolean(lastDropAt) &&
    Number.isFinite(lastDropFromPrice) &&
    hasPrice &&
    isMaterialDrop(lastDropFromPrice, current);
  const droppedLabel = dropIsActive && dropIsRecent ? shortDate(lastDropAt) : null;

  const points = Number(aggregate?.history_points ?? 0) + (hasPrice ? 1 : 0);
  const firstSeen = aggregate?.first_seen ?? now;
  const historyDays = Math.max(0, Math.floor(daysSince(firstSeen, now)));

  const lowestEver = Math.min(
    Number(aggregate?.lowest_price ?? current ?? Number.POSITIVE_INFINITY),
    hasPrice ? current : Number.POSITIVE_INFINITY,
  );
  const lowest30 = Math.min(
    Number(aggregate?.lowest_price_30 ?? current ?? Number.POSITIVE_INFINITY),
    hasPrice ? current : Number.POSITIVE_INFINITY,
  );
  const average =
    Number(aggregate?.average_price_30 ?? aggregate?.average_price ?? current ?? 0) || 0;

  const enoughHistory = hasPrice && historyDays >= 7 && points >= 4;
  const isLowest = enoughHistory && Number.isFinite(lowestEver) && current <= lowestEver + 0.01;
  const isGood =
    enoughHistory &&
    !isLowest &&
    average > 0 &&
    (current <= average * 0.9 || current <= lowest30 * 1.03);

  return {
    badge: isLowest ? "lowest" : isGood ? "good" : null,
    droppedLabel,
    checkedLabel,
    checkedAt,
    lowestPrice: Number.isFinite(lowestEver) ? lowestEver : null,
    lowestPrice30: Number.isFinite(lowest30) ? lowest30 : null,
    averagePrice30: average > 0 ? average : null,
    historyPoints: points,
    historyDays,
    lastDropAt: lastDropAt || null,
    lastDropPct: lastDropPct == null ? null : Number(lastDropPct.toFixed(2)),
    previousPrice: dropIsActive && dropIsRecent ? lastDropFromPrice : null,
  };
};
