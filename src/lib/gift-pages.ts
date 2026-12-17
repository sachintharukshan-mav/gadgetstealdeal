import { products, type Product } from "../data/site";
import { selectGiftProducts } from "./gift-selection";

export const GIFT_CAMPAIGN = "holiday-2026";

export type GiftCollection = {
  id: string;
  title: string;
  description: string;
  placement: string;
  items: Product[];
};

type GiftBand = Omit<GiftCollection, "items"> & {
  minPrice: number;
  maxPrice: number;
  pageTitle: string;
  pageDescription: string;
  intro: string;
  buyingNote: string;
};

export const GIFT_BANDS: Record<string, GiftBand> = {
  "under-50": {
    id: "under-50",
    title: "Useful gifts under $50",
    description: "Compact, practical picks with strong order history and a real deal signal.",
    placement: "gift_under_50",
    minPrice: 20,
    maxPrice: 50,
    pageTitle: "Gifts Under $50",
    pageDescription: "Useful AliExpress gifts under $50 with verified price drops and strong marketplace evaluation.",
    intro: "Affordable gifts without the usual cheap filler. Every pick has a strong order history and either a verified drop or an eligible price badge.",
    buyingNote: "Small gifts are easy to get wrong. Check the exact model, plug, bundle and delivery estimate rather than choosing only by the discount.",
  },
  "under-100": {
    id: "under-100",
    title: "Easy upgrades under $100",
    description: "Audio, gaming, coffee and home upgrades that balance price and usefulness.",
    placement: "gift_under_100",
    minPrice: 50.01,
    maxPrice: 100,
    pageTitle: "Gifts Under $100",
    pageDescription: "Gift-worthy tech and home upgrades under $100, selected using tracked prices and product signals.",
    intro: "This is the sweet spot for a useful gift: enough budget for a meaningful upgrade, with tracked savings and demand to guide the shortlist.",
    buyingNote: "Compare the bundle carefully. A slightly cheaper listing can exclude the accessory, plug or size that makes the gift useful.",
  },
  "under-250": {
    id: "under-250",
    title: "Bigger gifts under $250",
    description: "Projectors, audio, outdoor gear and home upgrades with meaningful savings.",
    placement: "gift_under_250",
    minPrice: 100.01,
    maxPrice: 250,
    pageTitle: "Gifts Under $250",
    pageDescription: "Bigger gifts under $250 with verified savings, strong marketplace evaluation and recent order history.",
    intro: "Higher-ticket gifts where a real price drop matters in dollars, not just percentages. Projectors, premium audio and practical home gear lead the list.",
    buyingNote: "For a bigger gift, verify the exact model, warranty/returns terms and delivery estimate. A large seller-list discount is not evidence on its own.",
  },
};

export const getGiftBandPage = (slug: string) => {
  const band = GIFT_BANDS[slug];
  if (!band) return null;
  return {
    ...band,
    items: selectGiftProducts(products, {
      minPrice: band.minPrice,
      maxPrice: band.maxPrice,
      limit: 12,
      maxPerCategory: 3,
    }),
  };
};

export const getGiftHubCollections = (): GiftCollection[] => {
  const usedIds = new Set<string>();
  return Object.values(GIFT_BANDS).map((band) => {
    const items = selectGiftProducts(products, {
      minPrice: band.minPrice,
      maxPrice: band.maxPrice,
      limit: 8,
      maxPerCategory: 2,
      excludeIds: usedIds,
    });
    for (const item of items) usedIds.add(item.id);
    return {
      id: band.id,
      title: band.title,
      description: band.description,
      placement: band.placement,
      items,
    };
  });
};
