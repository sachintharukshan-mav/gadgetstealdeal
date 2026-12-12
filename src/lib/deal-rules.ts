import type { Product } from "../data/site";

export const VERIFIED_DROP_MIN_PCT = 3;
export const VERIFIED_DROP_MIN_SAVING = 2;

export const isVerifiedDrop = (
  product: Pick<Product, "price" | "previousPrice" | "lastDropPct">,
): boolean => {
  const price = Number(product.price ?? 0);
  const previousPrice = Number(product.previousPrice ?? 0);
  return (
    Number(product.lastDropPct ?? 0) >= VERIFIED_DROP_MIN_PCT &&
    previousPrice > 0 &&
    price > 0 &&
    previousPrice - price >= VERIFIED_DROP_MIN_SAVING
  );
};
