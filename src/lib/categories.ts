import { homeCategories, products, type Category, type Product } from "../data/site";

export const PER_PAGE = 12;

export const categoryBySlug = (slug: string): Category | undefined =>
  homeCategories.find((category) => category.slug === slug);

export const totalPagesFor = (category: Category) =>
  Math.max(1, Math.ceil(category.count / PER_PAGE));

export const productsForCategory = (category: Category, page: number): Product[] => {
  const matches = products.filter((product) => product.categorySlug === category.slug);
  const others = products.filter((product) => product.categorySlug !== category.slug);
  const pool = [...matches, ...others];
  const start = ((page - 1) * PER_PAGE) % pool.length;
  return Array.from({ length: PER_PAGE }, (_, index) => pool[(start + index) % pool.length]);
};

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
