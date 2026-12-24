import { curatedProducts } from "../data/site";

export const offers = curatedProducts.filter((product) => product.discount >= 30);
export const OFFERS_PER_PAGE = 12;
export const totalOfferPages = Math.max(1, Math.ceil(offers.length / OFFERS_PER_PAGE));

export const offersForPage = (page: number) => {
  const start = (page - 1) * OFFERS_PER_PAGE;
  return offers.slice(start, start + OFFERS_PER_PAGE);
};
