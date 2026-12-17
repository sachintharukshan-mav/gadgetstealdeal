import { allProducts } from "../../data/site";

export const GET = () => {
  const rows = allProducts.map((product) => [
    product.id,
    product.slug,
    product.title,
    product.image,
    product.price,
    product.listPrice,
    product.discount,
    product.rating,
    product.reviewCount,
    product.category,
    product.checkedAt ?? null,
    product.checkedLabel,
    product.droppedLabel ?? null,
    product.badge ?? null,
    product.sellerRating ?? null,
  ]);
  return new Response(JSON.stringify(rows), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
