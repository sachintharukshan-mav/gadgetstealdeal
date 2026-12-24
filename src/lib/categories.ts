import { curatedProducts, homeCategories, type Category, type Product } from "../data/site";

export const PER_PAGE = 30;

export const categoryBySlug = (slug: string): Category | undefined =>
  homeCategories.find((category) => category.slug === slug);

export const totalPagesFor = (category: Category) =>
  Math.max(1, Math.ceil(curatedProducts.filter((product) => product.categorySlug === category.slug).length / PER_PAGE));

export const productsForCategory = (category: Category, page: number): Product[] => {
  const matches = curatedProducts.filter((product) => product.categorySlug === category.slug);
  const start = Math.max(0, page - 1) * PER_PAGE;
  return matches.slice(start, start + PER_PAGE);
};

export const allProductsForCategory = (category: Category): Product[] =>
  curatedProducts.filter((product) => product.categorySlug === category.slug);

export const categoryStaticPaths = homeCategories.map((category) => ({
  params: { slug: category.slug },
  props: { category },
}));

export const categoryPageStaticPaths = homeCategories.flatMap((category) => {
  const total = totalPagesFor(category);
  return Array.from({ length: Math.max(0, total - 1) }, (_, index) => {
    const page = index + 2;
    return {
      params: { slug: category.slug, page: String(page) },
      props: { category, page },
    };
  });
});
