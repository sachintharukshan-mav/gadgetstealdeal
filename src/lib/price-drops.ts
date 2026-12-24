import { priceDrops } from "../data/site";

export const PRICE_DROPS_PER_PAGE = 24;

export const totalPriceDropPages = Math.max(
  1,
  Math.ceil(priceDrops.length / PRICE_DROPS_PER_PAGE),
);

export const priceDropsForPage = (page: number) => {
  const start = (page - 1) * PRICE_DROPS_PER_PAGE;
  return priceDrops.slice(start, start + PRICE_DROPS_PER_PAGE);
};
