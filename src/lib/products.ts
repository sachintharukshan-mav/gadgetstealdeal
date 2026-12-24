import { curatedProducts } from "../data/site";

export const PRODUCTS_PER_PAGE = 12;

export const totalProductPages = Math.max(
  1,
  Math.ceil(curatedProducts.length / PRODUCTS_PER_PAGE),
);

export const productsForPage = (page: number) => {
  const start = (page - 1) * PRODUCTS_PER_PAGE;
  return curatedProducts.slice(start, start + PRODUCTS_PER_PAGE);
};
